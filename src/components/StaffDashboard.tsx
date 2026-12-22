/**
 * PSS TRUST — shared, read-only staff dashboard foundation.
 *
 * Create src/components/StaffDashboard.tsx. All three dashboard entry
 * components will import it and pass their fixed expectedRole and the
 * verified-session gate's onLogout callback.
 *
 * STAGED CUTOVER ONLY. This file does not activate any route or feature flag.
 * The parent App.tsx SessionGate and the database RPC must enforce access.
 *
 * This dashboard uses only existing /api/auth (session) and /api/attendance
 * (list-branches). It is intentionally limited to approved attendance access.
 * Student administration, fee applications, notices, staff/branch management,
 * password changes and biometric enrollment administration require separate
 * secure APIs. Do not reconnect legacy endpoints or grant browser table access.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Building2, CalendarDays, ClipboardCheck, Home, Loader2, LogOut, RefreshCw, ShieldCheck } from 'lucide-react';

export type StaffRole = 'chairman' | 'super_incharge' | 'branch_incharge';

interface StaffDashboardProps {
  expectedRole: StaffRole;
  onLogout: () => void;
}

const TITLES: Record<StaffRole, string> = {
  chairman: 'Chairman Dashboard',
  super_incharge: 'Super Incharge Dashboard',
  branch_incharge: 'Branch Incharge Dashboard',
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIMEOUT_MS = 20_000;
const REFRESH_MS = 60_000;
const BUTTON = 'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
const PRIMARY = BUTTON + ' bg-slate-900 text-white hover:bg-slate-800';
const SECONDARY = BUTTON + ' border border-slate-200 bg-white text-slate-700 hover:bg-slate-50';

type Identity = { principalId: string; role: StaffRole; expiresAt: number };
type Branch = { branchName: string; canMark: boolean };
type Snapshot = { todayDate: string; branches: Branch[] };
type State =
  | { kind: 'loading' }
  | { kind: 'ready'; identity: Identity; snapshot: Snapshot }
  | { kind: 'error'; message: string; status: number }
  | { kind: 'signing-out' };

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function uuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}
function textField(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.length <= max && value.trim().length > 0 &&
    !/[\u0000-\u001f\u007f-\u009f]/.test(value);
}
function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  if (year < 2000 || year > 2099) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function displayDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(value + 'T00:00:00.000Z'));
}

class ApiError extends Error {
  constructor(public readonly status: number) { super('Staff dashboard request failed'); }
}
function invalidReply(): never { throw new ApiError(503); }

async function post(action: 'session' | 'list-branches', signal: AbortSignal): Promise<Record<string, unknown>> {
  const response = await fetch(action === 'session' ? '/api/auth' : '/api/attendance', {
    method: 'POST',
    mode: 'same-origin',
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ action }),
    signal,
  });
  if (!response.ok) throw new ApiError(response.status);
  const value: unknown = await response.json();
  if (!object(value) || value.success !== true) invalidReply();
  return value;
}

function readIdentity(value: Record<string, unknown>, expectedRole: StaffRole): Identity {
  if (value.authenticated === false) throw new ApiError(401);
  if (value.authenticated !== true || !object(value.user) ||
      typeof value.expiresAt !== 'number' || !Number.isSafeInteger(value.expiresAt) ||
      value.expiresAt <= Date.now() || value.expiresAt > Date.now() + 31 * 60_000) invalidReply();
  const user = value.user;
  if (!uuid(user.id) || !uuid(user.principalId) ||
      user.id.toLowerCase() !== user.principalId.toLowerCase()) invalidReply();
  if (user.role !== expectedRole || user.studentId !== null) throw new ApiError(403);
  return { principalId: user.principalId.toLowerCase(), role: expectedRole, expiresAt: value.expiresAt };
}

function readSnapshot(value: Record<string, unknown>): Snapshot {
  if (!validDate(value.todayDate) || !Array.isArray(value.branches) || value.branches.length > 100) invalidReply();
  const branches: Branch[] = value.branches.map((item: unknown) => {
    if (!object(item) || !textField(item.branchName, 120) || item.canView !== true ||
        typeof item.canMark !== 'boolean') invalidReply();
    return { branchName: item.branchName, canMark: item.canMark };
  });
  if (new Set(branches.map(branch => branch.branchName)).size !== branches.length) invalidReply();
  return { todayDate: value.todayDate, branches };
}

function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Your verified staff session is no longer available. Sign in again.';
    if (error.status === 403) return 'This account is not authorized for this dashboard or attendance access.';
    if (error.status === 429) return 'Too many requests. Wait at least one minute before trying again.';
  }
  return 'Attendance access could not be checked. The service may be in maintenance or temporarily unavailable.';
}

export default function StaffDashboard({ expectedRole, onLogout }: StaffDashboardProps) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const mounted = useRef(false);
  const active = useRef<AbortController | null>(null);
  const lastStart = useRef(0);
  const knownPrincipal = useRef<string | null>(null);
  const signingOut = useRef(false);

  const refresh = useCallback(async (forced = false) => {
    if (!mounted.current || signingOut.current || active.current) return;
    if (!forced && Date.now() - lastStart.current < REFRESH_MS) return;
    const controller = new AbortController();
    active.current = controller;
    lastStart.current = Date.now();
    // Hide previously retrieved branch details until both checks succeed.
    setState({ kind: 'loading' });
    const timeout = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
    const current = () => mounted.current && !signingOut.current && active.current === controller;
    try {
      const identity = readIdentity(await post('session', controller.signal), expectedRole);
      if (!current()) return;
      if (controller.signal.aborted) throw new ApiError(503);
      if (knownPrincipal.current !== null && knownPrincipal.current !== identity.principalId) throw new ApiError(401);
      knownPrincipal.current = identity.principalId;
      // This call independently enforces the OTP session and scoped grants in SQL.
      const snapshot = readSnapshot(await post('list-branches', controller.signal));
      if (!current()) return;
      if (controller.signal.aborted) throw new ApiError(503);
      if (identity.expiresAt <= Date.now()) throw new ApiError(401);
      setState({ kind: 'ready', identity, snapshot });
    } catch (error) {
      if (current()) {
        setState({ kind: 'error', message: describeError(error), status: error instanceof ApiError ? error.status : 503 });
      }
    } finally {
      window.clearTimeout(timeout);
      if (active.current === controller) active.current = null;
    }
  }, [expectedRole]);

  useEffect(() => {
    mounted.current = true;
    signingOut.current = false;
    knownPrincipal.current = null;
    void refresh(true);
    const recheckVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const offline = () => {
      if (signingOut.current) return;
      active.current?.abort();
      active.current = null;
      setState({ kind: 'error', status: 503, message: 'Connection lost. Recheck access when you are online.' });
    };
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted && !signingOut.current) {
        active.current?.abort();
        active.current = null;
        void refresh(true);
      }
    };
    const online = () => { void refresh(true); };
    const interval = window.setInterval(recheckVisible, REFRESH_MS);
    window.addEventListener('focus', recheckVisible);
    window.addEventListener('offline', offline);
    window.addEventListener('online', online);
    window.addEventListener('pageshow', restored);
    document.addEventListener('visibilitychange', recheckVisible);
    return () => {
      mounted.current = false;
      active.current?.abort();
      active.current = null;
      window.clearInterval(interval);
      window.removeEventListener('focus', recheckVisible);
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', online);
      window.removeEventListener('pageshow', restored);
      document.removeEventListener('visibilitychange', recheckVisible);
    };
  }, [refresh]);

  const expiresAt = state.kind === 'ready' ? state.identity.expiresAt : null;
  useEffect(() => {
    if (expiresAt === null) return;
    const timer = window.setTimeout(() => {
      if (signingOut.current) return;
      active.current?.abort();
      active.current = null;
      setState({ kind: 'error', status: 401, message: 'Your staff session has expired. Sign in again or recheck access.' });
    }, Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt]);

  function signOut() {
    if (signingOut.current) return;
    signingOut.current = true;
    active.current?.abort();
    active.current = null;
    knownPrincipal.current = null;
    setState({ kind: 'signing-out' });
    // App.tsx performs server-side session revocation and confirms logout.
    // Never claim success here or rely on clearing browser storage.
    try { onLogout(); }
    catch {
      signingOut.current = false;
      setState({ kind: 'error', status: 503, message: 'Sign-out was not confirmed. Retry sign-out.' });
    }
  }

  const current = state.kind === 'ready' && state.identity.role === expectedRole && state.identity.expiresAt > Date.now()
    ? state.snapshot : null;
  const branchCount = current?.branches.length ?? 0;
  const markCount = current?.branches.filter(item => item.canMark).length ?? 0;
  const viewOnlyCount = branchCount - markCount;

  return (
    <section className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-3xl bg-slate-900 p-6 text-white sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-teal-200">PSS Trust</p>
              <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{TITLES[expectedRole]}</h1>
              <p className="mt-2 text-sm text-slate-300">Staff attendance workspace</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/" className={BUTTON + ' bg-white/10 text-white hover:bg-white/20'}><Home className="h-4 w-4" aria-hidden="true" /> Home</Link>
              <button type="button" disabled={state.kind === 'signing-out'} className={BUTTON + ' bg-white text-slate-900 hover:bg-slate-100'} onClick={signOut}>
                <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
              </button>
            </div>
          </div>
        </header>

        {(state.kind === 'loading' || state.kind === 'signing-out') && (
          <div role="status" className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
            <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin" />
            {state.kind === 'signing-out' ? 'Waiting for server sign-out confirmation…' : 'Checking your account and branch permissions…'}
          </div>
        )}

        {state.kind === 'error' && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div role="alert" className="flex gap-3 text-sm text-red-800">
              <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <div><h2 className="font-semibold">Access unavailable</h2><p className="mt-1">{state.message}</p></div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" className={PRIMARY} onClick={() => void refresh(true)}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Recheck access</button>
              {state.status === 401 && <Link className={SECONDARY} to="/admin-login">Staff sign-in</Link>}
              <Link className={SECONDARY} to="/contact-us">Contact PSS Trust</Link>
            </div>
          </div>
        )}

        {state.kind === 'ready' && !current && (
          <div role="alert" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700">Session expired. <button type="button" className={SECONDARY + ' ml-2'} onClick={() => void refresh(true)}>Recheck access</button></div>
        )}

        {current && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700"><ShieldCheck aria-hidden="true" className="h-5 w-5 text-teal-700" /> Verified staff access <span className="font-normal text-slate-500">· {displayDate(current.todayDate)} (IST)</span></div>
              <button type="button" className={SECONDARY} onClick={() => void refresh(true)}><RefreshCw className="h-4 w-4" aria-hidden="true" /> Refresh permissions</button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {label:'Assigned attendance branches',value:branchCount},
                {label:'Can record attendance',value:markCount},
                {label:'View-only branches',value:viewOnlyCount},
              ].map(item => (
                <div className="rounded-2xl border border-slate-200 bg-white p-5" key={item.label}>
                  <p className="text-sm font-semibold text-slate-600">{item.label}</p>
                  <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Building2 aria-hidden="true" className="h-5 w-5 text-teal-700" /> Your assigned branches</h2>
              {branchCount === 0 ? (
                <p className="text-sm text-slate-600">No attendance-view branches have been assigned to you. Contact PSS Trust to request the appropriate approval.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {current.branches.map(branch => (
                    <li key={branch.branchName} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <p className="min-w-0 break-words font-semibold text-slate-900">{branch.branchName}</p>
                      <span className={'rounded-full px-3 py-1 text-xs font-semibold ' + (branch.canMark ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600')}>{branch.canMark ? 'View and record' : 'View only'}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs leading-relaxed text-slate-500">These assignments apply to attendance only. They do not grant access to other student or administrative data.</p>
            </div>

            {branchCount > 0 && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex flex-col items-start gap-3 rounded-2xl border border-slate-200 bg-white p-6">
                  <CalendarDays className="h-7 w-7 text-teal-700" aria-hidden="true" />
                  <h2 className="text-lg font-bold">Student attendance reports</h2>
                  <p className="flex-1 text-sm leading-relaxed text-slate-600">Look up records for students in your assigned branches.</p>
                  <Link to="/student-attendance" className={PRIMARY}>Open reports <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                </div>
                {markCount > 0 && (
                  <div className="flex flex-col items-start gap-3 rounded-2xl border border-slate-200 bg-white p-6">
                    <ClipboardCheck className="h-7 w-7 text-teal-700" aria-hidden="true" />
                    <h2 className="text-lg font-bold">Daily attendance</h2>
                    <p className="flex-1 text-sm leading-relaxed text-slate-600">Record a student's presence after observing them in person at a permitted branch.</p>
                    <Link to="/daily-attendance" className={PRIMARY}>Open daily attendance <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        <aside className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-relaxed text-slate-600">
          <h2 className="font-semibold text-slate-900">Other administration functions</h2>
          <p className="mt-2">Student editing, fee approvals, notices, staff and branch administration, password changes and biometric administration remain unavailable during the secure migration.</p>
        </aside>
      </div>
    </section>
  );
}
