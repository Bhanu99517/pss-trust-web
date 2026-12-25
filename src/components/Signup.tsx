/**
 * PSS Trust — approved-student sign-in and staff-assisted onboarding.
 *
 * The legacy self-registration / shared chairman signup code is deliberately
 * removed. This page DOES NOT create student records, grant roles, verify
 * identity from a client-supplied student ID, or collect identity documents.
 *
 * Required: new api/auth.ts, both security migrations, an independently
 * provisioned student/email binding, secure enrollment and the updated App.tsx.
 * Keep /signup in maintenance until those dependencies are tested on staging.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const PSS_LOGO = 'https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/a84f56a0-4104-45b1-8c19-e9d129a3f77f.jpg';
const REQUEST_TIMEOUT_MS = 45_000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface SignupProps {
  onBack: () => void;
  // Retained for App.tsx compatibility. The argument is read only from a
  // verified server receipt; App independently revalidates the same session.
  onSuccess: (studentId: string) => void;
}

type AuthAction =
  | { action: 'start-student-login'; email: string }
  | { action: 'verify-login-otp'; otp: string }
  | { action: 'resend-login-otp' | 'session' | 'cancel-login' | 'logout' };
type Phase = 'checking' | 'email' | 'otp' | 'student' | 'staff' | 'unavailable' | 'logout-unconfirmed';
type Operation = 'session' | 'start' | 'verify' | 'resend' | 'cancel' | 'logout' | 'continue';
type Challenge = { expiresAt: number; pendingExpiresAt: number; resendAt: number };
type SessionResult =
  | { kind: 'anonymous' }
  | { kind: 'student'; studentId: string }
  | { kind: 'staff' };
type Reply = { ok: boolean; status: number; body: unknown; retryAt: number };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  if (email.length < 5 || email.length > 254 ||
      !/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,63}$/.test(email)) return null;
  const [local, domain] = email.split('@');
  if (!local || local.length > 64 || local.startsWith('.') ||
      local.endsWith('.') || local.includes('..')) return null;
  if (domain.split('.').some(label =>
    !label || label.length > 63 || label.startsWith('-') || label.endsWith('-'))) return null;
  return email;
}

function readChallenge(value: unknown): Challenge | null {
  if (!isRecord(value) || value.success !== true || value.otpRequired !== true) return null;
  const { expiresAt, pendingExpiresAt, resendAfterSeconds } = value;
  const now = Date.now();
  if (typeof expiresAt !== 'number' || !Number.isSafeInteger(expiresAt) ||
      typeof pendingExpiresAt !== 'number' || !Number.isSafeInteger(pendingExpiresAt) ||
      expiresAt <= now || pendingExpiresAt < expiresAt ||
      pendingExpiresAt > now + 11 * 60_000 ||
      typeof resendAfterSeconds !== 'number' || !Number.isInteger(resendAfterSeconds) ||
      resendAfterSeconds < 0 || resendAfterSeconds > 60) return null;
  return { expiresAt, pendingExpiresAt, resendAt: now + resendAfterSeconds * 1000 };
}

function readSession(value: unknown): SessionResult | null {
  if (!isRecord(value) || value.success !== true) return null;
  if (value.authenticated === false) return { kind: 'anonymous' };
  if (value.authenticated !== true || !isRecord(value.user) ||
      typeof value.expiresAt !== 'number' || !Number.isSafeInteger(value.expiresAt) ||
      value.expiresAt <= Date.now() || value.expiresAt > Date.now() + 31 * 60_000) return null;
  const { id, principalId, role, studentId, email } = value.user;
  if (typeof id !== 'string' || !UUID_PATTERN.test(id) ||
      typeof principalId !== 'string' || id.toLowerCase() !== principalId.toLowerCase() ||
      typeof email !== 'string' || !normalizeEmail(email)) return null;
  if (role === 'student' && typeof studentId === 'string' && UUID_PATTERN.test(studentId)) {
    return { kind: 'student', studentId: studentId.toLowerCase() };
  }
  if ((role === 'chairman' || role === 'super_incharge' || role === 'branch_incharge') &&
      studentId === null) return { kind: 'staff' };
  return null;
}

function secondsLeft(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

async function requestAuth(action: AuthAction, signal: AbortSignal): Promise<Reply> {
  const response = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'same-origin',
    redirect: 'error',
    cache: 'no-store',
    body: JSON.stringify(action),
    signal,
  });
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    if (signal.aborted) throw new Error('Request interrupted');
  }
  const header = response.headers.get('Retry-After');
  const seconds = header !== null && /^\d+$/.test(header) ? Number(header) : 60;
  return {
    ok: response.ok,
    status: response.status,
    body,
    retryAt: Date.now() + Math.min(600, Math.max(1, seconds)) * 1000,
  };
}

const PRIMARY = 'w-full rounded-xl bg-emerald-700 px-5 py-4 font-bold text-white hover:bg-emerald-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed';
const SECONDARY = 'w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50';
const INPUT = 'w-full rounded-xl border border-slate-200 px-4 py-3 text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 disabled:bg-slate-50';

export default function Signup({ onBack, onSuccess }: SignupProps) {
  const [phase, setPhase] = useState<Phase>('checking');
  const [busy, setBusy] = useState<Operation | null>(null);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [startRetryAt, setStartRetryAt] = useState(0);
  const [resendRetryAt, setResendRetryAt] = useState(0);
  const [verifyRetryAt, setVerifyRetryAt] = useState(0);
  const [serverExpired, setServerExpired] = useState(false);
  const [terminal, setTerminal] = useState(false);
  const [cancelUnconfirmed, setCancelUnconfirmed] = useState(false);
  const request = useRef<AbortController | null>(null);
  const callbacks = useRef({ onBack, onSuccess });

  useEffect(() => { callbacks.current = { onBack, onSuccess }; }, [onBack, onSuccess]);

  const clearChallenge = useCallback(() => {
    setChallenge(null);
    setOtp('');
    setServerExpired(false);
    setTerminal(false);
    setResendRetryAt(0);
    setVerifyRetryAt(0);
    setCancelUnconfirmed(false);
  }, []);

  const run = useCallback(async (operation: Operation, action: AuthAction) => {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(operation);
    setError('');
    setNotice('');
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const handleFailure = (reply: Reply) => {
      const code = isRecord(reply.body) && typeof reply.body.code === 'string'
        ? reply.body.code : '';

      if (operation === 'session' || operation === 'continue') {
        setPhase('unavailable');
        setError('Unable to verify your session. Please retry.');
        return;
      }
      if (operation === 'logout') {
        clearChallenge();
        setPhase('logout-unconfirmed');
        setError('The server did not confirm sign-out. Please retry, especially on a shared device.');
        return;
      }
      if (operation === 'cancel') {
        setCancelUnconfirmed(true);
        setError('Cancellation was not confirmed. You may retry or return to sign-in. The unfinished challenge expires on the server.');
        return;
      }
      if (operation !== 'start' &&
          (code === 'pending_expired' || code === 'invalid_state' ||
           code === 'attempts_exceeded' || code === 'unauthenticated' ||
           code === 'forbidden' || reply.status === 403 || reply.status === 409)) {
        setTerminal(true);
        setOtp('');
        setError(code === 'attempts_exceeded'
          ? 'Too many failed attempts. Start a new sign-in when permitted.'
          : 'This sign-in attempt can no longer continue. Please start again.');
        return;
      }
      if (code === 'otp_expired') {
        setServerExpired(true);
        setOtp('');
        setError('This code has expired. Request a new code if available.');
        return;
      }
      if (reply.status === 429) {
        if (operation === 'start') setStartRetryAt(reply.retryAt);
        else if (operation === 'resend') setResendRetryAt(reply.retryAt);
        else setVerifyRetryAt(reply.retryAt);
        setNow(Date.now());
        setError('Too many requests. Wait before trying again. Server limits still apply.');
        return;
      }
      if (operation === 'start' && ['mail-configuration','mail-delivery','configuration-error','database-setup'].includes(code)) {
        setError(code === 'mail-delivery' ? 'Email delivery failed. Please try again later or contact PSS Trust staff.' : 'Sign-in setup is incomplete. Please contact PSS Trust staff.');
        return;
      }
      if (operation === 'start' && reply.status === 400) {
        setError('Enter a valid email address.');
        return;
      }
      if (operation === 'verify' && reply.status === 401) {
        setError('Invalid or expired code. Use the most recent verification code.');
        return;
      }
      if (operation === 'resend' && (reply.status === 401 || reply.status >= 500)) {
        setTerminal(true);
        setOtp('');
        setError('Unable to confirm a new code. Please start a new sign-in.');
        return;
      }
      setError('The sign-in service is temporarily unavailable. Please try again later or contact PSS Trust.');
    };

    try {
      const reply = await requestAuth(action, controller.signal);
      if (request.current !== controller) return;
      if (!reply.ok) {
        handleFailure(reply);
        return;
      }

      if (operation === 'start' || operation === 'resend') {
        const next = readChallenge(reply.body);
        if (!next) {
          setTerminal(operation === 'resend');
          setError('Unable to confirm a verification challenge. Please start again.');
          return;
        }
        setChallenge(next);
        setEmail('');
        setOtp('');
        setNow(Date.now());
        setServerExpired(false);
        setTerminal(false);
        setCancelUnconfirmed(false);
        setResendRetryAt(0);
        if (operation === 'start') setVerifyRetryAt(0);
        setPhase('otp');
        // The API intentionally does not disclose account existence or delivery.
        setNotice(operation === 'resend'
          ? 'If a new code was delivered, use the latest email.'
          : 'If this email is linked to an approved student account, a code will be sent.');
        return;
      }

      if (operation === 'cancel' || operation === 'logout') {
        if (!isRecord(reply.body) || reply.body.success !== true) {
          handleFailure(reply);
          return;
        }
        clearChallenge();
        setEmail('');
        setPhase('email');
        return;
      }

      const session = readSession(reply.body);
      if (!session || (operation === 'verify' && session.kind === 'anonymous')) {
        if (operation === 'verify') {
          setTerminal(true);
          setError('Unable to confirm the verified account. Please start again.');
        } else {
          setPhase('unavailable');
          setError('Unable to verify your session. Please retry.');
        }
        return;
      }

      if (session.kind === 'anonymous') {
        clearChallenge();
        setPhase('email');
        if (isRecord(reply.body) && reply.body.studentConfigured === false)
          setError('Student sign-in needs server configuration. Please contact PSS Trust staff.');
        else if (operation === 'continue') setError('Your session has expired. Sign in again.');
        return;
      }

      clearChallenge();
      setEmail('');
      if (session.kind === 'staff') {
        setPhase('staff');
        if (operation === 'verify') setError('This is a staff account, not an approved student account.');
        return;
      }

      setPhase('student');
      if (operation === 'verify' || operation === 'continue') {
        // Never pass an entered/resumed student ID or create a browser token.
        // App.tsx reloads face enrollment and verifies the server session again.
        callbacks.current.onSuccess(session.studentId);
      }
    } catch {
      if (request.current !== controller) return;
      if (operation === 'session' || operation === 'continue') {
        setPhase('unavailable');
        setError('Unable to verify your session. Check your connection and retry.');
      } else if (operation === 'logout') {
        clearChallenge();
        setPhase('logout-unconfirmed');
        setError('Sign-out was not confirmed. Please retry.');
      } else if (operation === 'cancel') {
        setCancelUnconfirmed(true);
        setError('Cancellation was not confirmed. Retry or start again; the pending challenge expires automatically.');
      } else if (operation === 'resend') {
        setTerminal(true);
        setOtp('');
        setError('Unable to confirm the resend. Start a new sign-in.');
      } else {
        setOtp('');
        setError(controller.signal.aborted
          ? 'The request timed out. Check your connection before retrying.'
          : 'Unable to reach the sign-in service. Please try again.');
      }
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setBusy(null);
      }
    }
  }, [clearChallenge]);

  useEffect(() => {
    // Purge only the obsolete enrollment/password keys from the old flow.
    // The new login never reads or writes credentials in Web Storage.
    try {
      sessionStorage.removeItem('registeredStudentId');
      sessionStorage.removeItem('_tmp_pwd');
    } catch { /* storage is optional */ }

    void run('session', { action: 'session' });
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearInterval(timer);
      request.current?.abort();
      request.current = null;
    };
  }, [run]);

  const pendingSeconds = challenge ? secondsLeft(challenge.pendingExpiresAt, now) : 0;
  const codeSeconds = challenge && !serverExpired ? secondsLeft(challenge.expiresAt, now) : 0;
  const startCooldown = secondsLeft(startRetryAt, now);
  const resendCooldown = challenge ? secondsLeft(Math.max(challenge.resendAt, resendRetryAt), now) : 0;
  const verifyCooldown = secondsLeft(verifyRetryAt, now);
  const restartRequired = !challenge || terminal || pendingSeconds === 0;

  function handleStart(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current || phase !== 'email' || Date.now() < startRetryAt) return;
    const normalized = normalizeEmail(email);
    if (!normalized) {
      setError('Enter a valid email address.');
      return;
    }
    void run('start', { action: 'start-student-login', email: normalized });
  }

  function handleVerify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current || phase !== 'otp' || !challenge || terminal || serverExpired ||
        Date.now() >= challenge.pendingExpiresAt || Date.now() >= challenge.expiresAt ||
        Date.now() < verifyRetryAt || !/^\d{6}$/.test(otp)) return;
    const code = otp;
    setOtp('');
    void run('verify', { action: 'verify-login-otp', otp: code });
  }

  function handleResend() {
    if (request.current || phase !== 'otp' || !challenge || terminal ||
        Date.now() >= challenge.pendingExpiresAt ||
        Date.now() < Math.max(challenge.resendAt, resendRetryAt)) return;
    void run('resend', { action: 'resend-login-otp' });
  }

  function cancelChallenge() {
    if (request.current) return;
    setOtp('');
    void run('cancel', { action: 'cancel-login' });
  }

  function handleBack() {
    if (request.current) return;
    if (phase === 'otp') cancelChallenge();
    else onBack();
  }

  const disabled = busy !== null;

  return (
    <section className="min-h-screen bg-[#F0F4F8] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src={PSS_LOGO} alt="PSS Trust" referrerPolicy="no-referrer" className="w-10 h-10 rounded-full" />
          <div>
            <h1 className="font-bold text-slate-800">PSS Trust</h1>
            <p className="text-xs text-slate-500">Student Welfare Portal</p>
          </div>
        </div>
        <button type="button" onClick={handleBack} disabled={disabled}
          className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 disabled:opacity-50">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          {phase === 'otp' ? 'Start Again' : 'Back to Home'}
        </button>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white shadow-xl p-6 sm:p-10 space-y-6">
          <div className="text-center">
            <img src={PSS_LOGO} alt="" referrerPolicy="no-referrer" className="w-16 h-16 mx-auto mb-4 rounded-full border-4 border-slate-50 shadow-sm" />
            <h2 className="font-serif text-3xl font-bold text-slate-900">
              {phase === 'otp' ? 'Verify your email' : 'Student sign-in'}
            </h2>
            <p className="mt-2 text-sm text-slate-500">Potukuchi Somasundara Social Welfare & Charitable Trust</p>
          </div>

          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-center text-sm font-medium text-red-700">{error}</p>}
          {notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}

          {phase === 'checking' && (
            <div role="status" aria-live="polite" className="flex justify-center items-center gap-2 py-5 text-sm text-slate-600">
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Checking session...
            </div>
          )}

          {phase === 'email' && (
            <form onSubmit={handleStart} aria-busy={disabled} className="space-y-5">
              <p className="text-sm leading-relaxed text-slate-600">Use the email address that PSS Trust staff approved for your student account.</p>
              <label htmlFor="student-email" className="block text-sm font-semibold text-slate-700">Approved email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 w-5 h-5 text-slate-400 pointer-events-none" aria-hidden="true" />
                <input id="student-email" name="email" type="email" value={email}
                  onChange={e => setEmail(e.target.value)} autoComplete="email"
                  autoCapitalize="none" spellCheck={false} required maxLength={254}
                  placeholder="Enter your email" disabled={disabled} className={INPUT + ' pl-10'} />
              </div>
              <button type="submit" disabled={disabled || startCooldown > 0 || !email.trim()} className={PRIMARY}>
                {busy === 'start' && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
                {busy === 'start' ? 'Starting verification...' : startCooldown > 0 ? `Try again in ${startCooldown}s` : 'Send Verification Code'}
              </button>
            </form>
          )}

          {phase === 'otp' && (
            <form onSubmit={handleVerify} aria-busy={disabled} className="space-y-5">
              <div className="text-center">
                <div className="inline-flex rounded-full bg-emerald-50 p-4 mb-3">
                  <Lock className="w-7 h-7 text-emerald-700" aria-hidden="true" />
                </div>
                <p className="text-sm text-slate-600">Enter the six-digit code from your email. Use the newest code.</p>
              </div>
              {restartRequired ? (
                <p role="status" className="rounded-xl bg-amber-50 text-amber-800 p-3 text-sm">This sign-in attempt has ended. Start again.</p>
              ) : (
                <>
                  <label htmlFor="student-otp" className="sr-only">Six-digit verification code</label>
                  <input id="student-otp" name="otp" type="text" inputMode="numeric" autoComplete="one-time-code"
                    pattern="[0-9]{6}" maxLength={6} placeholder="000000" required
                    disabled={disabled || codeSeconds === 0 || verifyCooldown > 0}
                    value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className={INPUT + ' text-center text-3xl tracking-[0.3em] font-black'} />
                  <div className="flex justify-between gap-2 text-xs text-slate-500 tabular-nums">
                    <span>Code: {codeSeconds > 0 ? formatTime(codeSeconds) : 'Expired'}</span>
                    <span>Sign-in: {formatTime(pendingSeconds)}</span>
                  </div>
                  <button type="submit" className={PRIMARY}
                    disabled={disabled || codeSeconds === 0 || verifyCooldown > 0 || otp.length !== 6}>
                    {busy === 'verify' && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
                    {busy === 'verify' ? 'Verifying...' : verifyCooldown > 0 ? `Try in ${verifyCooldown}s` : 'Verify & Continue'}
                  </button>
                  <button type="button" onClick={handleResend} disabled={disabled || resendCooldown > 0} className={SECONDARY}>
                    {busy === 'resend' ? 'Requesting code...' :
                      resendCooldown > 0 ? `Resend Code in ${resendCooldown}s` : 'Resend Code'}
                  </button>
                </>
              )}
              <button type="button" onClick={cancelChallenge} disabled={disabled} className={SECONDARY}>
                {busy === 'cancel' ? 'Cancelling...' : 'Use a different email'}
              </button>
              {cancelUnconfirmed && (
                <button type="button" disabled={disabled}
                  onClick={() => { clearChallenge(); setError(''); setNotice(''); setPhase('email'); }}
                  className="w-full text-sm text-slate-600 underline">
                  Return without confirmed cancellation
                </button>
              )}
            </form>
          )}

          {phase === 'student' && (
            <div className="text-center space-y-4">
              <ShieldCheck className="w-12 h-12 text-emerald-700 mx-auto" aria-hidden="true" />
              <p className="text-sm text-slate-600">Your approved student account is signed in.</p>
              <button type="button" className={PRIMARY} disabled={disabled}
                onClick={() => void run('continue', { action: 'session' })}>
                {busy === 'continue' ? 'Checking session...' : 'Continue to Face Enrollment'}
              </button>
              <button type="button" className={SECONDARY} disabled={disabled}
                onClick={() => void run('logout', { action: 'logout' })}>
                {busy === 'logout' ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          )}

          {phase === 'staff' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">You are signed in to a staff account. Return to the staff portal or sign out before signing in as a student.</p>
              <Link to="/admin-login" className={PRIMARY}>Staff Portal</Link>
              <button type="button" className={SECONDARY} disabled={disabled}
                onClick={() => void run('logout', { action: 'logout' })}>
                {busy === 'logout' ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          )}

          {phase === 'unavailable' && (<>
            <button type="button" onClick={() => void run('session', { action: 'session' })}
              disabled={disabled} className={PRIMARY}>
              {busy === 'session' ? 'Checking...' : 'Retry Session Check'}
            </button>
            <button type="button" disabled={disabled} className="w-full text-sm text-slate-700" onClick={() => void run('logout',{action:'logout'})}>Sign out on this device</button>
          </>)}

          {phase === 'logout-unconfirmed' && (
            <button type="button" onClick={() => void run('logout', { action: 'logout' })}
              disabled={disabled} className={PRIMARY}>
              {busy === 'logout' ? 'Signing out...' : 'Retry Sign-out'}
            </button>
          )}

          <div className="border-t border-slate-100 pt-5">
            <h3 className="font-semibold text-slate-800">New student or no approved email?</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">Contact PSS Trust staff to verify your student record and request assistance. Face enrollment or a shared registration code cannot create an account.</p>
            <Link to="/contact-us" className="mt-3 inline-block text-sm font-bold text-emerald-700 hover:underline">
              Contact PSS Trust
            </Link>
          </div>
          <p className="text-xs leading-relaxed text-slate-500 text-center">
            Never share your verification code. See our{' '}
            <Link to="/privacy-policy" className="font-semibold hover:underline">Privacy Policy</Link>.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
