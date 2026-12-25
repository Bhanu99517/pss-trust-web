import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import PasswordField from './PasswordField';
import PasswordRecovery from './PasswordRecovery';
import { useNavigate } from 'react-router-dom';

const PSS_LOGO =
  'https://wojpyqvcargyffkyxfln.supabase.co/storage/v1/object/public/shared-files/42cb9343-6c24-4522-8ac5-0c27336aff3c/a84f56a0-4104-45b1-8c19-e9d129a3f77f.jpg';

interface AdminLoginProps {
  onBack: () => void;
}

interface LoginChallenge {
  success: true;
  otpRequired: true;
  expiresAt: number;
  pendingExpiresAt: number;
  resendAfterSeconds: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isChallenge(value: unknown): value is LoginChallenge {
  if (!isRecord(value)) return false;
  return (
    value.success === true &&
    value.otpRequired === true &&
    typeof value.expiresAt === 'number' &&
    Number.isSafeInteger(value.expiresAt) &&
    typeof value.pendingExpiresAt === 'number' &&
    Number.isSafeInteger(value.pendingExpiresAt) &&
    value.expiresAt > 0 &&
    value.pendingExpiresAt >= value.expiresAt &&
    typeof value.resendAfterSeconds === 'number' &&
    Number.isInteger(value.resendAfterSeconds) &&
    value.resendAfterSeconds >= 0 &&
    value.resendAfterSeconds <= 60
  );
}

function loginError(status: number): string {
  switch (status) {
    case 400:
    case 413:
      return 'Enter a valid email address and password.';
    case 401:
    case 403:
      return 'Unable to sign in with these credentials.';
    case 429:
      return 'Too many requests. Please wait before trying again.';
    default:
      return 'Sign-in is temporarily unavailable. Please try again later or contact PSS Trust.';
  }
}

export default function AdminLogin({ onBack }: AdminLoginProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [recovering, setRecovering] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const inFlight = useRef(false);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    // Remove the single obsolete key used by the previous OTP page.
    // Do not clear unrelated browser state or retain another copy of it.
    try {
      sessionStorage.removeItem('_tmp_pwd');
    } catch {
      // Web Storage may be unavailable; new sign-in never depends on it.
    }
    return () => {
      activeRequest.current?.abort();
      activeRequest.current = null;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (inFlight.current) return;

    const normalizedEmail = email.trim().toLowerCase();
    if (
      !normalizedEmail ||
      normalizedEmail.length > 254 ||
      !password ||
      new TextEncoder().encode(password).byteLength > 4096
    ) {
      setError('Enter a valid email address and password.');
      return;
    }

    setUpdated(false);
    inFlight.current = true;
    setError('');
    setIsLoading(true);
    const controller = new AbortController();
    activeRequest.current = controller;
    // Timeout is for the UI only; the server can still complete a request.
    const timeout = window.setTimeout(() => controller.abort(), 45000);
    let navigating = false;

    try {
      // The server verifies the password, starts an OTP challenge, and
      // sets its opaque pending-login cookie. The client never reads it.
      const body = JSON.stringify({
        action: 'start-login',
        email: normalizedEmail,
        password,
      });
      setPassword('');

      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'error',
        signal: controller.signal,
        body,
      });

      if (activeRequest.current !== controller) return;
      if (!response.ok) {
        const result: unknown = await response.json().catch(() => null);
        if (activeRequest.current !== controller) return;
        const code = isRecord(result) ? result.code : null;
        if (code === 'mail-delivery')
          setError('Email delivery failed. Please try again later or contact PSS Trust staff.');
        else if (
          code === 'configuration-error' ||
          code === 'mail-configuration' ||
          code === 'database-setup'
        )
          setError('Sign-in setup is incomplete. Contact PSS Trust staff.');
        else setError(loginError(response.status));
        return;
      }

      const data: unknown = await response.json();
      if (activeRequest.current !== controller) return;
      if (!isChallenge(data)) {
        setError('Unable to start verification. Please try again.');
        return;
      }

      // This navigation state is informational only, never authorization.
      // The updated AdminOtp.tsx must use the cookie-backed /api/auth
      // challenge, NOT a stored password or a second OTP-send request.
      navigate('/admin-otp', {
        replace: true,
        state: {
          expiresAt: data.expiresAt,
          pendingExpiresAt: data.pendingExpiresAt,
          resendAfterSeconds: data.resendAfterSeconds,
        },
      });
      navigating = true;
    } catch {
      if (activeRequest.current === controller) {
        setError(
          controller.signal.aborted
            ? 'The request timed out. Please try again in a moment.'
            : 'Unable to reach the sign-in service. Please try again.'
        );
      }
    } finally {
      window.clearTimeout(timeout);
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        if (!navigating) {
          inFlight.current = false;
          setIsLoading(false);
        }
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F4F8] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 lg:px-8 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <img
            src={PSS_LOGO}
            alt="PSS Logo"
            className="w-10 h-10 rounded-full"
            referrerPolicy="no-referrer"
          />
          <div>
            <h1 className="text-lg font-bold text-slate-800 leading-tight">PSS</h1>
            <p className="text-xs font-medium text-slate-500">Social Welfare</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBack}
          disabled={isLoading}
          className="flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 p-8 lg:p-10"
        >
          <div className="text-center mb-7">
            <img
              src={PSS_LOGO}
              alt="PSS Logo"
              className="w-20 h-20 mx-auto mb-6 rounded-full border-4 border-slate-50 shadow-sm"
              referrerPolicy="no-referrer"
            />
            <h2 className="text-3xl font-serif font-bold text-slate-900 mb-2">
              {recovering ? 'Reset password' : 'Admin Login'}
            </h2>
            <p className="text-slate-500">Chairman & Incharge Portal</p>
          </div>

          {recovering ? (
            <PasswordRecovery
              email={email}
              onEmail={setEmail}
              onExit={(success) => {
                setRecovering(false);
                setUpdated(success);
              }}
            />
          ) : (
            <form onSubmit={handleLogin} className="space-y-6" aria-busy={isLoading}>
              <div className="space-y-2">
                <label htmlFor="admin-email" className="text-sm font-bold text-slate-700">
                  Email
                </label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={254}
                  disabled={isLoading}
                  placeholder="Enter your email"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-slate-900 focus:ring-2 focus:ring-slate-200 outline-none transition-all"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <PasswordField
                id="admin-password"
                label="Password"
                current
                value={password}
                onChange={setPassword}
                disabled={isLoading}
                action={
                  <button
                    type="button"
                    disabled={isLoading}
                    className="text-sm font-semibold text-teal-700 hover:underline focus-visible:underline"
                    onClick={() => {
                      setPassword('');
                      setError('');
                      setUpdated(false);
                      setRecovering(true);
                    }}
                  >
                    Forgot password?
                  </button>
                }
              />
              {updated && (
                <p role="status" className="rounded-xl bg-teal-50 p-3 text-sm text-teal-900">
                  Password updated. Sign in with your new password.
                </p>
              )}

              {error && (
                <p role="alert" className="text-red-600 text-sm font-medium text-center">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Starting verification...
                  </>
                ) : (
                  'Continue'
                )}
              </button>
            </form>
          )}
        </motion.div>
      </main>
    </div>
  );
}
