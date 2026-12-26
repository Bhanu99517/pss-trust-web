import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ClipboardCheck, Loader2, RefreshCw, Search, AlertCircle } from 'lucide-react';

// Roster data is discarded on close. Student check-in never mounts this panel.
export default function StaffAttendanceTools() {
  const [open, setOpen] = useState(false);
  return (
    <section className="space-y-4" aria-label="Attendance management">
      <button type="button" className={SECONDARY} aria-expanded={open} onClick={() => setOpen(!open)}>
        <ClipboardCheck className="h-5 w-5" aria-hidden="true" /> {open ? 'Close branch roster' : 'View branch roster'}
      </button>
      {open && <StaffRoster />}
    </section>
  );
}

const PAGE_SIZE = 30;
const REQUEST_TIMEOUT_MS = 20_000;
const STATUSES = ['present', 'absent', 'H', 'HP', 'W', 'E', 'unknown'] as const;
type Status = typeof STATUSES[number];
type Branch = { branchName: string; canView: true; canMark: boolean };
type Student = { studentId: string; trustId: string; fullName: string; branchName: string; todayStatus: Status | null };
type Roster = { branchName: string; todayDate: string; students: Student[]; nextCursor: string | null };
type View = 'checking' | 'staff' | 'unavailable' | 'sign-in' | 'denied';
type Operation = { action: 'list-branches' }
  | { action: 'face-preview'; trustId: string; self: false }
  | { action: 'face-withdraw'; trustId: string; self: false; ticket: string }
  | { action: 'staff-roster'; branchName: string; search: string; afterStudentId: string | null; limit: number };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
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

async function post(path: '/api/attendance', body: Operation, signal: AbortSignal): Promise<Record<string, unknown>> {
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

function StaffRoster() {
  const [view, setView] = useState<View>('checking');
  const [busy, setBusy] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [today, setToday] = useState('');
  const [branchName, setBranchName] = useState('');
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [roster, setRoster] = useState<Roster | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const active = useRef<AbortController | null>(null);
  const mounted = useRef(false);

  const branch = branches.find(item => item.branchName === branchName);
  const busyNow = () => busy || active.current !== null;

  function resetRoster() {
    setNotice('');
    setRoster(null);
    setPage(1);
  }

  function fail(error: unknown) {
    // Clear private roster data when access or a request fails.
    resetRoster();
    if (error instanceof AttendanceError && (error.status === 401 || error.status === 403)) {
      setBranches([]);
      setBranchName('');
      setToday('');
      setView(error.status === 401 ? 'sign-in' : 'denied');
    }
    setError(message(error));
  }

  async function run(task: (signal: AbortSignal) => Promise<void>) {
    if (!mounted.current || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError('');
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      await task(controller.signal);
      if (controller.signal.aborted) throw new AttendanceError(503);
    } catch (error) {
      if (mounted.current && active.current === controller) fail(error);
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

  function withdraw(student: Student) {
    if (busyNow() || !branch || student.branchName !== branch.branchName || student.trustId === 'ID pending') return;
    if (!window.confirm(`Disable face check-in for ${student.fullName} (${student.trustId}) at ${student.branchName}? Attendance history will be kept. This cannot be undone here.`)) return;
    setNotice('');
    void run(async signal => {
      const target = { trustId: student.trustId, self: false } as const;
      const preview = await post('/api/attendance', { ...target, action: 'face-preview' }, signal);
      if (!current(signal)) return;
      if (preview.branchName !== student.branchName || preview.displayName !== student.fullName ||
          !uuid(preview.ticket) || preview.legacy !== true || preview.canWithdraw !== true) {
        setNotice('No active older registration is available to disable for this student.');
        return;
      }
      const result = await post('/api/attendance', { ...target, action: 'face-withdraw', ticket: preview.ticket }, signal);
      if (!current(signal)) return;
      if (result.withdrawn !== true) invalidReply();
      setNotice('Face check-in disabled. Attendance history has been kept.');
    });
  }

  const chooseBranch = (name: string) => {
    if (busyNow()) return;
    setBranchName(name);
    setSearch('');
    setSubmittedSearch('');
    resetRoster();
    setError('');
    if (name) void loadRoster(name, '', null, 1);
  };

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (branch) void loadRoster(branch.branchName, search.trim(), null, 1);
  };

  return (
    <div className="max-w-4xl space-y-4">
        {view === 'staff' && today && <p className="flex items-center gap-2 text-sm font-medium text-slate-700"><CalendarDays className="h-4 w-4" aria-hidden="true" />{displayDate(today)} · India time</p>}
        {error && <div role="alert" className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" /><span>{error}</span></div>}
        {view === 'checking' && <div role="status" className="rounded-2xl bg-white p-8 text-center text-sm text-slate-600"><Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" aria-hidden="true" />{busy ? 'Checking your session and permissions…' : 'Unable to verify attendance access.'}{!busy && <button className={SECONDARY + ' mt-4'} type="button" onClick={() => void initialize()}>Retry</button>}</div>}

        {(view === 'sign-in' || view === 'denied' || view === 'unavailable') && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">{view === 'sign-in' ? 'Sign-in required' : view === 'denied' ? 'Access restricted' : 'Service unavailable'}</h2>
            <p className="text-sm text-slate-600">Attendance requires a verified account and the appropriate branch permissions.</p>
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={busy} className={SECONDARY} onClick={() => void initialize()}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Recheck access</button>
              {view === 'sign-in' && <><Link className={PRIMARY} to="/admin-login">Staff sign-in</Link></>}
              <Link to="/contact-us" className={SECONDARY}>Contact PSS Trust</Link>
            </div>
          </div>
        )}

        {view === 'staff' && (
          <div className="space-y-4">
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
                      {branches.map(item => <option key={item.branchName} value={item.branchName}>{item.branchName}</option>)}
                    </select>
                  </label>
                  {branch && (
                    <>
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
            {notice && <p role="status" className="text-sm font-semibold text-slate-700">{notice}</p>}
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
                        {item.trustId !== 'ID pending' && (
                          <button type="button" className="text-xs text-slate-600 underline" disabled={busy}
                            aria-label={'Disable face check-in for ' + item.fullName} onClick={() => withdraw(item)}>
                            Disable face check-in
                          </button>
                        )}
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

          </div>
        )}
    </div>
  );
}
