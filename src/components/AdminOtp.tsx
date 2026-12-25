/**
 * PSS Trust — staff OTP verification.
 * STAGED CUTOVER ONLY: matches the new AdminLogin.tsx and api/auth.ts.
 * Deploy with the updated App.tsx, secure dashboard APIs, and database
 * migrations after staging validation. No browser Supabase sign-in.
 */
import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

const PSS_LOGO = 'https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/a84f56a0-4104-45b1-8c19-e9d129a3f77f.jpg';
const OTP_LIFETIME_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const REQUEST_TIMEOUT_MS = 45 * 1000;

type StaffRole = 'chairman' | 'super_incharge' | 'branch_incharge';
const DASHBOARD: Record<StaffRole, string> = {
  chairman: '/chairman-dashboard',
  super_incharge: '/super-incharge-dashboard',
  branch_incharge: '/incharge-dashboard',
};

type Challenge = {
  expiresAt: number;
  pendingExpiresAt: number;
  resendAfterSeconds: number;
  resendAvailableAt: number;
};

type AuthAction =
  | { action: 'verify-login-otp'; otp: string }
  | { action: 'resend-login-otp' }
  | { action: 'cancel-login' };

type Operation = 'verify' | 'resend' | 'cancel';
type AuthReply = { status: number; ok: boolean; body: unknown; retryAt: number };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readChallenge(value: unknown, fromServer = false): Challenge | null {
  if (!isRecord(value)) return null;
  if (fromServer && (value.success !== true || value.otpRequired !== true)) return null;

  const { expiresAt, pendingExpiresAt, resendAfterSeconds } = value;
  if (typeof expiresAt !== 'number' || !Number.isSafeInteger(expiresAt) ||
      expiresAt <= 0 ||
      typeof pendingExpiresAt !== 'number' || !Number.isSafeInteger(pendingExpiresAt) ||
      pendingExpiresAt < expiresAt ||
      typeof resendAfterSeconds !== 'number' || !Number.isInteger(resendAfterSeconds) ||
      resendAfterSeconds < 0 || resendAfterSeconds > 60) {
    return null;
  }

  // Timings are display hints only; the database determines actual validity.
  // A fresh login starts a five-minute code window. Preserve absolute
  // timing across refreshes when the latest resend receipt is available.
  const now = Date.now();
  const saved = value.resendAvailableAt;
  const resendAvailableAt = fromServer
    ? now + resendAfterSeconds * 1000
    : typeof saved === 'number' && Number.isSafeInteger(saved) && saved >= 0
      ? Math.min(saved, now + RESEND_COOLDOWN_MS)
      : Math.min(now + RESEND_COOLDOWN_MS,
          Math.max(0, expiresAt - OTP_LIFETIME_MS + resendAfterSeconds * 1000));

  return { expiresAt, pendingExpiresAt, resendAfterSeconds, resendAvailableAt };
}

function staffRole(value: unknown): value is StaffRole {
  return value === 'chairman' || value === 'super_incharge' || value === 'branch_incharge';
}

function destinationFromVerifiedReply(value: unknown): string | null {
  if (!isRecord(value) || value.success !== true || value.authenticated !== true ||
      !isRecord(value.user) ||
      typeof value.expiresAt !== 'number' || !Number.isSafeInteger(value.expiresAt) ||
      value.expiresAt <= 0) return null;

  const user = value.user;
  if (!staffRole(user.role) ||
      typeof user.id !== 'string' || !user.id ||
      typeof user.principalId !== 'string' || user.id !== user.principalId ||
      typeof user.email !== 'string' || !user.email ||
      user.studentId !== null) return null;

  // This is navigation, NOT authorization. App.tsx must recheck the
  // HttpOnly session, and every protected API must authorize independently.
  return DASHBOARD[user.role];
}

function readErrorCode(body: unknown): string {
  return isRecord(body) && typeof body.code === 'string' ? body.code : '';
}

function secondsLeft(until: number, now: number): number {
  return Math.max(0, Math.ceil((until - now) / 1000));
}

function displayTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

async function requestAuth(action: AuthAction, signal: AbortSignal): Promise<AuthReply> {
  const response = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    body: JSON.stringify(action),
    signal,
  });

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    if (signal.aborted) throw new Error('Request interrupted');
  }

  // The current API returns Retry-After: 60 for rate limits. Accept a
  // reasonable numeric duration, but never treat it as a security control.
  const header = response.headers.get('Retry-After');
  const delay = header !== null && /^\d+$/.test(header) ? Number(header) : 60;
  const retryAt = Date.now() + Math.min(600, Math.max(1, delay)) * 1000;
  return { status: response.status, ok: response.ok, body, retryAt };
}

export default function AdminOtp() {
  const navigate = useNavigate();
  const location = useLocation();

  // No email, password, role or session token is taken from router state.
  const [challenge, setChallenge] = useState<Challenge | null>(
    () => readChallenge(location.state),
  );
  const [otp, setOtp] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState<Operation | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [restartRequired, setRestartRequired] = useState(false);
  const [serverCodeExpired, setServerCodeExpired] = useState(false);
  const [verifyRetryAt, setVerifyRetryAt] = useState(0);
  const [resendRetryAt, setResendRetryAt] = useState(0);
  const [cancelUnconfirmed, setCancelUnconfirmed] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    // Remove the obsolete plaintext password key during migration.
    // Never read it or use it for re-authentication.
    try {
      sessionStorage.removeItem('_tmp_pwd');
    } catch {
      // The cookie-based flow does not depend on Web Storage.
    }
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearInterval(interval);
      activeRequest.current?.abort();
      activeRequest.current = null;
    };
  }, []);

  const pendingSeconds = challenge ? secondsLeft(challenge.pendingExpiresAt, now) : 0;
  const otpSeconds = challenge && !serverCodeExpired
    ? secondsLeft(challenge.expiresAt, now) : 0;
  const verifyCooldown = secondsLeft(verifyRetryAt, now);
  const resendCooldown = challenge
    ? secondsLeft(Math.max(challenge.resendAvailableAt, resendRetryAt), now) : 0;
  const mustRestart = !challenge || restartRequired || pendingSeconds === 0;
  const canVerify = !mustRestart && otpSeconds > 0 && verifyCooldown === 0;
  const canResend = !mustRestart && resendCooldown === 0;

  function handleFailure(reply: AuthReply, operation: 'verify' | 'resend') {
    const code = readErrorCode(reply.body);

    if (code === 'pending_expired' || code === 'invalid_state' ||
        code === 'unauthenticated' || code === 'forbidden' ||
        code === 'attempts_exceeded' || reply.status === 403 || reply.status === 409) {
      setRestartRequired(true);
      setOtp('');
      setError(code === 'attempts_exceeded'
        ? 'Too many verification attempts. Start a new sign-in when permitted.'
        : 'This sign-in attempt can no longer continue. Please start again.');
      return;
    }

    if (code === 'otp_expired') {
      setServerCodeExpired(true);
      setOtp('');
      setError('The verification code has expired. Request a new code if available.');
      return;
    }

    if (reply.status === 429) {
      if (operation === 'resend') setResendRetryAt(reply.retryAt);
      else setVerifyRetryAt(reply.retryAt);
      setNow(Date.now());
      setError('Too many requests. Wait before trying again. The server may enforce a longer limit.');
      return;
    }

    if (reply.status === 401) {
      setOtp('');
      if (operation === 'resend') {
        setRestartRequired(true);
        setError('The sign-in attempt is no longer available. Please start again.');
      } else {
        setError('Invalid or expired verification code. Check your latest code.');
      }
      return;
    }

    if (operation === 'resend' && reply.status >= 500) {
      // The backend may have rotated the code and then failed delivery.
      setRestartRequired(true);
      setOtp('');
      setError('Unable to confirm a new code. Start a new sign-in.');
      return;
    }

    setError('Verification is temporarily unavailable. Please try again later.');
  }

  async function runOperation(operation: Operation, action: AuthAction) {
    if (activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(operation);
    setError('');
    setNotice('');
    setCancelUnconfirmed(false);
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let leaving = false;

    try {
      const reply = await requestAuth(action, controller.signal);
      if (activeRequest.current !== controller) return;

      if (operation === 'cancel') {
        if (!reply.ok || !isRecord(reply.body) || reply.body.success !== true) {
          setCancelUnconfirmed(true);
          setError('Could not confirm cancellation. Retry, or return to login. Unfinished challenges expire on the server.');
          return;
        }
        setOtp('');
        navigate('/admin-login', { replace: true });
        leaving = true;
        return;
      }

      if (!reply.ok) {
        handleFailure(reply, operation);
        return;
      }

      if (operation === 'resend') {
        const receipt = readChallenge(reply.body, true);
        if (!receipt) {
          setRestartRequired(true);
          setOtp('');
          setError('Unable to confirm the new code. Please start a new sign-in.');
          return;
        }

        setChallenge(receipt);
        setServerCodeExpired(false);
        setOtp('');
        setResendRetryAt(0);
        setNow(Date.now());
        setNotice('If a new code was delivered, use the most recent email. Older codes no longer work.');
        // Preserve only non-secret display timing across a page refresh.
        navigate('/admin-otp', { replace: true, state: receipt });
        return;
      }

      const destination = destinationFromVerifiedReply(reply.body);
      if (!destination) {
        setRestartRequired(true);
        setOtp('');
        setError('Unable to confirm an authorized staff session. Please start again.');
        return;
      }

      setOtp('');
      // Reload the application after successful server verification so
      // the new App.tsx independently resolves the cookie-backed session.
      // Do not fabricate browser auth state or redirect by an email address.
      window.location.replace(destination);
      leaving = true;
    } catch {
      if (activeRequest.current !== controller) return;
      const timedOut = controller.signal.aborted;
      if (operation === 'cancel') {
        setCancelUnconfirmed(true);
        setError('Could not confirm cancellation. Retry, or return to login. Unfinished challenges expire on the server.');
      } else if (operation === 'resend') {
        setRestartRequired(true);
        setOtp('');
        setError('The resend outcome is uncertain. Please start a new sign-in.');
      } else {
        // The server can finish after a request is interrupted. Do not
        // automatically repeat an OTP attempt or claim it was rejected.
        setOtp('');
        setError(timedOut
          ? 'The request timed out. Check your connection before trying again.'
          : 'Unable to reach the verification service. Please try again.');
      }
    } finally {
      window.clearTimeout(timeout);
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        if (!leaving) setBusy(null);
      }
    }
  }

  function handleVerifyOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeRequest.current || !challenge || restartRequired || serverCodeExpired ||
        Date.now() >= challenge.pendingExpiresAt || Date.now() >= challenge.expiresAt ||
        Date.now() < verifyRetryAt || !/^\d{6}$/.test(otp)) return;
    const enteredCode = otp;
    setOtp('');
    void runOperation('verify', { action: 'verify-login-otp', otp: enteredCode });
  }

  function handleResendOtp() {
    if (activeRequest.current || !challenge || restartRequired ||
        Date.now() >= challenge.pendingExpiresAt ||
        Date.now() < Math.max(challenge.resendAvailableAt, resendRetryAt)) return;
    void runOperation('resend', { action: 'resend-login-otp' });
  }

  function handleCancel() {
    if (activeRequest.current) return;
    setOtp('');
    void runOperation('cancel', { action: 'cancel-login' });
  }

  return (
    <div className="min-h-screen bg-[#F0F4F8] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 lg:px-8 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <img src={PSS_LOGO} alt="PSS Logo" className="w-10 h-10 rounded-full" referrerPolicy="no-referrer" />
          <div>
            <h1 className="text-lg font-bold text-slate-800 leading-tight">PSS</h1>
            <p className="text-xs font-medium text-slate-500">Social Welfare</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCancel}
          disabled={busy !== null}
          className="flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium transition-colors disabled:opacity-50"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Login</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-8 lg:p-10"
        >
          <div className="text-center mb-10">
            <img src={PSS_LOGO} alt="PSS Logo" className="w-20 h-20 mx-auto mb-6 rounded-full border-4 border-slate-50 shadow-sm" referrerPolicy="no-referrer" />
            <h2 className="text-3xl font-serif font-bold text-slate-900 mb-2">Verify Identity</h2>
            <p className="text-slate-500">OTP Verification</p>
          </div>

          <form onSubmit={handleVerifyOtp} className="space-y-8" aria-busy={busy !== null}>
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-50 rounded-full mb-2">
                <Lock className="w-8 h-8 text-emerald-600" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Enter Verification Code</h3>
              <p className="text-sm text-slate-500">
                Enter the six-digit code from your email if your account is eligible.
              </p>
            </div>

            {mustRestart ? (
              <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 text-center">
                This sign-in attempt is unavailable or has expired. Please return to login.
              </p>
            ) : (
              <div className="space-y-4">
                <label htmlFor="admin-otp-code" className="sr-only">Six-digit verification code</label>
                <input
                  id="admin-otp-code"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  placeholder="000000"
                  required
                  autoFocus
                  maxLength={6}
                  disabled={busy !== null || !canVerify}
                  className="w-full px-4 py-5 rounded-2xl border-2 border-slate-100 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50/50 outline-none transition-all text-center text-4xl tracking-[0.35em] font-black text-slate-900 placeholder:text-slate-200 disabled:bg-slate-50 disabled:opacity-60"
                  value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                />
                <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500 tabular-nums">
                  <span>Code: {otpSeconds > 0 ? displayTime(otpSeconds) : 'Expired'}</span>
                  <span>Sign-in: {displayTime(pendingSeconds)}</span>
                </div>
                {otpSeconds === 0 && (
                  <p role="status" className="text-center text-sm text-amber-700">
                    Your code has expired. Request a new code if available.
                  </p>
                )}
              </div>
            )}

            {error && (
              <p role="alert" className="text-red-600 text-sm font-semibold text-center bg-red-50 p-3 rounded-lg">{error}</p>
            )}
            {notice && (
              <p role="status" className="text-emerald-700 text-sm text-center bg-emerald-50 p-3 rounded-lg">{notice}</p>
            )}

            {!mustRestart && (
              <div className="space-y-4">
                <button
                  type="submit"
                  disabled={busy !== null || !canVerify || otp.length !== 6}
                  className="w-full py-4 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 flex items-center justify-center gap-2 disabled:opacity-60 disabled:shadow-none"
                >
                  {busy === 'verify' ? (
                    <><Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Verifying...</>
                  ) : verifyCooldown > 0 ? (
                    `Try in ${verifyCooldown}s`
                  ) : 'Verify & Log In'}
                </button>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={busy !== null || !canResend}
                  className="w-full text-emerald-600 hover:text-emerald-700 text-sm font-bold transition-colors disabled:opacity-50"
                >
                  {busy === 'resend' ? 'Requesting code...' :
                    resendCooldown > 0 ? `Resend Code in ${resendCooldown}s` : 'Resend Code'}
                </button>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleCancel}
                disabled={busy !== null}
                className="text-slate-500 hover:text-slate-700 text-sm font-medium transition-colors disabled:opacity-50"
              >
                {busy === 'cancel' ? 'Cancelling...' : mustRestart ? 'Return to Login' : 'Use different account'}
              </button>
              {cancelUnconfirmed && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => navigate('/admin-login', { replace: true })}
                  className="text-slate-600 underline text-sm font-medium disabled:opacity-50"
                >
                  Return without confirmed cancellation
                </button>
              )}
            </div>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
