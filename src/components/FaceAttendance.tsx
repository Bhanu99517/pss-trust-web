import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, MapPin, ScanFace, IdCard, X } from 'lucide-react';
import FaceCapture, { type CapturedFace } from './FaceCapture';
import { loadFaceModels } from '../lib/faceModels';
import { loadEyeMesh } from '../lib/eyeMesh';
import type { LivenessChallenge } from '../lib/faceLiveness';

type Preview = {
  ticket: string;
  displayName: string;
  block: string | null;
};
type Scan = { ticket: string; plan: LivenessChallenge[] };
type ActiveScan = Scan & { submitAfter: number };
type Receipt = { fullName: string; date: string; outcome: 'recorded' | 'already-present' };

const help: Record<string,string> = {
  no_geofence: 'Branch coordinates or radius need attention. Ask the chairman to check Branches → Edit Branch Geofence.',
  not_registered: 'This student needs a valid face registration before attendance can be marked.',
  consent_required: 'This registration is inactive. Please contact the Trust about permission or re-enrollment.',
  existing_record: 'This student already has a record for today. It will not be overwritten.',
};
const baseButton = 'inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed';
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

// The server rejects a scan started less than two seconds ago. Only wait out
// the remaining time for a very fast device, never delay a normal capture.
function waitUntilReady(deadline: number, signal: AbortSignal) {
  signal.throwIfAborted();
  const remaining = deadline - performance.now();
  if (remaining <= 0) return;
  return new Promise<void>((resolve, reject) => {
    const cancel = () => { window.clearTimeout(timer); reject(signal.reason); };
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', cancel);
      resolve();
    }, Math.ceil(remaining));
    signal.addEventListener('abort', cancel, { once: true });
  });
}

function warmModels() {
  // Shared in-flight download. The camera and GPS still require an explicit tap.
  void loadFaceModels().then(loadEyeMesh).catch(() => { /* The camera step retries and reports errors. */ });
}

export default function FaceAttendance() {
  const [id, setId] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [scan, setScan] = useState<ActiveScan | null>(null);
  const finalFix = useRef<{ signal: AbortSignal; result: Promise<Awaited<ReturnType<typeof locate>> | Error> } | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [locating, setLocating] = useState(false);
  const screen = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const trustId = id.trim();
  const busy = !!pending || !!scan;
  const base = { trustId, self: true };

  function clear() {
    finalFix.current = null;
    setPreview(null); setScan(null); setReceipt(null); setError('');
    setLocating(false);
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
    }, 1600);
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
    const timer = window.setTimeout(() => void run('Looking up student…', lookup), 350);
    return () => window.clearTimeout(timer);
  }, [id]);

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
  function mark() {
    if (!preview || preview.block || busy || active.current) return;
    setLocating(true);
    void run('Checking your branch location…', async signal => {
      const location = await locate(signal);
      const result = await request<Scan>({
        ...base, action: 'face-start', ticket: preview.ticket, location, consent: true, supportsBlinkOnly: true,
      }, signal);
      signal.throwIfAborted();
      setScan({ ...result, submitAfter: performance.now() + 2025 }); setLocating(false);
    });
  }
  function refreshLocation(signal: AbortSignal) {
    // Obtain a second GPS fix while the student blinks, so saving does not wait.
    // Never reuse the initial fix, another attempt's fix, or a stale reading.
    const result = locate(signal).catch(cause =>
      cause instanceof Error ? cause : new Error('Could not refresh your location.'));
    finalFix.current = { signal, result };
  }
  async function finish({ samples }: CapturedFace, signal: AbortSignal) {
    if (!scan) throw new Error('Scan expired. Search again.');
    await waitUntilReady(scan.submitAfter, signal);
    const fix = finalFix.current;
    finalFix.current = null;
    const recent = fix?.signal === signal ? await fix.result : null;
    signal.throwIfAborted();
    if (recent instanceof Error) throw recent;
    const location = recent && Math.abs(Date.now() - recent.timestamp) <= 15_000
      ? recent : await locate(signal);
    signal.throwIfAborted();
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
            <button type="button" onClick={() => { cancel(); setError('Location check cancelled.'); }} className={baseButton + ' bg-slate-900 hover:bg-slate-800'}>Cancel</button>
          </>
        ) : scan && (
          <>
            <div>
              <p className="mb-1 text-sm font-semibold text-emerald-700">Branch location verified</p>
              <h2 className="text-2xl font-bold">Face verification</h2>
            </div>
            <FaceCapture key={scan.ticket} mode="verify" challenges={scan.plan} onScanStart={refreshLocation} onCaptured={finish}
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
            value={id} onFocus={warmModels}
            onChange={event => { if (!id) warmModels(); cancel(); setId(event.target.value); }}
            onKeyDown={event => { if (event.key === 'Enter') input.current?.blur(); }}
            className="w-full rounded-xl border border-slate-300 px-12 py-3.5 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          {!!id && <button type="button" aria-label="Clear student ID"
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
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Student initials</div>
              <p className="break-words text-xl font-bold text-slate-900">{preview.displayName}</p>
            </div>
          : <p className="text-sm leading-6 text-slate-500">Your initials appear here after you enter your full ID.</p>}
      </div>
      {preview?.block && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{help[preview.block] || 'Please contact your branch staff.'}</p>}
      <button type="button" aria-describedby="face-consent" disabled={!preview || !!preview.block || busy}
        className={baseButton + ' w-full bg-emerald-700 py-4 hover:bg-emerald-800'} onClick={mark}>
        <ScanFace className="h-5 w-5" aria-hidden="true" />Mark Attendance
      </button>
      <p id="face-consent" className="text-center text-xs leading-5 text-slate-600">
        By tapping Mark Attendance, I agree to a face and location check at my branch. Live images and GPS coordinates are not saved.
      </p>
    </div>
  );
}
