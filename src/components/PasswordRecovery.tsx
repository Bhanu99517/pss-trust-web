import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import PasswordField from './PasswordField';

type Props = {
  email: string;
  onEmail: (value: string) => void;
  onExit: (updated: boolean) => void;
};

const field =
  'w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-teal-700 focus:ring-2 focus:ring-teal-100 outline-none';

export default function PasswordRecovery({ email, onEmail, onExit }: Props) {
  const [expires, setExpires] = useState(0);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  const address = email.trim().toLowerCase();
  const verifying = expires > 0;

  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    []
  );
  useEffect(() => {
    if (expires) codeInput.current?.focus();
  }, [expires]);

  function restart(message = '') {
    setExpires(0);
    setCode('');
    setPassword('');
    setConfirm('');
    setError(message);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (active.current) return;
    if (verifying) {
      if (password !== confirm) return setError('The passwords do not match.');
      if (new TextEncoder().encode(password).length > 72)
        return setError('Use a shorter password (up to 72 bytes).');
    }
    const controller = new AbortController();
    active.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 45000);
    setBusy(true);
    setError('');
    try {
      const body = verifying
        ? { action: 'reset-password', email: address, code, expiresAt: expires, newPassword: password }
        : { action: 'request-password-reset', email: address };
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'error',
        signal: controller.signal,
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => null);
      if (active.current !== controller) return;
      if (!response.ok || result?.success !== true) {
        if (response.status === 429)
          return setError('Too many attempts. Please wait 15 minutes and try again.');
        if (result?.code === 'invalid-reset') {
          setCode('');
          return setError('Invalid or expired code. Try again or request a new one.');
        }
        if (result?.code === 'reset-update')
          return restart(
            'The password could not be changed. Request a new code and choose a different password.'
          );
        if (response.status === 400)
          return setError(
            verifying ? 'Check the code and your new password.' : 'Enter a valid email address.'
          );
        return setError('Password reset is temporarily unavailable. Please retry or contact PSS Trust.');
      }
      if (verifying) {
        restart();
        onExit(true);
      } else if (Number.isSafeInteger(result.expiresAt) && result.expiresAt > 0) {
        onEmail(address);
        setExpires(result.expiresAt);
      } else {
        setError('Could not start password reset. Please try again.');
      }
    } catch {
      if (active.current === controller)
        setError(
          verifying
            ? 'Could not confirm the update. Try signing in before requesting another code.'
            : 'Unable to reach the server. Check your connection and try again.'
        );
    } finally {
      window.clearTimeout(timer);
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" aria-busy={busy}>
      <div className="space-y-2">
        <label htmlFor="reset-email" className="text-sm font-bold text-slate-700">
          Staff email
        </label>
        <input
          id="reset-email"
          name="email"
          type="email"
          required
          autoComplete="username"
          autoFocus
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          className={field}
          value={email}
          readOnly={verifying}
          disabled={busy}
          placeholder="Enter your staff email"
          onChange={(e) => onEmail(e.target.value)}
        />
      </div>
      {verifying && (
        <>
          <p role="status" className="rounded-xl bg-teal-50 p-3 text-sm text-teal-900">
            If your email is registered, check your inbox and spam folder. Enter the reset code here
            within 5 minutes.
          </p>
          <div className="space-y-2">
            <label htmlFor="reset-code" className="text-sm font-bold text-slate-700">
              Email reset code
            </label>
            <input
              id="reset-code"
              ref={codeInput}
              required
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6,10}"
              autoComplete="one-time-code"
              value={code}
              disabled={busy}
              maxLength={10}
              className={field + ' font-mono tracking-widest'}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </div>
          <PasswordField
            id="reset-new"
            label="New password"
            value={password}
            onChange={setPassword}
            disabled={busy}
          />
          <PasswordField
            id="reset-confirm"
            label="Confirm new password"
            value={confirm}
            onChange={setConfirm}
            disabled={busy}
          />
        </>
      )}
      {error && (
        <p role="alert" className="text-red-700 text-sm font-medium">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="w-full py-4 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 shadow-lg flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {busy && <Loader2 className="w-4 h-4 animate-spin" />}
        {verifying ? (busy ? 'Updating…' : 'Reset password') : busy ? 'Requesting…' : 'Send reset code'}
      </button>
      {verifying && (
        <button
          type="button"
          disabled={busy}
          onClick={() => restart()}
          className="w-full text-sm text-teal-700 font-semibold"
        >
          Change email or request a new code
        </button>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => onExit(false)}
        className="w-full flex items-center justify-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={16} /> Back to sign in
      </button>
    </form>
  );
}
