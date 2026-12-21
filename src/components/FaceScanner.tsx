/**
 * PSS Trust - shared camera capture UI for registration and attendance.
 *
 * Place this file at src/components/FaceScanner.tsx and the shared helpers
 * at src/utils/faceLiveness.ts and src/utils/faceModels.ts.
 *
 * This is an active capture-check component, NOT an authentication service.
 * It does not perform independent presentation-attack detection, measure
 * physical depth, match against student records or authorize attendance.
 * Every result and challenge completion below is untrusted client data.
 */

import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Loader2,
  X,
} from 'lucide-react';
import {
  createFaceLivenessSession,
  type LivenessChallenge,
  type LivenessProgress,
} from '../utils/faceLiveness.ts';
import {
  captureVideoFrame,
  clearCapturedFrame,
  extractSingleFaceDescriptor,
  FaceModelError,
  getFaceModelStatus,
  loadFaceModels,
  scanFaceFrame,
  subscribeFaceModelStatus,
  type CapturedFaceFrame,
  type FaceDescriptor,
} from '../utils/faceModels.ts';

export type FaceScannerPurpose = 'enrollment' | 'attendance';

export interface FaceScannerChallenge {
  /** An opaque ID issued by the verification backend, not a client secret. */
  readonly id: string;
  readonly challenges: readonly LivenessChallenge[];
  /** Server-issued expiry, Unix epoch milliseconds. Server must enforce it. */
  readonly expiresAt: number;
}

export interface FaceScannerResult {
  readonly descriptor: FaceDescriptor;
  /** Null by default. Only produced after an explicit photo-capture opt-in. */
  readonly photo: Blob | null;
  readonly completedChallenges: readonly LivenessChallenge[];
  readonly durationMs: number;
  readonly challengeId: string | null;
  readonly captureChecks: 'completed';
}

export interface FaceScannerProps {
  readonly purpose?: FaceScannerPurpose;
  readonly title?: string;
  readonly className?: string;
  /** Omit only for a local, supervised capture workflow. */
  readonly challenge?: FaceScannerChallenge;
  /**
   * Parent should obtain a NEW server-issued challenge after any attempt.
   * The optional callback may update props asynchronously.
   */
  readonly onRequestNewChallenge?: () => void | Promise<void>;
  /** Only enable for a consented workflow requiring a final photo. */
  readonly capturePhoto?: boolean;
  /** Parent must bind the result to the same student/challenge captured at start.
   * Remount with a new React key when changing the target student or sample. */
  readonly onComplete: (capture: FaceScannerResult) => void | Promise<void>;
  readonly onCancel?: () => void;
  readonly onAlternative?: () => void;
}

type ScannerPhase =
  | 'idle'
  | 'loading-models'
  | 'requesting-camera'
  | 'scanning'
  | 'finalizing'
  | 'delivering'
  | 'complete'
  | 'error';

type Attempt = {
  cancelled: boolean;
  stream: MediaStream | null;
  timer: number | null;
  watchdog: number | null;
  canvas: HTMLCanvasElement;
  session: ReturnType<typeof createFaceLivenessSession>;
  challenge: FaceScannerChallenge | null;
  onComplete: FaceScannerProps['onComplete'];
  capturePhoto: boolean;
  cameraDeadline: number;
  lastMediaTime: number | null;
  lastFreshAt: number;
};

const FRAME_INTERVAL_MS = 85;
const CAMERA_READY_TIMEOUT_MS = 10_000;
const STALE_FRAME_TIMEOUT_MS = 3_000;
const CAPTURE_TIMEOUT_MS = 85_000;
const MODEL_TIMEOUT_MS = 60_000;
const CAMERA_PERMISSION_TIMEOUT_MS = 60_000;

function isPageHidden(): boolean {
  // Read the current visibility rather than relying on a narrowed property
  // across an asynchronous camera permission request.
  return document.visibilityState === 'hidden';
}

function stopStream(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}

function stopAttemptCamera(attempt: Attempt, video: HTMLVideoElement | null): void {
  if (attempt.timer !== null) {
    window.clearTimeout(attempt.timer);
    attempt.timer = null;
  }
  if (attempt.watchdog !== null) {
    window.clearTimeout(attempt.watchdog);
    attempt.watchdog = null;
  }
  if (video && attempt.stream && video.srcObject === attempt.stream) {
    video.pause();
    video.srcObject = null;
  }
  stopStream(attempt.stream);
  attempt.stream = null;
}

function cameraErrorMessage(error: unknown): string {
  if (error instanceof FaceModelError) return error.message;
  if (error instanceof Error || (typeof DOMException !== 'undefined' &&
      error instanceof DOMException)) {
    switch (error.name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        return 'Camera permission was denied. Allow camera access in your browser settings or choose staff-assisted verification.';
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return 'No camera was found. Connect a camera or choose staff-assisted verification.';
      case 'NotReadableError':
      case 'TrackStartError':
        return 'The camera is unavailable or is in use by another app. Close that app and try again.';
      case 'OverconstrainedError':
        return 'The camera does not support the requested settings. Try another camera.';
      case 'SecurityError':
        return 'Camera access is blocked by your browser or security settings.';
      case 'AbortError':
        return 'Camera access was interrupted. Please try again.';
      default:
        break;
    }
  }
  return 'Unable to complete the camera capture. Please try again or ask a staff member for help.';
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob && blob.type === 'image/jpeg' && blob.size > 0) {
          resolve(blob);
        } else {
          reject(new FaceModelError('capture-failed', 'Could not prepare the final photo.'));
        }
      }, 'image/jpeg', 0.85);
    } catch {
      reject(new FaceModelError('capture-failed', 'Could not prepare the final photo.'));
    }
  });
}

export default function FaceScanner({
  purpose = 'attendance',
  title,
  className = '',
  challenge,
  onRequestNewChallenge,
  capturePhoto = false,
  onComplete,
  onCancel,
  onAlternative,
}: FaceScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const attemptRef = useRef<Attempt | null>(null);
  const mountedRef = useRef(false);
  const usedChallengeIds = useRef(new Set<string>());
  const newChallengePending = useRef(false);
  const [phase, setPhase] = useState<ScannerPhase>('idle');
  const [modelStatus, setModelStatus] = useState(getFaceModelStatus);
  const [progress, setProgress] = useState<LivenessProgress | null>(null);
  const [error, setError] = useState('');
  const [consented, setConsented] = useState(false);
  const [requestingChallenge, setRequestingChallenge] = useState(false);
  const [usedChallengeId, setUsedChallengeId] = useState<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    const unsubscribe = subscribeFaceModelStatus(setModelStatus);
    const onVisibilityChange = () => {
      const attempt = attemptRef.current;
      if (!isPageHidden() || !attempt?.stream) return;
      attempt.cancelled = true;
      attemptRef.current = null;
      stopAttemptCamera(attempt, videoRef.current);
      setPhase('error');
      setError('The camera was stopped because you left this page. Start a new capture when you are ready.');
      setConsented(false);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      mountedRef.current = false;
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      const attempt = attemptRef.current;
      if (attempt) {
        attempt.cancelled = true;
        attemptRef.current = null;
        stopAttemptCamera(attempt, videoRef.current);
      }
    };
  }, []);

  function isCurrent(attempt: Attempt): boolean {
    return mountedRef.current && !attempt.cancelled && attemptRef.current === attempt;
  }

  function cancelCapture(reset = true): void {
    const attempt = attemptRef.current;
    if (attempt) {
      attempt.cancelled = true;
      attemptRef.current = null;
      stopAttemptCamera(attempt, videoRef.current);
    }
    if (reset && mountedRef.current) {
      setPhase('idle');
      setProgress(null);
      setError('');
      setConsented(false);
    }
  }

  function fail(attempt: Attempt, message: string): void {
    if (!isCurrent(attempt)) return;
    cancelCapture(false);
    setError(message);
    setPhase('error');
    setConsented(false);
  }

  function setWatchdog(attempt: Attempt, timeoutMs: number, message: string): void {
    if (attempt.watchdog !== null) window.clearTimeout(attempt.watchdog);
    attempt.watchdog = window.setTimeout(() => fail(attempt, message), timeoutMs);
  }

  function expired(attempt: Attempt): boolean {
    return attempt.challenge !== null && Date.now() >= attempt.challenge.expiresAt;
  }

  function schedule(attempt: Attempt, delay = FRAME_INTERVAL_MS): void {
    if (!isCurrent(attempt)) return;
    attempt.timer = window.setTimeout(() => {
      attempt.timer = null;
      void scanNextFrame(attempt);
    }, delay);
  }

  async function scanNextFrame(attempt: Attempt): Promise<void> {
    if (!isCurrent(attempt)) return;
    const video = videoRef.current;

    if (expired(attempt)) {
      fail(attempt, 'This verification challenge expired. Request a fresh challenge.');
      return;
    }
    if (!video || !attempt.stream ||
        !attempt.stream.getVideoTracks().some((track) => track.readyState === 'live')) {
      fail(attempt, 'The camera has stopped. Start a new capture.');
      return;
    }

    const now = performance.now();
    const liveTrack = attempt.stream.getVideoTracks().some(
      (track) => track.readyState === 'live' && track.enabled && !track.muted,
    );
    const hasFrame = video.readyState >= 2 && video.videoWidth > 0 &&
      video.videoHeight > 0 && liveTrack;
    const mediaTime = video.currentTime * 1000;
    const fresh = Number.isFinite(mediaTime) &&
      (attempt.lastMediaTime === null || mediaTime > attempt.lastMediaTime);

    if (!hasFrame || !fresh) {
      const waitingForFirstFrame = attempt.lastMediaTime === null;
      if ((waitingForFirstFrame && now >= attempt.cameraDeadline) ||
          (!waitingForFirstFrame && now - attempt.lastFreshAt > STALE_FRAME_TIMEOUT_MS)) {
        fail(attempt, 'No fresh camera image is available. Restart the camera and try again.');
        return;
      }
      if (attempt.lastMediaTime !== null && mediaTime < attempt.lastMediaTime) {
        fail(attempt, 'The camera stream restarted. Start a new capture.');
        return;
      }
      schedule(attempt);
      return;
    }

    let frame: CapturedFaceFrame | null = null;
    let retry = true;

    try {
      // Each async inference operates on a frozen, unmirrored canvas.
      // No loop iteration draws into the canvas while inference is running.
      frame = captureVideoFrame(video, {
        canvas: attempt.canvas,
        mediaTimeMs: mediaTime,
      });
      attempt.lastMediaTime = mediaTime;
      attempt.lastFreshAt = now;
      const scan = await scanFaceFrame(frame);
      if (!isCurrent(attempt)) return;
      if (expired(attempt)) {
        fail(attempt, 'This verification challenge expired. Request a fresh challenge.');
        return;
      }

      const next = attempt.session.update(scan);
      setProgress(next);

      if (next.status === 'failed') {
        retry = false;
        fail(attempt, next.prompt);
        return;
      }
      if (next.status !== 'complete') return;

      retry = false;
      setPhase('finalizing');

      // Use the exact same frozen, good-quality frame that completed the
      // challenge. Revalidate before extracting the descriptor.
      const { descriptor } = await extractSingleFaceDescriptor(frame);
      if (!isCurrent(attempt)) {
        descriptor.fill(0);
        return;
      }

      let photo: Blob | null = null;
      try {
        if (attempt.capturePhoto) photo = await canvasToJpeg(frame.canvas);
        if (!isCurrent(attempt)) {
          descriptor.fill(0);
          return;
        }
        if (expired(attempt)) {
          descriptor.fill(0);
          fail(attempt, 'This verification challenge expired. Request a fresh challenge.');
          return;
        }

        const result: FaceScannerResult = {
          descriptor,
          photo,
          completedChallenges: [...next.completedChallenges],
          durationMs: next.elapsedMs,
          challengeId: attempt.challenge?.id ?? null,
          captureChecks: 'completed',
        };

        // End camera capture and clear pixels BEFORE handing off biometric
        // data. Never persist them in localStorage or log them.
        stopAttemptCamera(attempt, video);
        clearCapturedFrame(frame);
        frame = null;

        // The parent owns the result after this call, including the lifetime
        // of the descriptor. Do not claim that the callback verified identity.
        setPhase('delivering');
        try {
          await attempt.onComplete(result);
        } catch {
          if (isCurrent(attempt)) {
            fail(attempt, 'The application could not process this capture. Please try a new capture or contact staff.');
          }
          return;
        }

        if (!isCurrent(attempt)) return;
        attemptRef.current = null;
        setPhase('complete');
        setConsented(false);
      } catch (cause) {
        descriptor.fill(0);
        throw cause;
      }
    } catch (cause) {
      if (!isCurrent(attempt)) return;
      // An older component may still be finishing one inference after being
      // unmounted. Do not queue work or reuse that component's canvas.
      if (cause instanceof FaceModelError && cause.code === 'inference-busy' &&
          retry) {
        return;
      }
      retry = false;
      fail(attempt, cameraErrorMessage(cause));
    } finally {
      // Even after cancellation, erase only after the pending work settles.
      clearCapturedFrame(frame);
      if (retry && isCurrent(attempt)) schedule(attempt);
    }
  }

  async function startCapture(): Promise<void> {
    if (!mountedRef.current || attemptRef.current || !consented ||
        newChallengePending.current) return;

    setError('');
    setProgress(null);

    if (isPageHidden()) {
      setError('Keep this page visible while using your camera.');
      setPhase('error');
      return;
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError('Camera capture requires HTTPS and a supported browser. Ask staff for another verification option.');
      setPhase('error');
      return;
    }
    if (challenge && (!challenge.id || !Number.isFinite(challenge.expiresAt) ||
        Date.now() >= challenge.expiresAt || usedChallengeIds.current.has(challenge.id))) {
      setError('Request a new verification challenge before starting another capture.');
      setPhase('error');
      return;
    }

    let session: Attempt['session'];
    try {
      session = createFaceLivenessSession({ challenges: challenge?.challenges });
    } catch {
      setError('The verification challenge could not be prepared. Request a new challenge or contact staff.');
      setPhase('error');
      return;
    }

    const attempt: Attempt = {
      cancelled: false,
      stream: null,
      timer: null,
      watchdog: null,
      canvas: document.createElement('canvas'),
      session,
      challenge: challenge ? { ...challenge, challenges: [...challenge.challenges] } : null,
      onComplete,
      capturePhoto,
      cameraDeadline: 0,
      lastMediaTime: null,
      lastFreshAt: 0,
    };

    attemptRef.current = attempt;
    if (challenge) {
      usedChallengeIds.current.add(challenge.id);
      setUsedChallengeId(challenge.id);
    }
    setProgress(session.getProgress());
    setPhase('loading-models');
    setWatchdog(attempt, MODEL_TIMEOUT_MS, 'Face models took too long to load. Check your connection and try again.');

    try {
      await loadFaceModels();
      if (!isCurrent(attempt)) return;
      if (expired(attempt)) {
        fail(attempt, 'This verification challenge expired. Request a fresh challenge.');
        return;
      }
      setPhase('requesting-camera');
      setWatchdog(attempt, CAMERA_PERMISSION_TIMEOUT_MS, 'Camera permission took too long. Close the permission prompt, then try again.');

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: 'user' },
          width: { ideal: 720 },
          height: { ideal: 540 },
          frameRate: { ideal: 15, max: 30 },
        },
      });
      // getUserMedia cannot be reliably aborted while its permission prompt
      // is pending. If it resolves after cancellation, stop every track.
      if (!isCurrent(attempt)) {
        stopStream(stream);
        return;
      }
      attempt.stream = stream;
      const video = videoRef.current;
      if (!video || isPageHidden() || expired(attempt)) {
        fail(attempt, 'Camera capture was interrupted or the challenge expired. Start a new capture.');
        return;
      }
      video.srcObject = stream;
      video.muted = true;
      setWatchdog(attempt, CAPTURE_TIMEOUT_MS, 'The camera capture timed out. Please start a new capture.');
      const now = performance.now();
      attempt.cameraDeadline = now + CAMERA_READY_TIMEOUT_MS;
      attempt.lastFreshAt = now;
      // Begin checking readiness while play() settles; a rejected play()
      // is handled explicitly rather than leaving the camera running.
      setPhase('scanning');
      void video.play().catch(() => {
        fail(attempt, 'The camera preview could not start. Please try again.');
      });
      schedule(attempt, 0);
    } catch (cause) {
      fail(attempt, cameraErrorMessage(cause));
    }
  }

  async function requestNewChallenge(): Promise<void> {
    if (!onRequestNewChallenge || newChallengePending.current || attemptRef.current) return;
    newChallengePending.current = true;
    setRequestingChallenge(true);
    setError('');
    try {
      await onRequestNewChallenge();
      if (mountedRef.current) {
        setConsented(false);
        setProgress(null);
        setPhase('idle');
      }
    } catch {
      if (mountedRef.current) {
        setError('A fresh verification challenge could not be obtained. Please try again.');
        setPhase('error');
      }
    } finally {
      newChallengePending.current = false;
      if (mountedRef.current) setRequestingChallenge(false);
    }
  }

  function leave(): void {
    cancelCapture();
    onCancel?.();
  }

  function alternative(): void {
    cancelCapture();
    onAlternative?.();
  }

  const active = phase === 'loading-models' || phase === 'requesting-camera' ||
    phase === 'scanning' || phase === 'finalizing' || phase === 'delivering';
  const cameraVisible = phase === 'scanning';
  const readyFace = cameraVisible && progress?.assessment.code === 'ready';
  const percent = phase === 'complete' ? 100 : Math.round((progress?.progress ?? 0) * 100);
  const needsNewChallenge = Boolean(challenge &&
    (challenge.id === usedChallengeId || usedChallengeIds.current.has(challenge.id) ||
      !Number.isFinite(challenge.expiresAt) || Date.now() >= challenge.expiresAt));

  const heading = title ?? (purpose === 'enrollment' ? 'Register your face' : 'Face attendance capture');
  const prompt = phase === 'loading-models' ? modelStatus.message
    : phase === 'requesting-camera' ? 'Allow camera access to continue.'
    : phase === 'finalizing' ? 'Preparing your face capture…'
    : phase === 'delivering' ? 'Sending the capture to the application…'
    : cameraVisible ? (progress?.prompt ?? 'Look straight at the camera.')
    : phase === 'complete' ? 'Capture checks completed'
    : 'Position yourself in a well-lit area.';

  return (
    <section className={`w-full max-w-xl mx-auto overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}>
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">{heading}</h2>
          <p className="mt-1 text-sm text-slate-500">
            Follow the live camera instructions.
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={leave}
            disabled={phase === 'delivering'}
            aria-label="Close face scanner"
            className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-950">
          {/* Keep mounted to attach srcObject immediately. CSS mirror only. */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            aria-label="Live front camera preview"
            className={`absolute inset-0 h-full w-full scale-x-[-1] object-contain ${cameraVisible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          />

          {cameraVisible && (
            <>
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute left-1/2 top-1/2 h-[77%] w-[54%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 transition-colors ${readyFace ? 'border-teal-400' : 'border-white/65'}`}
              />
              <div className="absolute inset-x-0 top-4 flex justify-center px-3">
                <span className="rounded-full bg-black/75 px-3 py-1.5 text-xs font-medium text-white">
                  {readyFace ? 'Face positioned' : 'Center one face'}
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-3 px-4 text-center">
                <span className="inline-block max-w-full rounded-lg bg-black/75 px-3 py-2 text-sm text-white">
                  {progress?.status === 'calibrating' ? 'Keep your head still' : `Step ${progress?.step ?? 1} of ${progress?.totalSteps ?? 3}`}
                </span>
              </div>
            </>
          )}

          {!cameraVisible && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-7 text-center text-white">
              {phase === 'complete' ? (
                <CheckCircle2 className="h-14 w-14 text-teal-400" aria-hidden="true" />
              ) : active ? (
                <Loader2 className="h-12 w-12 animate-spin motion-reduce:animate-none text-teal-400" aria-hidden="true" />
              ) : phase === 'error' ? (
                <AlertCircle className="h-12 w-12 text-amber-400" aria-hidden="true" />
              ) : (
                <Camera className="h-12 w-12 text-slate-400" aria-hidden="true" />
              )}
              <p className="text-base font-medium">
                {phase === 'complete' ? 'Capture ready'
                  : phase === 'error' ? 'Capture stopped'
                  : phase === 'loading-models' ? 'Loading face models'
                  : phase === 'requesting-camera' ? 'Waiting for camera'
                  : phase === 'finalizing' ? 'Processing capture'
                  : phase === 'delivering' ? 'Camera stopped'
                  : 'Camera is off'}
              </p>
              {phase === 'loading-models' && (
                <p className="text-xs text-slate-300">
                  {modelStatus.loadedModels.length} of {modelStatus.totalModels} models loaded
                </p>
              )}
            </div>
          )}
        </div>

        <div aria-live="polite" aria-atomic="true" className="min-h-[3rem]">
          <p className="text-base font-semibold text-slate-900">
            {phase === 'error' ? 'Please try again' : prompt}
          </p>
          {phase === 'scanning' && progress &&
            progress.assessment.code !== 'ready' &&
            progress.assessment.message !== progress.prompt && (
              <p className="mt-1 text-sm text-slate-600">{progress.assessment.message}</p>
            )}
          {phase === 'complete' && (
            <p className="mt-1 text-sm text-slate-600">
              Identity and attendance must be verified separately.
            </p>
          )}
        </div>

        {progress && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-slate-700">Capture progress</span>
              <span className="tabular-nums text-slate-500">
                {progress.completedSteps}/{progress.totalSteps} checks
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Completed capture challenges"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="h-2 overflow-hidden rounded-full bg-slate-100"
            >
              <div className="h-full rounded-full bg-teal-600 transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${percent}%` }} />
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        )}

        {!active && phase !== 'complete' && !needsNewChallenge && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={consented}
              onChange={(event) => setConsented(event.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-teal-600"
            />
            <span>
              I agree to use my camera for this face capture and to generate a face template.
              {capturePhoto && ' A final photo will also be captured.'}
            </span>
          </label>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          {phase === 'delivering' ? (
            <p className="w-full text-center text-sm text-slate-600" role="status">Waiting for the application to process your capture.</p>
          ) : active ? (
            <button type="button" onClick={() => cancelCapture()} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600">
              <X className="h-4 w-4" aria-hidden="true" /> Stop capture
            </button>
          ) : needsNewChallenge ? (
            <button
              type="button"
              disabled={!onRequestNewChallenge || requestingChallenge}
              onClick={() => void requestNewChallenge()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {requestingChallenge ? 'Requesting challenge…' : 'Request new challenge'}
            </button>
          ) : phase !== 'complete' ? (
            <button
              type="button"
              disabled={!consented || requestingChallenge}
              onClick={() => void startCapture()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              {phase === 'error' ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : <Camera className="h-4 w-4" aria-hidden="true" />}
              {phase === 'error' ? 'Retry capture' : 'Start camera'}
            </button>
          ) : onCancel ? (
            <button type="button" onClick={leave} className="flex w-full justify-center rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Close
            </button>
          ) : null}
        </div>

        {needsNewChallenge && !active && !onRequestNewChallenge && (
          <p className="text-sm text-slate-600">Ask staff to begin a new verification session.</p>
        )}

        <div className="border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
          <p>
            This scanner performs blink, head movement and face-scale checks.
            It cannot independently prove a live face or measure physical depth.
            Camera frames are not recorded or uploaded by this component.
          </p>
          {onAlternative ? (
            <button
              type="button"
              onClick={alternative}
              disabled={phase === 'delivering'}
              className="mt-3 text-sm font-medium text-teal-700 underline underline-offset-2 hover:text-teal-900 disabled:opacity-50"
            >
              Use staff-assisted verification instead
            </button>
          ) : (
            <p className="mt-2">If camera capture is unsuitable, ask staff about a non-camera alternative.</p>
          )}
        </div>
      </div>
    </section>
  );
}

export { FaceScanner };
