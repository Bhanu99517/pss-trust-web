/**
 * PSS Trust — authenticated, read-only attendance history.
 * Replace src/components/StudentAttendance.tsx.
 *
 * Keep this route and PSS_AUTH_ENABLED/PSS_ATTENDANCE_ENABLED disabled until
 * the staged API, verified session gate, permissions and legacy route removal
 * have passed end-to-end security checks.
 *
 * The server determines identity and branch access on every request.
 * No SID-only lookup, browser database client, camera, biometric data,
 * local storage token, client-side attendance mutations or trusted score.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CalendarDays, Download, Loader2, Printer, RefreshCw, Search, ShieldCheck, UserRound } from 'lucide-react';

interface StudentAttendanceProps { onBack: () => void }

const PAGE_SIZE = 30;
const TIMEOUT_MS = 20_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAFF_ROLES = ['chairman', 'super_incharge', 'branch_incharge'] as const;
type StaffRole = typeof STAFF_ROLES[number];
type Role = 'student' | StaffRole;
const STATUSES = ['present', 'absent', 'H', 'HP', 'W', 'E', 'unknown'] as const;
type Status = typeof STATUSES[number];
type Student = { studentId: string; trustId: string; fullName: string; branchName: string };
type Branch = { branchName: string; canView: true };
type Session = { principalId: string; role: Role; studentId: string | null; expiresAt: number };
type Entry = { date: string; status: Status };
type Report = { year: number; student: Student; records: Entry[] };
type Roster = { students: Student[]; nextCursor: string | null };
type Operation =
  | { action: 'session' }
  | { action: 'list-branches' }
  | { action: 'staff-roster'; branchName: string; search: string; afterStudentId: string | null; limit: number }
  | { action: 'my-history'; year: number }
  | { action: 'student-history'; studentId: string; year: number };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const BUTTON = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
const PRIMARY = BUTTON + ' bg-slate-900 text-white hover:bg-slate-800';
const SECONDARY = BUTTON + ' border border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
const FIELD = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-teal-600 disabled:bg-slate-100';

const STATUS_INFO: Record<Status, { label: string; code: string; className: string }> = {
  present: { label: 'Present', code: 'P', className: 'text-emerald-800 bg-emerald-100' },
  absent: { label: 'Absent', code: 'A', className: 'text-red-800 bg-red-100' },
  H: { label: 'Recorded H', code: 'H', className: 'text-purple-800 bg-purple-100' },
  HP: { label: 'Recorded HP', code: 'HP', className: 'text-purple-800 bg-purple-100' },
  W: { label: 'Recorded W', code: 'W', className: 'text-amber-800 bg-amber-100' },
  E: { label: 'Recorded E', code: 'E', className: 'text-blue-800 bg-blue-100' },
  unknown: { label: 'Other historical status', code: '?', className: 'text-slate-700 bg-slate-200' },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}
function textField(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max &&
    !/[\u0000-\u001f\u007f-\u009f]/.test(value);
}
function isStaff(value: unknown): value is StaffRole {
  return typeof value === 'string' && (STAFF_ROLES as readonly string[]).includes(value);
}
function isStatus(value: unknown): value is Status {
  return typeof value === 'string' && (STATUSES as readonly string[]).includes(value);
}
function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  if (year < 2000 || year > 2099) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function currentYear(): number {
  const year = Number(new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric' }).format(new Date()));
  return Number.isInteger(year) ? Math.max(2000, Math.min(2099, year)) : 2000;
}
function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}
function calendarKey(year: number, month: number, day: number): string {
  return String(year) + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}
function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(value + 'T00:00:00.000Z'));
}

class ApiError extends Error {
  constructor(public readonly status: number) { super('Attendance request failed'); }
}
function invalidReply(): never { throw new ApiError(503); }

async function post(operation: Operation, signal: AbortSignal): Promise<Record<string, unknown>> {
  const response = await fetch(operation.action === 'session' ? '/api/auth' : '/api/attendance', {
    method: 'POST',
    mode: 'same-origin',
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(operation),
    signal,
  });
  if (!response.ok) throw new ApiError(response.status);
  const value: unknown = await response.json();
  if (!isRecord(value) || value.success !== true) invalidReply();
  return value;
}

function parseSession(value: Record<string, unknown>): Session {
  if (value.authenticated === false) throw new ApiError(401);
  if (value.authenticated !== true || !isRecord(value.user) ||
      typeof value.expiresAt !== 'number' || !Number.isSafeInteger(value.expiresAt) ||
      value.expiresAt <= Date.now() || value.expiresAt > Date.now() + 31 * 60_000) invalidReply();
  const user = value.user;
  if (!isUuid(user.id) || !isUuid(user.principalId) ||
      user.id.toLowerCase() !== user.principalId.toLowerCase() ||
      (user.role !== 'student' && !isStaff(user.role))) invalidReply();
  if (user.role === 'student' && !isUuid(user.studentId)) invalidReply();
  if (user.role !== 'student' && user.studentId !== null) invalidReply();
  return {
    principalId: user.principalId.toLowerCase(),
    role: user.role,
    studentId: user.role === 'student' ? (user.studentId as string).toLowerCase() : null,
    expiresAt: value.expiresAt,
  };
}
function sameIdentity(a: Session, b: Session): boolean {
  return a.principalId === b.principalId && a.role === b.role && a.studentId === b.studentId;
}
function readStudent(value: unknown): Student {
  if (!isRecord(value) || !isUuid(value.studentId) || !textField(value.trustId, 80) ||
      !textField(value.fullName, 200) || !textField(value.branchName, 120)) invalidReply();
  return { studentId: value.studentId.toLowerCase(), trustId: value.trustId, fullName: value.fullName, branchName: value.branchName };
}
function readBranches(value: Record<string, unknown>): Branch[] {
  if (!isDate(value.todayDate) || !Array.isArray(value.branches) || value.branches.length > 100) invalidReply();
  const branches: Branch[] = value.branches.map((item: unknown) => {
    if (!isRecord(item) || !textField(item.branchName, 120) || item.canView !== true || typeof item.canMark !== 'boolean') invalidReply();
    return { branchName: item.branchName, canView: true };
  });
  if (new Set(branches.map(item => item.branchName)).size !== branches.length) invalidReply();
  return branches;
}
function readRoster(value: Record<string, unknown>, branch: string, after: string | null): Roster {
  if (!isDate(value.todayDate) || value.branchName !== branch ||
      !Array.isArray(value.students) || value.students.length > PAGE_SIZE) invalidReply();
  let previous = after;
  const students = value.students.map((item: unknown) => {
    const student = readStudent(item);
    if (student.branchName !== branch || (previous !== null && student.studentId <= previous)) invalidReply();
    previous = student.studentId;
    return student;
  });
  const cursor = value.nextCursor;
  if (cursor !== null && (!isUuid(cursor) || students.length !== PAGE_SIZE ||
      cursor.toLowerCase() !== students[students.length - 1]?.studentId)) invalidReply();
  return { students, nextCursor: typeof cursor === 'string' ? cursor.toLowerCase() : null };
}
function readReport(value: Record<string, unknown>, year: number, targetId: string, branch?: string): Report {
  if (value.year !== year || !Array.isArray(value.records) || value.records.length > 366) invalidReply();
  const student = readStudent(value.student);
  if (student.studentId !== targetId || (branch !== undefined && student.branchName !== branch)) throw new ApiError(403);
  let previous = '';
  const records: Entry[] = value.records.map((item: unknown) => {
    if (!isRecord(item) || !isDate(item.date) || Number(item.date.slice(0, 4)) !== year ||
        item.date <= previous || !isStatus(item.status)) invalidReply();
    previous = item.date;
    return { date: item.date, status: item.status };
  });
  return { year, student, records };
}
async function fetchReport(session: Session, year: number, target: Student | null, signal: AbortSignal): Promise<Report> {
  if (!Number.isInteger(year) || year < 2000 || year > 2099) throw new ApiError(400);
  if (session.role === 'student') {
    if (!session.studentId || target !== null) throw new ApiError(403);
    return readReport(await post({ action: 'my-history', year }, signal), year, session.studentId);
  }
  if (!target) throw new ApiError(403);
  return readReport(await post({ action: 'student-history', studentId: target.studentId, year }, signal), year, target.studentId, target.branchName);
}
function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Your verified session is unavailable or has changed. Sign in again.';
    if (error.status === 403) return 'Access is not authorized. Recheck your account and assigned branches.';
    if (error.status === 429) return 'Too many requests. Wait at least one minute before retrying.';
    if (error.status === 400) return 'The report request was rejected. Check the selected year.';
  }
  return 'Unable to load attendance now. Please check your connection and retry.';
}

export default function StudentAttendance({ onBack }: StudentAttendanceProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState<number | 'all'>('all');
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchName, setBranchName] = useState('');
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [roster, setRoster] = useState<Roster | null>(null);
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<Student | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const mounted = useRef(false);
  const active = useRef<AbortController | null>(null);

  const years = useMemo(() => {
    const latest = currentYear();
    return Array.from({ length: latest - 1999 }, (_, index) => latest - index);
  }, []);
  const monthIndices = month === 'all' ? MONTHS.map((_, index) => index) : [month];
  const visibleRecords = useMemo(() => (report?.records ?? []).filter(item =>
    month === 'all' || Number(item.date.slice(5, 7)) === month + 1), [report, month]);
  const attendanceMap = useMemo(() => new Map((report?.records ?? []).map(item => [item.date, item.status])), [report]);
  const stats = useMemo(() => {
    const present = visibleRecords.filter(item => item.status === 'present').length;
    const absent = visibleRecords.filter(item => item.status === 'absent').length;
    return { recorded: visibleRecords.length, present, absent, other: visibleRecords.length - present - absent };
  }, [visibleRecords]);

  function clearProtected() {
    setSession(null);
    setBranches([]);
    setBranchName('');
    setSearch('');
    setSubmittedSearch('');
    setRoster(null);
    setPage(1);
    setTarget(null);
    setReport(null);
    setMonth('all');
  }

  function live(signal: AbortSignal): boolean {
    return mounted.current && active.current?.signal === signal && !signal.aborted;
  }

  async function run(task: (signal: AbortSignal) => Promise<void>) {
    if (!mounted.current || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError('');
    const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      await task(controller.signal);
      if (controller.signal.aborted) throw new ApiError(503);
    } catch (cause) {
      if (mounted.current && active.current === controller) {
        // On all failures remove previously retrieved personal records.
        clearProtected();
        setError(errorMessage(cause));
      }
    } finally {
      window.clearTimeout(timer);
      if (active.current === controller) {
        active.current = null;
        if (mounted.current) setBusy(false);
      }
    }
  }

  async function verify(expected: Session, signal: AbortSignal): Promise<Session> {
    const fresh = parseSession(await post({ action: 'session' }, signal));
    if (!sameIdentity(expected, fresh)) throw new ApiError(401);
    if (!live(signal)) throw new ApiError(503);
    setSession(fresh);
    return fresh;
  }

  async function initialize(requestedYear = year) {
    if (!mounted.current || active.current) return;
    clearProtected();
    await run(async signal => {
      const fresh = parseSession(await post({ action: 'session' }, signal));
      if (!live(signal)) return;
      if (fresh.role === 'student') {
        const result = await fetchReport(fresh, requestedYear, null, signal);
        if (!live(signal)) return;
        setReport(result);
      } else {
        const assigned = readBranches(await post({ action: 'list-branches' }, signal));
        if (!live(signal)) return;
        setBranches(assigned);
      }
      setSession(fresh);
    });
  }

  useEffect(() => {
    mounted.current = true;
    void initialize();
    const offline = () => {
      active.current?.abort();
      active.current = null;
      clearProtected();
      setBusy(false);
      setError('Connection lost. Recheck access when you are online.');
    };
    const pageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        active.current?.abort();
        active.current = null;
        clearProtected();
        setBusy(false);
        setError('Recheck access to view this report.');
      }
    };
    window.addEventListener('offline', offline);
    window.addEventListener('pageshow', pageShow);
    return () => {
      mounted.current = false;
      active.current?.abort();
      active.current = null;
      window.removeEventListener('offline', offline);
      window.removeEventListener('pageshow', pageShow);
    };
    // The App session gate remounts this component on identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const expiry = session?.expiresAt ?? null;
  useEffect(() => {
    if (expiry === null) return;
    const expire = () => {
      active.current?.abort();
      active.current = null;
      clearProtected();
      setBusy(false);
      setError('Your session has expired. Recheck access.');
    };
    const timer = window.setTimeout(expire, Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiry]);

  function resetSelection() {
    setReport(null);
    setTarget(null);
    setMonth('all');
  }

  async function loadRoster(name: string, term: string, cursor: string | null, pageNumber: number) {
    if (busy || active.current || !session || !isStaff(session.role) ||
        !branches.some(item => item.branchName === name)) return;
    const expected = session;
    resetSelection();
    setRoster(null);
    setSubmittedSearch(term);
    await run(async signal => {
      await verify(expected, signal);
      const result = readRoster(await post({ action: 'staff-roster', branchName: name, search: term, afterStudentId: cursor, limit: PAGE_SIZE }, signal), name, cursor);
      if (!live(signal)) return;
      setRoster(result);
      setPage(pageNumber);
    });
  }

  function chooseBranch(name: string) {
    if (busy || active.current) return;
    setBranchName(name);
    setSearch('');
    setSubmittedSearch('');
    setRoster(null);
    setPage(1);
    resetSelection();
    if (name) void loadRoster(name, '', null, 1);
  }

  async function loadHistory(nextYear: number, nextTarget: Student | null) {
    if (busy || active.current || !session) return;
    const expected = session;
    if (isStaff(expected.role) && (!nextTarget || nextTarget.branchName !== branchName ||
        !roster?.students.some(item => item.studentId === nextTarget.studentId))) return;
    if (expected.role === 'student' && nextTarget !== null) return;
    setYear(nextYear);
    setTarget(nextTarget);
    setReport(null);
    setMonth('all');
    await run(async signal => {
      const fresh = await verify(expected, signal);
      const result = await fetchReport(fresh, nextYear, nextTarget, signal);
      if (!live(signal)) return;
      setReport(result);
    });
  }

  function changeYear(nextYear: number) {
    if (busy || active.current || !Number.isInteger(nextYear) || nextYear < 2000 || nextYear > 2099) return;
    if (session?.role === 'student' || target) void loadHistory(nextYear, target);
    else { setYear(nextYear); resetSelection(); }
  }

  function reportUsable(): boolean {
    return !!session && !!report && session.expiresAt > Date.now() && report.year === year && !busy && !active.current;
  }

  async function exportReport() {
    if (!reportUsable() || !session || !report) return;
    const expected = session;
    const selectedMonth = month;
    const selectedYear = report.year;
    const selectedTarget = target;
    // Reauthorize the report and export fresh, minimal, validated records.
    setReport(null);
    await run(async signal => {
      const fresh = await verify(expected, signal);
      const result = await fetchReport(fresh, selectedYear, selectedTarget, signal);
      if (!live(signal)) return;
      if (fresh.expiresAt <= Date.now()) throw new ApiError(401);
      const rows = result.records.filter(item => selectedMonth === 'all' || Number(item.date.slice(5, 7)) === selectedMonth + 1);
      // Only validated dates and fixed status codes, no untrusted CSV formula cells.
      const csv = ['Date,Status', ...rows.map(item => item.date + ',' + item.status)].join('\r\n') + '\r\n';
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'attendance-' + selectedYear + (selectedMonth === 'all' ? '' : '-' + String(selectedMonth + 1).padStart(2, '0')) + '.csv';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setReport(result);
    });
  }

  const period = month === 'all' ? String(year) : MONTHS[month] + ' ' + year;
  const isStaffView = session !== null && isStaff(session.role);

  return (
    <section className="pss-attendance-report min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-5">
        <button type="button" onClick={onBack} className="no-print inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-5 w-5" aria-hidden="true" /> Back to Home
        </button>
        <header className="no-print rounded-3xl bg-slate-900 p-6 text-white sm:p-8">
          <div className="flex items-center gap-3">
            <CalendarDays className="h-7 w-7 text-teal-300" aria-hidden="true" />
            <h1 className="text-2xl font-bold">Attendance Report</h1>
          </div>
          <p className="mt-3 text-sm text-slate-300">View verified attendance records for your permitted account or assigned branch.</p>
        </header>

        {error && <div role="alert" className="no-print flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />{error}</div>}
        {busy && <div role="status" className="no-print flex items-center gap-2 rounded-xl bg-white p-4 text-sm text-slate-600"><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Checking access and loading attendance…</div>}

        {!session && !busy && (
          <div className="no-print space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold">Attendance access unavailable</h2>
            <p className="text-sm text-slate-600">Use a verified student or staff account to view attendance.</p>
            <div className="flex flex-wrap gap-3">
              <button type="button" className={PRIMARY} onClick={() => void initialize()}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Recheck access</button>
              <Link to="/signup?mode=signin" className={SECONDARY}>Student sign-in</Link>
              <Link to="/admin-login" className={SECONDARY}>Staff sign-in</Link>
            </div>
          </div>
        )}

        {session && (
          <div className="no-print space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700"><ShieldCheck className="h-5 w-5 text-teal-700" aria-hidden="true" />{isStaffView ? 'Assigned branch access' : 'Your attendance records'}</div>
              <button type="button" disabled={busy} className={SECONDARY} onClick={() => void initialize()}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Recheck access</button>
            </div>
            <label className="block max-w-xs space-y-2">
              <span className="text-sm font-semibold text-slate-700">Calendar year</span>
              <select className={FIELD} value={year} disabled={busy} onChange={e => changeYear(Number(e.target.value))}>
                {years.map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>

            {isStaffView && (
              branches.length === 0 ? <p className="text-sm text-slate-600">No attendance-view branches are assigned to your account. Contact PSS Trust.</p> : (
                <div className="space-y-4">
                  <label className="block space-y-2">
                    <span className="text-sm font-semibold text-slate-700">Choose assigned branch</span>
                    <select className={FIELD} value={branchName} disabled={busy} onChange={e => chooseBranch(e.target.value)}>
                      <option value="">Select a branch</option>
                      {branches.map(item => <option key={item.branchName} value={item.branchName}>{item.branchName}</option>)}
                    </select>
                  </label>
                  {branchName && (
                    <form className="flex flex-wrap items-end gap-3" onSubmit={e => { e.preventDefault(); void loadRoster(branchName, search.trim(), null, 1); }}>
                      <label className="min-w-[12rem] flex-1 space-y-2">
                        <span className="text-sm font-semibold text-slate-700">Find student by name or SID within this branch</span>
                        <input type="search" maxLength={80} autoComplete="off" className={FIELD} value={search} disabled={busy} onChange={e => setSearch(e.target.value)} />
                      </label>
                      <button type="submit" className={PRIMARY} disabled={busy}><Search className="h-4 w-4" aria-hidden="true" /> Search</button>
                      <button type="button" className={SECONDARY} disabled={busy} onClick={() => void loadRoster(branchName, submittedSearch, null, 1)}>Refresh roster</button>
                    </form>
                  )}
                  {roster && (
                    <div className="rounded-xl border border-slate-200 p-4">
                      <p className="text-sm font-semibold text-slate-700">Students · Page {page}</p>
                      {roster.students.length === 0 ? <p className="mt-3 text-sm text-slate-600">No students found.</p> : (
                        <ul className="mt-2 divide-y divide-slate-100">
                          {roster.students.map(item => (
                            <li key={item.studentId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                              <div className="min-w-0 flex-1">
                                <p className="break-words text-sm font-semibold">{item.fullName}</p>
                                <p className="break-words text-xs text-slate-500">SID: {item.trustId}</p>
                              </div>
                              <button type="button" className={SECONDARY} disabled={busy} aria-pressed={target?.studentId === item.studentId} onClick={() => void loadHistory(year, item)}>View report</button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {page > 1 && <button type="button" className={SECONDARY} disabled={busy} onClick={() => void loadRoster(branchName, submittedSearch, null, 1)}>First page</button>}
                        {roster.nextCursor && <button type="button" className={SECONDARY} disabled={busy} onClick={() => void loadRoster(branchName, submittedSearch, roster.nextCursor, page + 1)}>Next page</button>}
                      </div>
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        )}

        {session && report && session.expiresAt > Date.now() && report.year === year && (
          <div className="space-y-5">
            <div className="report-surface rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-slate-100 p-4 no-print"><UserRound className="h-7 w-7 text-slate-500" aria-hidden="true" /></div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-teal-700">PSS Trust · Attendance report</p>
                    <h2 className="mt-1 break-words text-2xl font-bold">{report.student.fullName}</h2>
                    <p className="mt-2 break-words text-sm text-slate-600">SID: {report.student.trustId}</p>
                    <p className="break-words text-sm text-slate-600">Branch: {report.student.branchName}</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">Period: {period}</p>
                  </div>
                </div>
                <label className="no-print block min-w-[11rem] space-y-2">
                  <span className="text-sm font-semibold text-slate-700">Month filter</span>
                  <select className={FIELD} value={month} disabled={busy} onChange={e => setMonth(e.target.value === 'all' ? 'all' : Number(e.target.value))}>
                    <option value="all">All months</option>
                    {MONTHS.map((value, index) => <option key={value} value={index}>{value}</option>)}
                  </select>
                </label>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  {label:'Recorded days', value:stats.recorded, cls:'text-slate-900'},
                  {label:'Present', value:stats.present, cls:'text-emerald-700'},
                  {label:'Absent', value:stats.absent, cls:'text-red-700'},
                  {label:'Other recorded status', value:stats.other, cls:'text-slate-700'},
                ].map(item => <div className="rounded-xl border border-slate-200 p-4" key={item.label}><p className="text-xs font-semibold text-slate-500">{item.label}</p><p className={'mt-2 text-2xl font-bold tabular-nums ' + item.cls}>{item.value}</p></div>)}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-slate-600">Counts describe the selected period only. An unrecorded date is not an absence. Official attendance percentage and working-day rules are not inferred from these records.</p>
            </div>

            <div className="report-surface rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold">Attendance calendar · {period}</h3>
                <p className="text-xs text-slate-500">Attendance calendar dates (IST)</p>
              </div>
              {visibleRecords.length === 0 && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">No attendance records for this period.</p>}
              <div className="report-scroll mt-4 overflow-x-auto">
                <table className="attendance-calendar w-full border-collapse text-center text-xs" aria-label={'Attendance calendar for ' + period}>
                  <thead>
                    <tr className="bg-slate-100">
                      <th scope="col" className="p-2 text-left font-semibold">Month</th>
                      {DAYS.map(day => <th scope="col" className="min-w-[32px] border border-slate-200 p-2 font-semibold" key={day}>{day}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {monthIndices.map(index => (
                      <tr key={index}>
                        <th scope="row" className="border border-slate-200 p-2 text-left font-semibold">{MONTHS[index]}</th>
                        {DAYS.map(day => {
                          const valid = day <= daysInMonth(report.year, index);
                          const key = calendarKey(report.year, index, day);
                          const status = valid ? attendanceMap.get(key) : undefined;
                          const label = !valid ? 'Not a calendar day' : formatDate(key) + ': ' + (status ? STATUS_INFO[status].label : 'Not recorded');
                          return (
                            <td key={day} title={label} aria-label={label} className={'min-w-[32px] border border-slate-200 p-2 font-semibold ' + (!valid ? 'bg-slate-100 text-slate-400' : status ? STATUS_INFO[status].className : 'text-slate-400')}>
                              {!valid ? '—' : status ? STATUS_INFO[status].code : '·'}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
                {STATUSES.map(status => <span className="inline-flex items-center gap-1" key={status}><span className={'rounded px-2 py-1 font-semibold ' + STATUS_INFO[status].className}>{STATUS_INFO[status].code}</span>{STATUS_INFO[status].label}</span>)}
                <span className="inline-flex items-center gap-1"><span className="rounded bg-slate-50 px-2 py-1">·</span>Not recorded</span>
                <span className="inline-flex items-center gap-1"><span className="rounded bg-slate-100 px-2 py-1">—</span>Invalid date</span>
              </div>
            </div>

            <div className="no-print flex flex-wrap items-center justify-end gap-3">
              <p className="mr-auto max-w-sm text-xs leading-relaxed text-slate-500">Reports contain private attendance information. Keep printed or downloaded copies secure.</p>
              <button type="button" className={SECONDARY} disabled={busy} onClick={() => void loadHistory(year, target)}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh report</button>
              <button type="button" className={SECONDARY} disabled={busy} onClick={() => { if (reportUsable()) window.print(); }}><Printer className="h-4 w-4" aria-hidden="true" /> Print report</button>
              <button type="button" className={PRIMARY} disabled={busy} onClick={() => void exportReport()}><Download className="h-4 w-4" aria-hidden="true" /> Export CSV</button>
            </div>
          </div>
        )}
      </div>
      <style>{`
        @media print {
          @page { size: landscape; margin: 10mm; }
          .pss-attendance-report { background: white !important; min-height: 0 !important; padding: 0 !important; }
          .pss-attendance-report .no-print { display: none !important; }
          .pss-attendance-report .report-scroll { overflow: visible !important; }
          .pss-attendance-report .attendance-calendar { table-layout: fixed; width: 100%; font-size: 8px; }
          .pss-attendance-report .attendance-calendar th,
          .pss-attendance-report .attendance-calendar td { min-width: 0 !important; padding: 3px !important; }
          .pss-attendance-report .attendance-calendar th:first-child { width: 12%; }
          .pss-attendance-report .report-surface { box-shadow: none !important; break-inside: avoid; }
          .pss-attendance-report * { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
      `}</style>
    </section>
  );
}
