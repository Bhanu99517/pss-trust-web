import PasswordField from './PasswordField';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
export default function PortalPassword({ email }: { email: string }) {
  const [current, setCurrent] = useState(''),
    [next, setNext] = useState(''),
    [confirm, setConfirm] = useState(''),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [done, setDone] = useState(false);
  async function change(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (next !== confirm) {
      setMessage('The new passwords do not match.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const r = await fetch('/api/otp', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'change-password', password: current, newPassword: next }),
      });
      const body = await r.json();
      if (!r.ok || body.success !== true) throw new Error(body.error || 'Unable to change password.');
      setDone(true);
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Unable to change password.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="min-h-screen bg-slate-50 px-4 py-16">
      <div className="max-w-md mx-auto bg-white border rounded-3xl p-8 space-y-5">
        <h1 className="text-2xl font-bold">Change password</h1>
        <p className="text-sm text-slate-600">{email}</p>
        {done ? (
          <>
            <p role="status">Password changed. Please sign in again.</p>
            <Link to="/admin-login" className="block text-teal-700 font-bold">
              Sign in
            </Link>
          </>
        ) : (
          <form onSubmit={change} className="space-y-4">
            {(
              [
                ['Current password', current, setCurrent],
                ['New password', next, setNext],
                ['Confirm new password', confirm, setConfirm],
              ] as const
            ).map(([label, value, set], i) => (
              <PasswordField
                key={label}
                id={'change-password-' + i}
                label={label}
                value={value}
                onChange={set}
                disabled={busy}
                current={i === 0}
              />
            ))}
            {message && (
              <p role="alert" className="text-red-700 text-sm">
                {message}
              </p>
            )}
            <button
              disabled={busy}
              className="w-full rounded-xl bg-slate-900 text-white py-3 font-bold disabled:opacity-50"
            >
              {busy ? 'Updating…' : 'Change password'}
            </button>
          </form>
        )}
        <Link to="/admin-login" className="text-sm text-teal-700">
          Return to sign-in
        </Link>
      </div>
    </section>
  );
}
