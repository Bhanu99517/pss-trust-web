/**
 * PSS Trust — daily staff-supervised attendance.
 * Replace src/components/Attendance.tsx. Requires the staged attendance API
 * and the verified-session route gate in App.tsx. Keep the route and feature
 * flags disabled until the complete staging cutover has passed testing.
 *
 * No browser database client, biometric template, camera, GPS, or local token.
 * Branch/roster rights and date/duplicate handling are enforced by the server.
 * This screen is manual staff attendance, not automatic face attendance.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarDays, CheckCircle2, ClipboardCheck, Loader2, RefreshCw, Search, ShieldCheck, AlertCircle } from 'lucide-react';

interface AttendanceProps { onBack: () => void }

const PAGE_SIZE = 30;
const REQUEST_TIMEOUT_MS = 20_000;
const STATUSES = ['present', 'absent', 'H', 'HP', 'W', 'E', 'unknown'] as const;
type Status = typeof STATUSES[number];
type Branch = { branchName: string; canView: true; canMark: boolean };
type Student = { studentId: string; trustId: string; fullName: string; branchName: string; todayStatus: Status | null };
type Roster = { branchName: string; todayDate: string; students: Student[]; nextCursor: string | null };
type MarkReceipt = { studentId: string; date: string; status: 'present'; outcome: 'recorded' | 'already-present' };
type View = 'checking' | 'staff' | 'student' | 'unavailable' | 'sign-in' | 'denied';
type Operation = { action: 'list-branches' }
  | { action: 'staff-roster'; branchName: string; search: string; afterStudentId: string | null; limit: number }
  | { action: 'mark-present'; studentId: string; attestation: 'observed-in-person' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAFF = ['chairman', 'super_incharge', 'branch_incharge'];
const BUTTON = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
const PRIMARY = BUTTON + ' bg-slate-900 text-white hover:bg-slate-800';
const SECONDARY = BUTTON + ' border border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
const FIELD = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-teal-600 disabled:bg-slate-100';

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function nonempty(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max;
}
function uuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}
function date(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  if (year < 2000 || year > 2099) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function status(value: unknown): value is Status | null {
  return value === null || (typeof value === 'string' && (STATUSES as readonly string[]).includes(value));
}

class AttendanceError extends Error {
  constructor(public readonly status: number, public readonly code = '') {
    super('Attendance request failed');
  }
}
function invalidReply(): never { throw new AttendanceError(503); }

async function post(path: '/api/auth' | '/api/attendance', body: Operation | { action: 'session' }, signal: AbortSignal): Promise<Record<string, unknown>> {
  const response = await fetch(path, {
    method: 'POST',
    mode: 'same-origin',
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  // Do not show SQL diagnostics, arbitrary response text, or unvalidated data.
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    throw new AttendanceError(response.status, record(payload) && typeof payload.code === 'string' ? payload.code : '');
  }
  const payload: unknown = await response.json();
  if (!record(payload) || payload.success !== true) invalidReply();
  return payload;
}

function parseBranches(payload: Record<string, unknown>): { todayDate: string; branches: Branch[] } {
  if (!date(payload.todayDate) || !Array.isArray(payload.branches) || payload.branches.length > 100) invalidReply();
  const branches: Branch[] = payload.branches.map((item: unknown) => {
    if (!record(item) || !nonempty(item.branchName, 120) || item.canView !== true || typeof item.canMark !== 'boolean') invalidReply();
    return { branchName: item.branchName, canView: true, canMark: item.canMark };
  });
  if (new Set(branches.map(item => item.branchName)).size !== branches.length) invalidReply();
  return { todayDate: payload.todayDate, branches };
}

function parseRoster(payload: Record<string, unknown>, branchName: string, after: string | null): Roster {
  if (payload.branchName !== branchName || !date(payload.todayDate) ||
      !Array.isArray(payload.students) || payload.students.length > PAGE_SIZE) invalidReply();
  let previous = after;
  const students: Student[] = payload.students.map((item: unknown) => {
    if (!record(item) || !uuid(item.studentId) || !nonempty(item.trustId, 80) ||
        !nonempty(item.fullName, 200) || item.branchName !== branchName || !status(item.todayStatus)) invalidReply();
    const studentId = item.studentId.toLowerCase();
    if (previous !== null && studentId <= previous) invalidReply();
    previous = studentId;
    return { studentId, trustId: item.trustId, fullName: item.fullName, branchName, todayStatus: item.todayStatus };
  });
  const cursor = payload.nextCursor;
  if (cursor !== null && (!uuid(cursor) || students.length !== PAGE_SIZE || cursor.toLowerCase() !== students[students.length - 1]?.studentId)) invalidReply();
  return { branchName, todayDate: payload.todayDate, students, nextCursor: typeof cursor === 'string' ? cursor.toLowerCase() : null };
}

function parseMark(payload: Record<string, unknown>, studentId: string): MarkReceipt {
  if (payload.studentId !== studentId || !date(payload.date) || payload.status !== 'present' ||
      (payload.outcome !== 'recorded' && payload.outcome !== 'already-present')) invalidReply();
  return { studentId, date: payload.date, status: 'present', outcome: payload.outcome };
}

function message(error: unknown): string {
  if (error instanceof AttendanceError) {
    if (error.status === 401) return 'Your verified session is no longer available. Sign in again.';
    if (error.status === 403) return 'Your account does not have permission for this attendance action.';
    if (error.status === 409) return error.code === 'existing_record'
      ? 'An attendance record already exists for this student and date. It was not changed.'
      : 'This attendance action cannot be completed in its current state.';
    if (error.status === 429) return 'Too many requests. Please wait at least one minute before refreshing.';
    if (error.status === 400) return 'The attendance request was rejected. Refresh and check your selection.';
  }
  return 'Attendance is temporarily unavailable. Check your connection and try refreshing.';
}

function statusLabel(value: Status | null): string {
  switch (value) {
    case null: return 'Not recorded';
    case 'present': return 'Present';
    case 'absent': return 'Absent';
    case 'unknown': return 'Other (historical)';
    default: return 'Recorded (' + value + ')';
  }
}

/** Display a calendar date without shifting it through the browser time zone. */
function displayDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(value + 'T00:00:00Z'));
}

/** UX-only midnight guard. Server date remains authoritative. */
function apparentIndiaDate(): string {
  const parts = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? '';
  return get('year') + '-' + get('month') + '-' + get('day');
}

export default function Attendance({ onBack }: AttendanceProps) {
  const [view, setView] = useState<View>('checking');
  const [busy, setBusy] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [today, setToday] = useState('');
  const [branchName, setBranchName] = useState('');
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [roster, setRoster] = useState<Roster | null>(null);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [observed, setObserved] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const active = useRef<AbortController | null>(null);
  const mounted = useRef(false);

  const branch = branches.find(item => item.branchName === branchName);
  const student = roster?.students.find(item => item.studentId === selected);
  const busyNow = () => busy || active.current !== null;

  function resetRoster() {
    setRoster(null);
    setPage(1);
    setSelected(null);
    setObserved(false);
  }

  function fail(error: unknown, marking: boolean) {
    // Fail closed on read/write error. Require a fresh roster before marking.
    resetRoster();
    setNotice('');
    if (error instanceof AttendanceError && (error.status === 401 || error.status === 403)) {
      setBranches([]);
      setBranchName('');
      setToday('');
      setView(error.status === 401 ? 'sign-in' : 'denied');
    }
    const extra = marking
      ? ' Check the current roster before trying another mark; the earlier request may have completed.'
      : '';
    setError(message(error) + extra);
  }

  async function run(task: (signal: AbortSignal) => Promise<void>, marking = false) {
    if (!mounted.current || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError('');
    setNotice('');
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      await task(controller.signal);
      if (controller.signal.aborted) throw new AttendanceError(503);
    } catch (error) {
      if (mounted.current && active.current === controller) fail(error, marking);
    } finally {
      window.clearTimeout(timeout);
      if (active.current === controller) {
        active.current = null;
        if (mounted.current) setBusy(false);
      }
    }
  }

  function current(signal: AbortSignal) {
    return mounted.current && active.current?.signal === signal && !signal.aborted;
  }

  async function initialize() {
    if (!mounted.current || active.current) return;
    setView('checking');
    setBranches([]);
    setBranchName('');
    setToday('');
    setSearch('');
    setSubmittedSearch('');
    resetRoster();
    await run(async signal => {
      try {
        const session = await post('/api/auth', { action: 'session' }, signal);
        if (!current(signal)) return;
        if (session.authenticated === false) { setView('sign-in'); return; }
        if (session.authenticated !== true || !record(session.user) ||
            typeof session.expiresAt !== 'number' || !Number.isSafeInteger(session.expiresAt) ||
            session.expiresAt <= Date.now()) invalidReply();
        if (session.user.role === 'student') { setView('student'); return; }
        if (typeof session.user.role !== 'string' || !STAFF.includes(session.user.role)) {
          setView('denied');
          return;
        }
        const data = parseBranches(await post('/api/attendance', { action: 'list-branches' }, signal));
        if (!current(signal)) return;
        setBranches(data.branches);
        setToday(data.todayDate);
        setView('staff');
      } catch (error) {
        if (mounted.current && active.current?.signal === signal) setView('unavailable');
        throw error;
      }
    });
  }

  useEffect(() => {
    mounted.current = true;
    void initialize();
    return () => {
      mounted.current = false;
      active.current?.abort();
      active.current = null;
    };
    // New mount is keyed by the parent verified-session gate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadRoster(name: string, term: string, cursor: string | null, nextPage: number) {
    if (busyNow() || !branches.some(item => item.branchName === name && item.canView)) return;
    resetRoster();
    setSubmittedSearch(term);
    await run(async signal => {
      const data = parseRoster(await post('/api/attendance', {
        action: 'staff-roster', branchName: name, search: term, afterStudentId: cursor, limit: PAGE_SIZE,
      }, signal), name, cursor);
      if (!current(signal)) return;
      setToday(data.todayDate);
      setRoster(data);
      setPage(nextPage);
    });
  }

  async function markPresent() {
    if (busyNow() || view !== 'staff' || !branch?.canMark || !roster || !student ||
        roster.branchName !== branchName || student.todayStatus !== null || !observed) return;
    if (roster.todayDate !== apparentIndiaDate()) {
      resetRoster();
      setError('The date may have changed. Refresh the roster before marking attendance.');
      return;
    }
    const target = student.studentId;
    const displayedDate = roster.todayDate;
    setObserved(false);
    await run(async signal => {
      const receipt = parseMark(await post('/api/attendance', {
        action: 'mark-present', studentId: target, attestation: 'observed-in-person',
      }, signal), target);
      if (!current(signal)) return;
      setSelected(null);
      setObserved(false);
      // An interrupted or midnight-crossing write is never automatically retried.
      if (receipt.date !== displayedDate) {
        resetRoster();
        setToday(receipt.date);
        setNotice('Server confirmed ' + statusLabel(receipt.status).toLowerCase() + ' for ' + displayDate(receipt.date) + '. Refresh for the current roster.');
        return;
      }
      setRoster(previous => previous && previous.todayDate === receipt.date
        ? { ...previous, students: previous.students.map(item => item.studentId === target ? { ...item, todayStatus: 'present' } : item) }
        : null);
      setNotice((receipt.outcome === 'already-present' ? 'Attendance was already recorded' : 'Attendance recorded') + ' for ' + displayDate(receipt.date) + '.');
    }, true);
  }

  const chooseBranch = (name: string) => {
    if (busyNow()) return;
    setBranchName(name);
    setSearch('');
    setSubmittedSearch('');
    resetRoster();
    setNotice('');
    setError('');
    if (name) void loadRoster(name, '', null, 1);
  };

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (branch) void loadRoster(branch.branchName, search.trim(), null, 1);
  };

  return (
    <section className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-5">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-5 w-5" aria-hidden="true" /> Back to Home
        </button>
        <header className="rounded-3xl bg-slate-900 p-6 text-white sm:p-8">
          <div className="flex items-center gap-3">
            <ClipboardCheck className="h-7 w-7 text-teal-300" aria-hidden="true" />
            <h1 className="text-2xl font-bold">Daily Attendance</h1>
          </div>
          <p className="mt-3 text-sm text-slate-300">In-person attendance, recorded by authorized PSS Trust staff.</p>
          {view === 'staff' && today && <p className="mt-4 flex items-center gap-2 text-sm font-medium text-teal-200"><CalendarDays className="h-4 w-4" aria-hidden="true" />{displayDate(today)} · India time</p>}
        </header>

        {error && <div role="alert" className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" /><span>{error}</span></div>}
        {notice && <div role="status" className="flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"><CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" /><span>{notice}</span></div>}
        {view === 'checking' && <div role="status" className="rounded-2xl bg-white p-8 text-center text-sm text-slate-600"><Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" aria-hidden="true" />{busy ? 'Checking your session and permissions…' : 'Unable to verify attendance access.'}{!busy && <button className={SECONDARY + ' mt-4'} type="button" onClick={() => void initialize()}>Retry</button>}</div>}

        {view === 'student' && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">Attend in person</h2>
            <p className="text-sm leading-relaxed text-slate-600">Ask an authorized branch staff member to record your attendance. Student self-marking and automatic face attendance are not enabled.</p>
            <div className="flex flex-wrap gap-3"><Link to="/student-attendance" className={PRIMARY}>View my attendance</Link><Link to="/fee-application" className={SECONDARY}>Fee application</Link><Link to="/check-status" className={SECONDARY}>Check application status</Link></div>
          </div>
        )}

        {(view === 'sign-in' || view === 'denied' || view === 'unavailable') && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">{view === 'sign-in' ? 'Sign-in required' : view === 'denied' ? 'Access restricted' : 'Service unavailable'}</h2>
            <p className="text-sm text-slate-600">Attendance requires a verified account and the appropriate branch permissions.</p>
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={busy} className={SECONDARY} onClick={() => void initialize()}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Recheck access</button>
              {view === 'sign-in' && <><Link className={PRIMARY} to="/admin-login">Staff sign-in</Link><Link className={SECONDARY} to="/signup">Student sign-in</Link></>}
              <Link to="/contact-us" className={SECONDARY}>Contact PSS Trust</Link>
            </div>
          </div>
        )}

        {view === 'staff' && (
          <div className="space-y-5">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" aria-busy={busy}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-slate-900">Branch attendance</h2>
                <button type="button" disabled={busy} className={SECONDARY} onClick={() => void initialize()}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh permissions</button>
              </div>
              {branches.length === 0 ? <p className="text-sm text-slate-600">No attendance branches have been assigned to your account. Contact the Trust administrator.</p> : (
                <>
                  <label className="block space-y-2">
                    <span className="text-sm font-semibold text-slate-700">Select branch</span>
                    <select value={branchName} className={FIELD} disabled={busy} onChange={event => chooseBranch(event.target.value)}>
                      <option value="">Choose an assigned branch</option>
                      {branches.map(item => <option key={item.branchName} value={item.branchName}>{item.branchName}{!item.canMark ? ' (view only)' : ''}</option>)}
                    </select>
                  </label>
                  {branch && (
                    <>
                      <div className="flex items-center gap-2 text-sm text-slate-600"><ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />{branch.canMark ? 'View and record attendance' : 'View only — marking is not permitted'}</div>
                      <form onSubmit={submitSearch} className="flex flex-wrap items-end gap-3">
                        <label className="min-w-[12rem] flex-1 space-y-2">
                          <span className="text-sm font-semibold text-slate-700">Find student by name or SID</span>
                          <input type="search" maxLength={80} autoComplete="off" className={FIELD} value={search} disabled={busy} onChange={event => setSearch(event.target.value)} />
                        </label>
                        <button type="submit" disabled={busy} className={PRIMARY}><Search className="h-4 w-4" aria-hidden="true" /> Search</button>
                        <button type="button" disabled={busy} className={SECONDARY} onClick={() => void loadRoster(branch.branchName, submittedSearch, null, 1)}>Refresh roster</button>
                      </form>
                    </>
                  )}
                </>
              )}
            </div>

            {busy && <div role="status" className="flex items-center gap-2 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Please wait for the server…</div>}
            {roster && branch && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="text-lg font-semibold text-slate-900">Student roster</h2>
                <p className="mt-1 text-sm text-slate-500">{displayDate(roster.todayDate)} · Page {page}{submittedSearch ? ' · Filtered results' : ''}</p>
                {roster.students.length === 0 ? <p className="mt-5 text-sm text-slate-600">No students found in this page of the assigned branch.</p> : (
                  <ul className="mt-4 divide-y divide-slate-100">
                    {roster.students.map(item => (
                      <li key={item.studentId} className="flex flex-wrap items-center justify-between gap-3 py-4">
                        <div className="min-w-0 flex-1">
                          <p className="break-words font-semibold text-slate-900">{item.fullName}</p>
                          <p className="mt-1 break-words text-xs text-slate-500">SID: {item.trustId}</p>
                        </div>
                        <span className={'rounded-full px-3 py-1 text-xs font-medium ' + (item.todayStatus === 'present' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600')}>{statusLabel(item.todayStatus)}</span>
                        {branch.canMark && item.todayStatus === null && <button type="button" disabled={busy} className={SECONDARY} aria-pressed={selected === item.studentId} onClick={() => { setSelected(item.studentId); setObserved(false); setNotice(''); setError(''); }}>Select</button>}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-4 flex flex-wrap gap-3">
                  {page > 1 && <button type="button" className={SECONDARY} disabled={busy} onClick={() => void loadRoster(branchName, submittedSearch, null, 1)}>First page</button>}
                  {roster.nextCursor && <button type="button" className={SECONDARY} disabled={busy} onClick={() => void loadRoster(branchName, submittedSearch, roster.nextCursor, page + 1)}>Next page</button>}
                </div>
              </div>
            )}

            {student && roster && branch?.canMark && student.todayStatus === null && (
              <div className="space-y-4 rounded-2xl border-2 border-teal-200 bg-white p-5 sm:p-6">
                <h2 className="text-lg font-semibold text-slate-900">Confirm in-person attendance</h2>
                <dl className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                  <div><dt className="font-semibold">Student</dt><dd className="break-words">{student.fullName}</dd></div>
                  <div><dt className="font-semibold">SID</dt><dd className="break-words">{student.trustId}</dd></div>
                  <div><dt className="font-semibold">Branch</dt><dd className="break-words">{student.branchName}</dd></div>
                  <div><dt className="font-semibold">Roster date (IST)</dt><dd>{displayDate(roster.todayDate)}</dd></div>
                </dl>
                <label className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
                  <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-teal-700" checked={observed} disabled={busy} onChange={event => setObserved(event.target.checked)} />
                  <span>I personally observed this student present in person and confirm the selected identity. I understand that the server records the actual India calendar date at submission.</span>
                </label>
                <div className="flex flex-wrap gap-3">
                  <button type="button" className={PRIMARY} disabled={busy || !observed} onClick={() => void markPresent()}><CheckCircle2 className="h-5 w-5" aria-hidden="true" /> Mark present</button>
                  <button type="button" className={SECONDARY} disabled={busy} onClick={() => { setSelected(null); setObserved(false); }}>Cancel</button>
                </div>
                <p className="text-xs leading-relaxed text-slate-500">Existing records are not overwritten. Contact authorized staff to resolve any attendance correction.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
