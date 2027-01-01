/** Shared guided capture for the existing registration and attendance pages.
 * No network or database operations. The caller owns returned buffers. */
import { createFaceLivenessSession, ATTENDANCE_LIVENESS_CONFIG, type LivenessProgress, type LivenessChallenge } from './faceLiveness.ts';
import { resetEyeMesh } from './eyeMesh.ts';
import { PAD_OBSERVE, makePadInput, observePresentation, type PadObservation } from './facePad.ts';
import {
  captureVideoFrame, clearCapturedFrame, scanFaceFrameWithDescriptor,
  scanSignupFrame, signupFrameReady, faceDescriptorDistance, isValidFaceDescriptor, selectConsistentProbeDescriptor,
  scanBlinkFrame, extractSingleFaceDescriptor, type CapturedFaceFrame,
  DEFAULT_PROBE_CONSISTENCY_THRESHOLD, FaceModelError, type FaceDescriptorResult, type FaceScanResult,
} from './faceModels.ts';

export interface FaceCaptureProgress {
  stage: 'preparing' | 'challenge' | 'sampling' | 'presentation';
  message: string;
  steps: number;
  totalSteps: number;
  samples: number;
  quality: string;
  qualityReady: boolean;
  detectorScore: number | null;
}

export function wipeObservations(observations: readonly FaceDescriptorResult[]): void {
  observations.forEach(o => o.descriptor.fill(0));
}

/** Identity continuity anchors across neutral poses. Reject rather than
 * selecting a favorable frame. Not proof of physical camera provenance. */
export class FaceContinuityGuard {
  private anchor: Float32Array | null = null;
  private readonly threshold: number;
  constructor(threshold = DEFAULT_PROBE_CONSISTENCY_THRESHOLD) {
    if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 1) {
      throw new Error('Invalid continuity threshold.');
    }
    this.threshold = threshold;
  }
  accept(descriptor: Float32Array): void {
    if (!isValidFaceDescriptor(descriptor)) throw new Error('Invalid face sample.');
    if (this.anchor === null) {
      this.anchor = new Float32Array(descriptor);
      return;
    }
    if (faceDescriptorDistance(this.anchor, descriptor) > this.threshold) {
      throw new Error('Face appearance changed during the challenge. Start again with one person.');
    }
  }
  clear(): void {
    this.anchor?.fill(0);
    this.anchor = null;
  }
}

function waitForFreshFrame(
  video: HTMLVideoElement, after: number, signal: AbortSignal,
  singleFrame = false,
): Promise<number> {
  return new Promise((resolve, reject) => {
    let videoId: number | null = null;
    let rafId: number | null = null;
    let settled = false;
    const cleanup = () => {
      clearTimeout(timer);
      if (videoId !== null) video.cancelVideoFrameCallback?.(videoId);
      if (rafId !== null) cancelAnimationFrame(rafId);
      signal.removeEventListener('abort', cancelled);
    };
    const finish = (error: unknown, mediaTime?: number) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) reject(error);
      else resolve(mediaTime!);
    };
    const cancelled = () => finish(signal.reason ?? new DOMException('Stopped', 'AbortError'));
    const timer = window.setTimeout(() => finish(new Error('No fresh camera frames. Restart the camera.')), 5000);
    const check = (mediaTime: number) => {
      if (signal.aborted) return cancelled();
      if (video.readyState >= 2 && !video.paused && !video.ended &&
          Number.isFinite(mediaTime) && mediaTime > after) {
        finish(null, mediaTime);
      } else {
        schedule();
      }
    };
    function schedule() {
      if (settled) return;
      // A single enrollment snapshot can use the already decoded preview.
      // Attendance still needs timestamps from successive decoded frames.
      if (!singleFrame && typeof video.requestVideoFrameCallback === 'function') {
        videoId = video.requestVideoFrameCallback((_now, metadata) => {
          videoId = null;
          check(metadata.mediaTime * 1000);
        });
      } else {
        rafId = requestAnimationFrame(() => {
          rafId = null;
          check(video.currentTime * 1000);
        });
      }
    }
    signal.addEventListener('abort', cancelled, { once: true });
    if (signal.aborted) cancelled();
    else schedule();
  });
}

function encodePhoto(frame: CapturedFaceFrame) {
  return new Promise<Blob>((resolve, reject) =>
    frame.canvas.toBlob(value => value ? resolve(value) :
      reject(new Error('Could not encode the enrollment photo.')), 'image/jpeg', .85));
}

export async function photoBase64(photo: Blob | null): Promise<string> {
  if (!photo || photo.type !== 'image/jpeg' || photo.size > 512 * 1024) {
    throw new Error('Please capture a new face photo.');
  }
  const bytes = new Uint8Array(await photo.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

// Signup needs a single usable template. Attendance still runs its challenge plan.
export async function captureSignupFace(
  video: HTMLVideoElement, signal: AbortSignal, onProgress: (value: FaceCaptureProgress) => void,
) {
  const deadline = performance.now() + 45_000;
  const canvas = document.createElement('canvas');
  let mediaTimeMs = -1;
  let guidance = 'Keep your face inside the circle.';
  const report = (ready: boolean, quality: string) => onProgress({
    stage: 'sampling', steps: 0, totalSteps: 0, samples: 0,
    qualityReady: ready, detectorScore: null, quality,
    message: ready ? 'Capturing face...' : 'Look straight at the camera.',
  });
  while (performance.now() < deadline) {
    mediaTimeMs = await waitForFreshFrame(video, mediaTimeMs, signal, true);
    signal.throwIfAborted();
    let frame: CapturedFaceFrame | null = null;
    try {
      frame = captureVideoFrame(video, { canvas, mediaTimeMs, maxDimension: 640 });
      const observation = await scanSignupFrame(frame, scan => {
        signal.throwIfAborted();
        const ready = signupFrameReady(scan);
        guidance = scan.captureQuality || scan.assessment.code !== 'ready'
          ? scan.assessment.message : 'Move into better lighting.';
        report(ready, guidance);
      });
      if (observation) {
        try {
          signal.throwIfAborted();
          const enrollmentPhoto = await encodePhoto(frame);
          signal.throwIfAborted();
          return { samples: [observation], enrollmentPhoto };
        } catch (error) {
          observation.descriptor.fill(0);
          throw error;
        }
      }
    } catch (error) {
      signal.throwIfAborted();
      if (!(error instanceof FaceModelError) ||
          !['camera-not-ready', 'inference-busy', 'capture-quality', 'quality-unavailable'].includes(error.code)) {
        throw error;
      }
      guidance = error.message;
      report(false, guidance);
    } finally {
      clearCapturedFrame(frame);
    }
  }
  throw new Error('Capture timed out. ' + guidance);
}

function progress(state: LivenessProgress, scan: FaceScanResult, samples: number): FaceCaptureProgress {
  const sampling = state.status === 'complete';
  const preparing = state.totalSteps === 1 && (state.phase === 'calibration' || state.phase === 'prepare');
  const hold = state.totalSteps === 1 ? 'Blink detected. Hold still.' : 'Hold still and look straight ahead.';
  return {
    stage: sampling ? 'sampling' : preparing ? 'preparing' : 'challenge',
    message: sampling ? hold : state.prompt,
    steps: state.completedSteps,
    totalSteps: state.totalSteps,
    samples,
    quality: scan.assessment.message,
    qualityReady: scan.faces.length === 1 && !!scan.captureQuality &&
      scan.assessment.code === 'ready' && state.assessment.code === 'ready',
    detectorScore: scan.assessment.metrics?.detectorConfidence ?? null,
  };
}

/** Run a fresh challenge then collect three consistent, independent frames.
 * The input must already be playing a permissioned camera stream. */
export async function runFaceCapture(
  video: HTMLVideoElement,
  signal: AbortSignal,
  onProgress: (value: FaceCaptureProgress) => void,
  includeEnrollmentPhoto = false,
  challenges?: readonly LivenessChallenge[],
): Promise<{samples: FaceDescriptorResult[]; enrollmentPhoto: Blob | null; pad?: PadObservation}> {
  signal.throwIfAborted();
  const attendance = !includeEnrollmentPhoto && challenges !== undefined;
  const session = createFaceLivenessSession({
    challenges,
    attendance,
    config: attendance ? ATTENDANCE_LIVENESS_CONFIG : undefined,
  });
  const sampleGapMs = attendance ? 110 : 200;
  const identity = new FaceContinuityGuard();
  let state = session.getProgress();
  let anchored = false;
  let completedAnchors = 0;
  let previousMedia = -1;
  let sampleStart: number | null = null;
  let transferred = false;
  const samples: FaceDescriptorResult[] = [];
  const photos: Blob[] = [];
  const padFrames: Float32Array[] = [];
  let padCropFailed = false;
  const started = performance.now();
  let canvas = document.createElement('canvas');
  // Attendance: keep the calibrated open-eye frame and describe it after the
  // blink, so face recognition never stalls the camera while the student blinks.
  let openFrame: CapturedFaceFrame | null = null;
  try {
    if (attendance) await resetEyeMesh();
    while (performance.now() - started < 78_000) {
      signal.throwIfAborted();
      const mediaTimeMs = await waitForFreshFrame(video, previousMedia, signal);
      previousMedia = mediaTimeMs;
      signal.throwIfAborted();
      const frame = captureVideoFrame(video, { canvas, mediaTimeMs, maxDimension: 640 });
      let observation: FaceDescriptorResult | null = null;
      let keepFrame = false;
      try {
        if (attendance && state.status !== 'complete') {
          const scan = await scanBlinkFrame(frame);
          signal.throwIfAborted();
          if (scan.assessment.code === 'ready' && !scan.captureQuality) {
            throw new Error('Camera quality could not be measured. Please retry.');
          }
          state = session.update(scan);
          if (state.status === 'failed') throw new Error(state.prompt);
          if (!openFrame && state.status === 'challenge') {
            openFrame = frame;
            keepFrame = true;
            canvas = document.createElement('canvas');
          }
          onProgress(progress(state, scan, 0));
          if (state.status !== 'complete') continue;
          // Blink done. Anchor identity on the open-eye frames either side of it.
          for (const still of [openFrame, frame]) {
            if (!still) continue;
            try {
              const anchor = await extractSingleFaceDescriptor(still);
              try { identity.accept(anchor.descriptor); anchored = true; }
              finally { anchor.descriptor.fill(0); }
            } catch (cause) {
              // An unusable still is skipped; a different face is not.
              if (!(cause instanceof FaceModelError)) throw cause;
            }
            signal.throwIfAborted();
          }
          if (!anchored) throw new Error('Could not read your face clearly. Please retry in better light.');
          completedAnchors = state.completedSteps;
          sampleStart = performance.now();
          continue;
        }
        const sampling = state.status === 'complete';
        let boundary = false;
        const result = await scanFaceFrameWithDescriptor(frame, scan => {
          signal.throwIfAborted();
          // No challenge or sample may proceed without measured lighting,
          // contrast and detail, including on cameras that cannot read pixels.
          if (scan.assessment.code === 'ready' && !scan.captureQuality) {
            throw new Error('Camera quality could not be measured. Please retry.');
          }
          if (!sampling) {
            state = session.update(scan);
            boundary = state.status !== 'calibrating' && state.status !== 'failed' &&
              (!anchored || state.completedSteps > completedAnchors);
            return boundary;
          }
          // Post-challenge frames cannot carry a prior success through a
          // new face, an occlusion, or a long pause.
          if (scan.faces.length > 1) {
            throw new Error('Face tracking was interrupted after the challenge. Please retry.');
          }
          if (sampleStart === null || performance.now() - sampleStart > 6000) {
            throw new Error('Face sampling timed out. Try again in good lighting.');
          }
          // One weak frame is skipped, not fatal; the 6 s window still applies.
          if (scan.assessment.code !== 'ready' || scan.faces.length !== 1) return false;
          const previous = samples.at(-1);
          if (previous && frame.timestampMs - previous.timestampMs > 1800) {
            throw new Error('Camera processing was too slow for continuous samples. Please retry.');
          }
          return !previous || (frame.timestampMs - previous.timestampMs >= sampleGapMs &&
            frame.mediaTimeMs - previous.mediaTimeMs >= sampleGapMs);
        });
        observation = result.observation;
        signal.throwIfAborted();
        if (state.status === 'failed') throw new Error(state.prompt);
        if (observation) {
          identity.accept(observation.descriptor);
          // Capture the initial continuity anchor and the first accepted
          // post-challenge sample, never a frame picked by a neural score.
          if (PAD_OBSERVE && !padCropFailed &&
              ((boundary && !anchored) || (sampling && (samples.length === 0 || (attendance && samples.length === 1))))) {
            try {
              padFrames.push(makePadInput(frame.canvas, result.scan.faces[0].detection.box));
            } catch {
              padCropFailed = true;
              padFrames.forEach(p => p.fill(0));
              padFrames.length = 0;
            }
          }
          if (boundary) {
            anchored = true;
            completedAnchors = state.completedSteps;
            if (state.status === 'complete') sampleStart = performance.now();
          } else if (sampling) {
            if (includeEnrollmentPhoto) {
              // Freeze the photo from the exact frame that generated this sample.
              const photo = await encodePhoto(frame);
              signal.throwIfAborted();
              photos.push(photo);
            }
            samples.push(observation);
            observation = null; // now owned by samples
          }
        }
        onProgress(progress(state, result.scan, samples.length));
        if (samples.length === 3) {
          // Check all samples; never cherry-pick the lowest matching distance.
          const selection = selectConsistentProbeDescriptor(samples);
          selection.descriptor.fill(0);
          if (!anchored || completedAnchors !== state.totalSteps) {
            throw new Error('Challenge continuity was not established.');
          }
          let pad: PadObservation | undefined;
          if (PAD_OBSERVE) {
            onProgress({
              ...progress(state, result.scan, samples.length),
              stage: 'presentation',
              message: 'Measuring optional neural presentation output…',
            });
            pad = padCropFailed ? {status:'unavailable'} : await observePresentation(padFrames, signal);
          }
          signal.throwIfAborted();
          transferred = true;
          return { samples, enrollmentPhoto: photos[selection.selectedIndex] ?? null, pad };
        }
      } finally {
        observation?.descriptor.fill(0);
        if (!keepFrame) clearCapturedFrame(frame);
      }
    }
    throw new Error('Face capture timed out. Start a fresh attempt.');
  } finally {
    identity.clear();
    clearCapturedFrame(openFrame);
    padFrames.forEach(p => p.fill(0));
    if (!transferred) wipeObservations(samples);
    canvas.width = canvas.height = 0;
  }
}
