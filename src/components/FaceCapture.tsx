import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { loadFaceModels, type FaceDescriptorResult } from '../lib/faceModels';
import { loadEyeMesh } from '../lib/eyeMesh';
import { runFaceCapture, wipeObservations, type FaceCaptureProgress } from '../lib/faceCapture';
import type { LivenessChallenge } from '../lib/faceLiveness';
import { PAD_OBSERVE, type PadObservation } from '../lib/facePad';

export interface CapturedFace {
  samples: FaceDescriptorResult[];
  enrollmentPhoto: Blob | null;
}

interface Props {
  mode: 'enroll' | 'verify';
  onCaptured: (result: CapturedFace, signal: AbortSignal) => Promise<void>;
  onComplete?: () => void;
  // A server-issued attendance challenge starts immediately after the geofence check.
  challenges?: readonly LivenessChallenge[];
  onScanStart?: (signal: AbortSignal) => void;
  onStopped?: (message: string) => void;
}

type Phase = 'idle' | 'loading' | 'camera' | 'capture' | 'saving' | 'done';

function stopStream(stream: MediaStream | null) {
  stream?.getTracks().forEach(track => track.stop());
}

function cameraMessage(error: unknown) {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError')
      return 'Camera access was denied. Please allow camera access and try again.';
    if (error.name === 'NotFoundError') return 'No available camera was found.';
    if (error.name === 'NotReadableError') return 'The camera is busy. Close other camera apps and retry.';
  }
  return error instanceof Error ? error.message : 'Face capture could not finish. Please try again.';
}

/** Shared camera UI for the two existing pages. No new page or data route. */
export default function FaceCapture({ mode, onCaptured, onComplete, challenges, onScanStart, onStopped }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const attemptRef = useRef<AbortController | null>(null);
  const completionRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(false);
  const committing = useRef(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState<FaceCaptureProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pad, setPad] = useState<PadObservation | null>(null);

  function endCamera() {
    stopStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  useEffect(() => {
    alive.current = true;
    const kick = challenges ? window.setTimeout(() => void start(), 0) : undefined;
    const onHidden = () => {
      if (document.hidden && attemptRef.current && !committing.current) {
        attemptRef.current.abort();
        endCamera();
      }
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      window.clearTimeout(kick);
      alive.current = false;
      attemptRef.current?.abort();
      attemptRef.current = null;
      endCamera();
      if (completionRef.current) clearTimeout(completionRef.current);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, []);

  async function start() {
    if (attemptRef.current || phase === 'done') return;
    const controller = new AbortController();
    attemptRef.current = controller;
    const signal = controller.signal;
    const current = () => alive.current && attemptRef.current === controller && !signal.aborted;
    let result: (CapturedFace & { pad?: PadObservation }) | null = null;
    setError(null);
    setProgress(null);
    setPad(null);
    setPhase('loading');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access requires a supported HTTPS browser.');
      const openCamera = async () => {
        setPhase('camera');
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'user' }, width: { ideal: 640 }, height: { ideal: 480 } },
        });
        if (!current()) { stopStream(stream); return; }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) throw new Error('Camera preview is unavailable.');
        video.srcObject = stream;
        await video.play();
        if (current()) setPhase('loading');
        return video;
      };
      // The geofence has already passed for attendance. Bring up the preview
      // while any remaining weights load. Enrollment keeps its original order.
      const video = mode === 'verify' && challenges
        ? (await Promise.all([openCamera(), loadFaceModels(), loadEyeMesh()]))[0]
        : await loadFaceModels().then(() => current() ? openCamera() : undefined);
      signal.throwIfAborted();
      if (!video || !current()) return;
      setPhase('capture');
      onScanStart?.(signal);
      result = await runFaceCapture(video, signal, value => {
        if (!current()) return;
        setProgress(value);
      }, mode === 'enroll', challenges);
      signal.throwIfAborted();
      if (current()) setPad(result.pad ?? null);
      endCamera();
      committing.current = true;
      setPhase('saving');
      await onCaptured({ samples: result.samples, enrollmentPhoto: result.enrollmentPhoto }, signal);
      signal.throwIfAborted();
      if (!current()) return;
      setPhase('done');
      completionRef.current = setTimeout(() => {
        if (alive.current) onComplete?.();
      }, 1700);
    } catch (cause) {
      if (alive.current && attemptRef.current === controller) {
        const detail = signal.aborted ? 'Capture stopped. Start a new scan when ready.' : cameraMessage(cause);
        setError(detail);
        onStopped?.(detail);
        setPhase('idle');
      }
    } finally {
      if (result) wipeObservations(result.samples);
      if (attemptRef.current === controller) {
        committing.current = false;
        endCamera();
        attemptRef.current = null;
        // Also restore idle when a permission request resolves after cancellation.
        if (signal.aborted && alive.current) setPhase('idle');
      }
    }
  }

  const scanning = phase === 'capture';
  const busy = phase !== 'idle' && phase !== 'done';
  const message =
    phase === 'loading' ? 'Loading face recognition models…' :
    phase === 'camera' ? 'Waiting for camera permission…' :
    phase === 'saving' ? (mode === 'enroll' ? 'Saving face registration…' : 'Checking your face and saving attendance…') :
    phase === 'done' ? (mode === 'enroll' ? 'Face registered successfully!' : 'Attendance marked!') :
    scanning ? progress?.message ?? 'Keep your face inside the guide and look straight ahead.' :
    'Use good front lighting. Remove obstructions and keep only your face in view.';

  if (mode === 'verify' && challenges) {
    const clear = scanning && progress?.qualityReady === true;
    // Green means the detector is ready for the blink. Showing green during
    // open-eye calibration prompted students to blink before it could count.
    const preparing = clear && progress.stage === 'preparing';
    const ring = !scanning || preparing ? 'border-slate-300 ring-slate-100'
      : clear ? 'border-emerald-500 ring-emerald-100' : 'border-red-500 ring-red-100';
    return <div className="space-y-5 text-center">
      <div className={'relative mx-auto aspect-square w-full max-w-[min(300px,43dvh)] overflow-hidden rounded-full border-[6px] bg-slate-950 ring-4 transition-colors ' + ring}>
        <video ref={videoRef} aria-label="Live camera preview" autoPlay playsInline muted
          className="absolute inset-0 h-full w-full scale-x-[-1] object-cover" />
        {!scanning && phase !== 'loading' && <div className="absolute inset-0 grid place-items-center bg-slate-900">
          <Loader2 className="h-10 w-10 animate-spin text-white" aria-hidden="true" />
        </div>}
      </div>
      <div role="status" aria-live="polite" className="min-h-24 space-y-2">
        {scanning && <p className={'text-sm font-semibold ' + (preparing ? 'text-slate-600' : clear ? 'text-emerald-700' : 'text-red-700')}>
          {preparing ? 'Wait for the green ring' :
            clear ? 'Face detected · Clear image · Good lighting' : (progress?.quality || 'Centre your face inside the circle')}
        </p>}
        <p className="text-lg font-semibold">
          {scanning && !clear ? 'Look straight at the camera.' : message}
        </p>
      </div>
      {scanning && progress && <div className="mx-auto max-w-xs space-y-2">
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: progress.totalSteps + 3 }, (_, i) =>
            <span key={i} className={'h-1.5 flex-1 rounded-full ' + (i < progress.steps + progress.samples ? 'bg-emerald-500' : 'bg-slate-200')} />)}
        </div>
        <p className="text-xs font-semibold text-slate-600">
          {progress.totalSteps === 1 ? 'Attendance saves automatically after verification.'
            : progress.steps < progress.totalSteps ? `Step ${progress.steps + 1} of ${progress.totalSteps}` : 'Finishing scan…'}
        </p>
      </div>}
      {phase !== 'saving' && phase !== 'done' && <button type="button" onClick={() => {
        attemptRef.current?.abort(); endCamera(); onStopped?.('Scan cancelled.');
      }} className="w-full rounded-xl border border-slate-300 bg-white py-3 font-semibold text-slate-700">Cancel capture</button>}
    </div>;
  }

  return (
    <div className="space-y-4">
      <div className="relative mx-auto w-full max-w-[320px] aspect-[4/3] overflow-hidden rounded-2xl bg-slate-950">
        <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 h-full w-full object-contain scale-x-[-1]" />
        {scanning && (
          <div aria-hidden="true" className={`pointer-events-none absolute left-[26%] right-[26%] top-[10%] bottom-[10%] rounded-[48%] border-2 transition-colors ${progress?.qualityReady ? 'border-emerald-400' : 'border-amber-300'}`} />
        )}
        {!scanning && (
          <div className="absolute inset-0 grid place-items-center bg-slate-900/90">
            {phase === 'done' ? <CheckCircle2 className="h-14 w-14 text-emerald-400" /> :
              busy ? <Loader2 className="h-10 w-10 animate-spin text-white" /> :
              <Camera className="h-12 w-12 text-slate-400" />}
          </div>
        )}
      </div>
      <div aria-live="polite" role="status" className="space-y-2">
        <p className={`text-base font-semibold ${phase === 'done' ? 'text-emerald-700' : 'text-slate-900'}`}>{message}</p>
        {scanning && progress && (
          <>
            <p className={`text-sm ${progress.qualityReady ? 'text-emerald-700' : 'text-amber-700'}`}>{progress.quality}</p>
            <div aria-label="Capture progress" className="flex gap-1.5">
              {Array.from({length: progress.totalSteps + 3}, (_, i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full ${i < progress.steps + progress.samples ? 'bg-emerald-500' : 'bg-slate-200'}`} />
              ))}
            </div>
            <p className="text-xs text-slate-500">Actions {progress.steps}/{progress.totalSteps} · Clear images {progress.samples}/3</p>
          </>
        )}
      </div>
      {PAD_OBSERVE && pad && <p className="text-xs text-slate-500" role="status">
        Optional neural observation: {pad.status === 'scored'
          ? pad.values.map(v => v.toFixed(3)).join(' / ')
          : 'unavailable'}. Uncalibrated model output; not used for the attendance decision.
      </p>}
      {error && <div role="alert" className="flex gap-2 rounded-xl bg-red-50 p-3 text-left text-sm text-red-700">
        <AlertCircle className="h-5 w-5 shrink-0" /><span>{error}</span>
      </div>}
      {phase === 'idle' && !challenges && <button type="button" onClick={start} className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-4 font-bold text-white hover:bg-slate-800">
        <Camera className="h-5 w-5" /> {mode === 'enroll' ? 'Start Face Registration' : 'Start Face Verification'}
      </button>}
      {busy && phase !== 'saving' && <button type="button" onClick={() => { attemptRef.current?.abort(); endCamera(); }} className="w-full rounded-xl bg-slate-100 py-3 font-semibold text-slate-700">Cancel capture</button>}
      {phase !== 'done' && <p className="text-xs leading-relaxed text-slate-500">If face verification is not possible, contact your branch staff for attendance or registration assistance.</p>}
    </div>
  );
}
