import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, MapPin, ScanFace, IdCard, X } from 'lucide-react';
import FaceCapture, { type CapturedFace } from './FaceCapture';
import type { LivenessChallenge } from '../lib/faceLiveness';

type Preview = {
  ticket: string;
  displayName: string;
  block: string | null;
  branchName?: string;
  todayDate?: string;
  legacy?: boolean;
  reviewed?: boolean;
  guardian?: boolean;
};
type Scan = { ticket: string; plan: LivenessChallenge[] };
type Receipt = { fullName: string; date: string; outcome: 'recorded' | 'already-present' };

const help: Record<string,string> = {
  no_geofence: 'Branch coordinates or radius need attention. Ask the chairman to check Branches → Edit Branch Geofence.',
  not_registered: 'This student needs a valid face registration before attendance can be marked.',
  review_required: 'Review the original face registration and documented permission before enabling check-in.',
  consent_required: 'This registration is inactive. Please contact the Trust about permission or re-enrollment.',
  existing_record: 'This student already has a record for today. It will not be overwritten.',
};
const baseButton = 'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed';
const button = baseButton + ' bg-slate-900 hover:bg-slate-800';
const check = 'mt-1 h-5 w-5 shrink-0 accent-emerald-700';
const label = 'flex items-start gap-3 text-sm leading-6 text-slate-700';

async function request<T>(body: Record<string, unknown>, signal: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.throwIfAborted();
  signal.addEventListener('abort', abort, { once: true });
  const timeout = window.setTimeout(abort, 20_000);
  try {
    const response = await fetch('/api/attendance', {
      method: 'POST', mode: 'same-origin', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
      signal: controller.signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    signal.throwIfAborted();
    if (!response.ok || data?.success !== true) {
      throw new Error(typeof data?.error === 'string' ? data.error : 'The attendance service is unavailable. Please retry.');
    }
    return data as T;
  } catch (error) {
    if (controller.signal.aborted || error instanceof TypeError) {
      throw new Error(body.action === 'face-complete'
        ? 'Could not confirm the result. Check today’s attendance before retrying.'
        : 'Check your connection and search again.');
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
  }
}

function locate(signal: AbortSignal) {
  return new Promise<{latitude: number; longitude: number; accuracy: number; timestamp: number}>((resolve, reject) => {
    signal.throwIfAborted();
    if (!navigator.geolocation) return reject(new Error('Precise location is unavailable. Use a browser with location enabled.'));
    const cancel = () => reject(new Error('Location check stopped.'));
    signal.addEventListener('abort', cancel, { once: true });
    navigator.geolocation.getCurrentPosition(({ coords, timestamp }) => {
      signal.removeEventListener('abort', cancel);
      resolve({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy, timestamp: Math.round(timestamp) });
    }, error => {
      signal.removeEventListener('abort', cancel);
      reject(new Error(error.code === 1
        ? 'Allow precise location for this website in browser settings, then retry.'
        : 'Could not get a location fix. Turn on GPS and try closer to a window.'));
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 });
  });
}

export default function FaceAttendance({ mode }: { mode: 'check-in' | 'review' }) {
  const reviewMode = mode === 'review';
  const [id, setId] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [scan, setScan] = useState<Scan | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [locating, setLocating] = useState(false);
  const screen = useRef<HTMLDialogElement>(null);
  const [verified, setVerified] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [until, setUntil] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const trustId = id.trim();
  const busy = !!pending || !!scan;
  const reviewing = pending === 'Updating permission…';
  const base = { trustId, self: !reviewMode };

  function clear() {
    setPreview(null); setScan(null); setReceipt(null); setError('');
    setVerified(false); setGuardian(false); setUntil(''); setLocating(false);
  }
  const secondScreen = locating || !!scan || !!receipt;
  useEffect(() => {
    if (!secondScreen) return;
    const dialog = screen.current;
    dialog?.showModal();
    const scroll = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { dialog?.close(); document.body.style.overflow = scroll; };
  }, [secondScreen]);

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!receipt) return;
    const timer = window.setTimeout(() => {
      clear(); setId('');
      window.requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [receipt]);

  function cancel() {
    active.current?.abort(); active.current = null;
    setPending(''); clear();
  }

  // IDs vary by branch. Only an exact database match can enable the button.
  // Keep the input editable and discard the previous lookup on every edit.
  useEffect(() => {
    if (!trustId) return;
    const timer = window.setTimeout(() => void run('Looking up student…', lookup), 600);
    return () => window.clearTimeout(timer);
  }, [id, reviewMode]);

  async function run(message: string, task: (signal: AbortSignal) => Promise<void>) {
    if (active.current || busy) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(message); setError('');
    try {
      await task(controller.signal);
    } catch (cause) {
      if (!controller.signal.aborted) {
        clear();
        setError(cause instanceof Error ? cause.message : 'Unable to check attendance.');
      }
    } finally {
      if (active.current === controller) {
        setPending('');
        active.current = null;
      }
    }
  }
  async function lookup(signal: AbortSignal) {
    const result = await request<Preview>({ ...base, action: 'face-preview' }, signal);
    signal.throwIfAborted();
    clear(); setPreview(result);
  }
  function review(approve: boolean) {
    if (!reviewMode || !preview?.legacy) return;
    if (!approve && !window.confirm('Disable face attendance for this student? Attendance history will be kept.')) return;
    void run('Updating permission…', async signal => {
      await request({ ...base, ticket: preview.ticket, ...(approve
        ? { action: 'face-approve', verified, guardian, until }
        : { action: 'face-withdraw' }) }, signal);
      await lookup(signal);
    });
  }
  function mark() {
    if (reviewMode || !preview || preview.block || busy || active.current) return;
    setLocating(true);
    void run('Checking your branch location…', async signal => {
      const location = await locate(signal);
      const result = await request<Scan>({ ...base, action: 'face-start', ticket: preview.ticket, location, consent: true }, signal);
      signal.throwIfAborted();
      setScan(result); setLocating(false);
    });
  }
  async function finish({ samples }: CapturedFace, signal: AbortSignal) {
    if (!scan) throw new Error('Scan expired. Search again.');
    const location = await locate(signal);
    const values = samples.map(sample => Array.from(sample.descriptor));
    try {
      const result = await request<Receipt>({ ...base, action: 'face-complete', ticket: scan.ticket,
        plan: scan.plan, samples: values, location }, signal);
      signal.throwIfAborted();
      clear(); setReceipt(result);
    } finally {
      values.forEach(row => row.fill(0));
    }
  }

  if (secondScreen) return (
    <dialog ref={screen} aria-label="Face attendance" onCancel={event => { event.preventDefault(); if (locating) { cancel(); setError('Location check cancelled.'); } }}
      className="m-auto max-h-none h-dvh max-w-none w-screen overflow-y-auto overscroll-contain bg-slate-50 p-4 text-slate-900 backdrop:bg-slate-50">
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-5 py-5 text-center">
        {receipt ? (
          <div role="status" className="space-y-4">
            <div className="mx-auto grid aspect-square w-60 place-items-center rounded-full border-[6px] border-emerald-500 bg-emerald-50 ring-4 ring-emerald-100">
              <Check className="h-32 w-32 text-emerald-600" strokeWidth={3} aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-bold text-emerald-800">{receipt.outcome === 'recorded' ? 'Attendance marked' : 'Already marked present'}</h2>
            <p className="break-words text-xl font-bold">{receipt.fullName}</p>
            <p className="text-sm text-slate-600">{receipt.date} · Present</p>
          </div>
        ) : locating ? (
          <>
            <div className="mx-auto grid aspect-square w-60 place-items-center rounded-full border-4 border-slate-200 bg-white">
              <MapPin className="h-16 w-16 animate-pulse text-teal-700" aria-hidden="true" />
            </div>
            <h2 role="status" className="text-xl font-bold">Checking your branch location…</h2>
            <p className="text-sm text-slate-600">Allow precise location. The camera opens once you’re inside the branch boundary.</p>
            <button type="button" onClick={() => { cancel(); setError('Location check cancelled.'); }} className={button}>Cancel</button>
          </>
        ) : scan && (
          <>
            <div>
              <p className="mb-1 text-sm font-semibold text-emerald-700">Branch location verified</p>
              <h2 className="text-2xl font-bold">Face verification</h2>
            </div>
            <FaceCapture key={scan.ticket} mode="verify" challenges={scan.plan} onCaptured={finish}
              onStopped={message => { clear(); setError(message); }} />
          </>
        )}
      </div>
    </dialog>
  );

  return (
    <div className="mx-auto space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div>
        <label className="mb-2 block text-sm font-bold text-slate-800" htmlFor="attendance-sid">Student ID</label>
        <div className="relative">
          <IdCard aria-hidden="true" className="absolute left-4 top-4 h-5 w-5 text-slate-500" />
          <input id="attendance-sid" ref={input} type="text" required autoComplete="off" autoCapitalize="characters"
            enterKeyHint="done" spellCheck={false} maxLength={80} placeholder="Enter your student ID"
            disabled={reviewing} value={id} onChange={event => { cancel(); setId(event.target.value); }}
            onKeyDown={event => { if (event.key === 'Enter') input.current?.blur(); }}
            className="w-full rounded-xl border border-slate-300 px-12 py-3.5 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          {!!id && <button type="button" aria-label="Clear student ID" disabled={reviewing}
            className="absolute right-0 top-0 grid h-full w-12 place-items-center text-slate-500"
            onClick={() => { cancel(); setId(''); input.current?.focus(); }}><X className="h-5 w-5" /></button>}
        </div>
      </div>
      <div aria-live="polite" className="min-h-12">
        {pending ? <div className="flex items-center gap-2 text-sm text-slate-600"><Loader2 className="h-5 w-5 animate-spin" />{pending}</div>
          : error ? <div className="space-y-2 text-sm text-red-800">
            <p role="alert">{error}</p>
            <button type="button" className="font-semibold underline" onClick={() => void run('Looking up student…', lookup)}>Retry lookup</button>
          </div>
          : preview ? <div className="rounded-xl bg-slate-50 px-4 py-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{reviewMode ? 'Student name' : 'Student initials'}</div>
              <p className="break-words text-xl font-bold text-slate-900">{preview.displayName}</p>
              {reviewMode && <p className="text-sm text-slate-600">{preview.branchName}</p>}
            </div>
          : <p className="text-sm leading-6 text-slate-500">{reviewMode ? 'Enter the complete ID to see the student’s name and branch.' : 'Your initials appear here after you enter your full ID.'}</p>}
      </div>
      {preview && <>
          {preview.block && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{help[preview.block] || 'Please contact your branch staff.'}</p>}
          {reviewMode && preview.legacy && preview.block === 'review_required' && (
            <fieldset disabled={busy} className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <legend className="px-1 font-semibold">Verify older registration</legend>
              <label className={label}><input className={check} type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} />
                I checked this student’s identity and original registration in person and confirmed current documented permission for face and location checks.</label>
              {preview.guardian && <label className={label}><input className={check} type="checkbox" checked={guardian} onChange={e => setGuardian(e.target.checked)} />
                I also verified documented guardian permission.</label>}
              <label className="block text-sm text-slate-700">Permission valid through (up to one year)
                <input className="mt-1 block rounded-lg border border-slate-300 p-2" type="date" min={preview.todayDate} value={until} onChange={e => setUntil(e.target.value)} /></label>
              <button type="button" className={button} onClick={() => review(true)} disabled={!verified || (preview.guardian && !guardian) || !until}>Enable face check-in</button>
            </fieldset>
          )}
      </>}
      {reviewMode ? (
        preview && (
          <div className="space-y-3 text-sm">
            {!preview.block && <p className="font-semibold text-emerald-800">Face check-in is enabled.</p>}
            {preview.legacy && preview.reviewed && (
              <button type="button" onClick={() => review(false)} disabled={busy} className="text-slate-700 underline">Withdraw face attendance approval</button>
            )}
          </div>
        )
      ) : (
        <>
          <button type="button" aria-describedby="face-consent" disabled={!preview || !!preview.block || busy}
            className={baseButton + ' w-full bg-emerald-700 py-4 hover:bg-emerald-800'} onClick={mark}>
            <ScanFace className="h-5 w-5" aria-hidden="true" />Mark Attendance
          </button>
          <p id="face-consent" className="text-center text-xs leading-5 text-slate-600">
            By tapping Mark Attendance, I agree to a face and location check at my branch. Live images and GPS coordinates are not saved.
          </p>
        </>
      )}
    </div>
  );
}
