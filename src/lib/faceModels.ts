/**
 * PSS Trust — shared camera and face-api.js model utilities.
 *
 * Existing dependencies and assets:
 *   face-api.js ^0.22.2
 *   public/models/ssd_mobilenetv1_model-weights_manifest.json
 *   public/models/face_landmark_68_model-weights_manifest.json
 *   public/models/face_recognition_model-weights_manifest.json
 *   (and their existing weight shards)
 *
 * Model weights are shared in memory for the lifetime of the page. This file
 * never downloads models on public page load, stores biometric information in
 * browser storage, reads the student database, or authorizes attendance.
 *
 * Active liveness is handled by faceLiveness.ts. The supplied project does
 * not include a dedicated passive anti-spoofing model or a physical depth
 * sensor. Do not treat a local descriptor match as an authentication result.
 */

import {
  assessFaceFrame,
  measureCaptureQuality,
  type CaptureQuality,
  type DetectedFace,
  type FaceAssessment,
  type LivenessFrame,
} from './faceLiveness.ts';

export const FACE_MODEL_URL = '/models';
export const FACE_DESCRIPTOR_LENGTH = 128;

// Starting value for a supervised pilot only. The old attendance code used
// 0.60. Calibrate a fixed operating threshold with real, consented test data
// before changing the production verification policy.
export const DEFAULT_FACE_MATCH_THRESHOLD = 0.55;
export const DEFAULT_DETECTION_CONFIDENCE = 0.45;
export const DEFAULT_MAX_FRAME_DIMENSION = 720;

type FaceApi = typeof import('face-api.js');

export type FaceModelName = 'detector' | 'landmarks' | 'recognition';
export type FaceModelPhase = 'idle' | 'loading' | 'ready' | 'error';

export interface FaceModelStatus {
  readonly phase: FaceModelPhase;
  readonly loadedModels: readonly FaceModelName[];
  readonly totalModels: number;
  readonly message: string;
  readonly error: string | null;
}

export type FaceModelErrorCode =
  | 'models-unavailable'
  | 'camera-not-ready'
  | 'camera-not-live'
  | 'capture-failed'
  | 'invalid-frame'
  | 'inference-busy'
  | 'detection-failed'
  | 'quality-unavailable'
  | 'no-face'
  | 'multiple-faces'
  | 'capture-quality'
  | 'descriptor-failed'
  | 'invalid-descriptor'
  | 'enrollment-inconsistent';

export class FaceModelError extends Error {
  readonly code: FaceModelErrorCode;

  constructor(code: FaceModelErrorCode, message: string) {
    super(message);
    this.name = 'FaceModelError';
    this.code = code;
  }
}

export interface FaceModelCapabilities {
  readonly faceDetection: 'available-after-loading';
  readonly landmarks: '68-point-2d';
  readonly recognition: 'one-to-one-local-comparison';
  readonly passiveAntiSpoofing: 'not-installed';
  readonly measuredDepth: 'not-available';
  readonly authorizesAttendance: false;
}

export function getFaceModelCapabilities(): FaceModelCapabilities {
  return {
    faceDetection: 'available-after-loading',
    landmarks: '68-point-2d',
    recognition: 'one-to-one-local-comparison',
    passiveAntiSpoofing: 'not-installed',
    measuredDepth: 'not-available',
    authorizesAttendance: false,
  };
}

const MODEL_NAMES: readonly FaceModelName[] = [
  'detector',
  'landmarks',
  'recognition',
];

const loadedModels = new Set<FaceModelName>();
const statusListeners = new Set<(status: FaceModelStatus) => void>();

let api: FaceApi | null = null;
let modelsPromise: Promise<FaceApi> | null = null;
let inferenceBusy = false;
let status: FaceModelStatus = {
  phase: 'idle',
  loadedModels: [],
  totalModels: MODEL_NAMES.length,
  message: 'Face models are not loaded yet.',
  error: null,
};

export function getFaceModelStatus(): FaceModelStatus {
  return {
    ...status,
    loadedModels: [...status.loadedModels],
  };
}

function publishStatus(
  phase: FaceModelPhase,
  message: string,
  error: string | null = null,
): void {
  status = {
    phase,
    loadedModels: MODEL_NAMES.filter((name) => loadedModels.has(name)),
    totalModels: MODEL_NAMES.length,
    message,
    error,
  };

  for (const listener of [...statusListeners]) {
    try {
      listener(getFaceModelStatus());
    } catch {
      // A UI subscriber must not interrupt model initialization.
    }
  }
}

/** Subscribe to model loading status. Always unsubscribe on component unmount. */
export function subscribeFaceModelStatus(
  listener: (status: FaceModelStatus) => void,
): () => void {
  statusListeners.add(listener);

  try {
    listener(getFaceModelStatus());
  } catch {
    // Ignore consumer errors; never log biometric samples or state.
  }

  return () => {
    statusListeners.delete(listener);
  };
}

interface LoadableNetwork {
  readonly isLoaded: boolean;
  loadFromUri(uri: string): Promise<unknown>;
}

async function initializeModels(): Promise<FaceApi> {
  // Dynamic import keeps TensorFlow/face-api.js out of non-camera route work.
  const faceapi = api ?? await import('face-api.js');
  api = faceapi;

  // face-api.js bundles an older TensorFlow.js runtime. Use ready() only when
  // exposed by the installed runtime rather than assuming a particular TF API.
  const tf = faceapi.tf as unknown as { ready?: () => Promise<unknown> };
  if (typeof tf?.ready === 'function') {
    await tf.ready();
  }

  const networks: ReadonlyArray<{
    name: FaceModelName;
    network: LoadableNetwork;
  }> = [
    { name: 'detector', network: faceapi.nets.ssdMobilenetv1 },
    { name: 'landmarks', network: faceapi.nets.faceLandmark68Net },
    { name: 'recognition', network: faceapi.nets.faceRecognitionNet },
  ];

  // Retain models that were successfully loaded if another download failed.
  // Wait for every download to settle before exposing a retry.
  const results = await Promise.allSettled(
    networks.map(async ({ name, network }) => {
      if (!network.isLoaded) {
        await network.loadFromUri(FACE_MODEL_URL);
      }
      if (!network.isLoaded) {
        throw new Error('Required face model did not initialize.');
      }

      loadedModels.add(name);
      publishStatus(
        'loading',
        'Preparing face models (' + loadedModels.size + '/' + MODEL_NAMES.length + ')…',
      );
    }),
  );

  if (results.some((result) => result.status === 'rejected') ||
      loadedModels.size !== MODEL_NAMES.length) {
    throw new FaceModelError(
      'models-unavailable',
      'Could not initialize all face models. Check your connection and try again.',
    );
  }

  publishStatus('ready', 'Face detection and recognition models are ready.');
  return faceapi;
}

/**
 * Load the three existing models once per page/tab.
 *
 * Concurrent callers share one in-flight promise. A rejected load is cleared
 * so the next attempt can retry. Successfully loaded networks are not fetched
 * again on navigation from registration to attendance.
 */
export function loadFaceModels(): Promise<FaceApi> {
  if (modelsPromise) {
    return modelsPromise;
  }

  // Defer initialization to a microtask. Store the promise before notifying
  // subscribers, so a listener cannot inadvertently initiate a second load.
  const pending = Promise.resolve()
    .then(initializeModels)
    .catch((cause: unknown) => {
      if (modelsPromise === pending) modelsPromise = null;

      const error = cause instanceof FaceModelError
        ? cause
        : new FaceModelError(
            'models-unavailable',
            'Unable to load the face recognition models. Please try again.',
          );

      publishStatus('error', error.message, error.message);
      throw error;
    });

  modelsPromise = pending;
  publishStatus('loading', 'Loading the existing face recognition models…');
  return pending;
}

export interface CaptureVideoOptions {
  /**
   * Reuse a caller-owned canvas if desired. Do not resize or redraw this canvas
   * until the scan/descriptor promise for the returned frame has settled.
   */
  readonly canvas?: HTMLCanvasElement;
  readonly maxDimension?: number;
  /**
   * Actual decoded media timestamp from requestVideoFrameCallback, if used.
   * Otherwise we use video.currentTime. Measured in milliseconds.
   */
  readonly mediaTimeMs?: number;
}

export interface CapturedFaceFrame {
  readonly canvas: HTMLCanvasElement;
  readonly width: number;
  readonly height: number;
  readonly timestampMs: number;
  readonly mediaTimeMs: number;
}

function isUsableLiveStream(video: HTMLVideoElement): boolean {
  // This prevents accidentally passing a media-file preview instead of the
  // camera stream. It DOES NOT prove a physical camera: virtual/injected
  // streams can also look like MediaStreams.
  const stream = video.srcObject;
  return typeof MediaStream !== 'undefined' &&
    stream instanceof MediaStream &&
    stream.getVideoTracks().some((track) =>
      track.readyState === 'live' && track.enabled && !track.muted,
    );
}

/**
 * Freeze exactly one unmirrored decoded video frame into a bounded canvas.
 * The model and all subsequent landmark measurements use this same snapshot.
 * This function does not request camera permission or take ownership of tracks.
 */
export function captureVideoFrame(
  video: HTMLVideoElement,
  options: CaptureVideoOptions = {},
): CapturedFaceFrame {
  if (!video || video.readyState < 2 ||
      !video.videoWidth || !video.videoHeight) {
    throw new FaceModelError(
      'camera-not-ready',
      'Waiting for the camera to provide an image.',
    );
  }

  if (!isUsableLiveStream(video)) {
    throw new FaceModelError(
      'camera-not-live',
      'A running camera stream is required. Please restart the camera.',
    );
  }

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_FRAME_DIMENSION;
  if (!Number.isInteger(maxDimension) || maxDimension < 240 || maxDimension > 1920) {
    throw new FaceModelError('capture-failed', 'Invalid camera capture size.');
  }

  const mediaTimeMs = options.mediaTimeMs ?? video.currentTime * 1000;
  if (!Number.isFinite(mediaTimeMs) || mediaTimeMs < 0) {
    throw new FaceModelError('camera-not-ready', 'Waiting for a fresh camera frame.');
  }

  const scale = Math.min(
    1,
    maxDimension / Math.max(video.videoWidth, video.videoHeight),
  );

  const width = Math.max(1, Math.round(video.videoWidth * scale));
  const height = Math.max(1, Math.round(video.videoHeight * scale));
  const canvas = options.canvas ?? document.createElement('canvas');

  try {
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    const context = canvas.getContext('2d', {
      willReadFrequently: true,
    });

    if (!context) {
      throw new FaceModelError(
        'capture-failed',
        'The browser could not prepare the camera image.',
      );
    }

    // Camera preview may be CSS-mirrored. The capture itself must be raw.
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
    context.clearRect(0, 0, width, height);
    const timestampMs = performance.now();
    context.drawImage(video, 0, 0, width, height);

    return { canvas, width, height, timestampMs, mediaTimeMs };
  } catch (cause) {
    if (cause instanceof FaceModelError) throw cause;
    throw new FaceModelError(
      'capture-failed',
      'Could not capture the camera image. Please try again.',
    );
  }
}

/**
 * Clear a caller-owned frame when no further comparison/upload is needed.
 * If reusing its canvas, call this only after the inference promise settles.
 * Clearing canvas pixels is best-effort memory hygiene, not secure erasure.
 */
export function clearCapturedFrame(frame: CapturedFaceFrame | null): void {
  if (!frame) return;
  try {
    const context = frame.canvas.getContext('2d');
    context?.clearRect(0, 0, frame.canvas.width, frame.canvas.height);
  } catch {
    // No reason to interrupt the UI if the browser already discarded pixels.
  }
}

export interface FaceScanOptions {
  /**
   * Lower than the liveness quality threshold so a second, less clear face
   * can still be detected and rejected. Do not use detectSingleFace for scan.
   */
  readonly minConfidence?: number;
  readonly measureQuality?: boolean;
}

export interface FaceScanResult extends LivenessFrame {
  readonly assessment: FaceAssessment;
}

/**
 * Guard model inference against overlapping loops (including React development
 * remounts). Call the scanner sequentially; if busy, skip that frame and wait
 * rather than queueing stale images in memory.
 */
async function withInferenceLock<T>(
  work: (faceapi: FaceApi) => Promise<T>,
): Promise<T> {
  if (inferenceBusy) {
    throw new FaceModelError(
      'inference-busy',
      'A face scan is already in progress. Wait for the next camera frame.',
    );
  }

  inferenceBusy = true;

  try {
    const faceapi = await loadFaceModels();
    return await work(faceapi);
  } finally {
    inferenceBusy = false;
  }
}

function assertFrame(frame: CapturedFaceFrame): void {
  if (!frame?.canvas ||
      !Number.isSafeInteger(frame.width) || !Number.isSafeInteger(frame.height) ||
      frame.width < 1 || frame.height < 1 ||
      frame.width > 1920 || frame.height > 1920 ||
      frame.width !== frame.canvas.width || frame.height !== frame.canvas.height ||
      !Number.isFinite(frame.timestampMs) || frame.timestampMs < 0 ||
      !Number.isFinite(frame.mediaTimeMs) || frame.mediaTimeMs < 0) {
    throw new FaceModelError(
      'invalid-frame',
      'The camera frame is unavailable. Please capture another image.',
    );
  }
}

function confidenceOption(confidence: number | undefined): number {
  const value = confidence ?? DEFAULT_DETECTION_CONFIDENCE;
  if (!Number.isFinite(value) || value < 0.1 || value > 0.9) {
    throw new FaceModelError('invalid-frame', 'Invalid face detection configuration.');
  }
  return value;
}

/** Calculate optional capture-quality metrics from a small crop of the face. */
function captureQuality(
  frame: CapturedFaceFrame,
  face: DetectedFace,
): CaptureQuality | undefined {
  const box = face.detection.box;

  if (![box.x, box.y, box.width, box.height].every(Number.isFinite)) {
    return undefined;
  }

  const x = Math.max(0, Math.floor(box.x));
  const y = Math.max(0, Math.floor(box.y));
  const right = Math.min(frame.width, Math.ceil(box.x + box.width));
  const bottom = Math.min(frame.height, Math.ceil(box.y + box.height));
  const width = right - x;
  const height = bottom - y;

  // The geometry quality check handles clipped/very small detections.
  if (width < 4 || height < 4) return undefined;

  const crop = document.createElement('canvas');
  crop.width = 64;
  crop.height = 64;

  try {
    const context = crop.getContext('2d', { willReadFrequently: true });
    if (!context) {
      throw new FaceModelError(
        'quality-unavailable',
        'The browser could not assess camera image quality.',
      );
    }

    context.drawImage(frame.canvas, x, y, width, height, 0, 0, 64, 64);
    const image = context.getImageData(0, 0, 64, 64);
    const quality = measureCaptureQuality(image.data, image.width, image.height);

    if (!quality) {
      throw new FaceModelError(
        'quality-unavailable',
        'Could not assess image quality. Please capture another frame.',
      );
    }
    return quality;
  } catch (cause) {
    if (cause instanceof FaceModelError) throw cause;
    throw new FaceModelError(
      'quality-unavailable',
      'Could not read the camera image quality. Please try again.',
    );
  } finally {
    // Avoid retaining the face crop after measurements.
    crop.width = 0;
    crop.height = 0;
  }
}

async function scanUnlocked(
  faceapi: FaceApi,
  frame: CapturedFaceFrame,
  options: FaceScanOptions = {},
): Promise<FaceScanResult> {
  assertFrame(frame);
  const detectorOptions = new faceapi.SsdMobilenetv1Options({
    minConfidence: confidenceOption(options.minConfidence),
    maxResults: 3,
  });

  try {
    // Landmarks only: do not compute expensive identity embeddings on each
    // video frame. Detect all available faces, not just the highest score.
    const detections = await faceapi
      .detectAllFaces(frame.canvas, detectorOptions)
      .withFaceLandmarks();

    const faces: DetectedFace[] = detections.map((detected) => ({
      detection: {
        score: detected.detection.score,
        box: {
          x: detected.detection.box.x,
          y: detected.detection.box.y,
          width: detected.detection.box.width,
          height: detected.detection.box.height,
        },
      },
      landmarks: {
        positions: detected.landmarks.positions.map((point) => ({
          x: point.x,
          y: point.y,
        })),
      },
    }));

    const quality = options.measureQuality !== false && faces.length === 1
      ? captureQuality(frame, faces[0])
      : undefined;

    const livenessFrame: LivenessFrame = {
      faces,
      width: frame.width,
      height: frame.height,
      timestampMs: frame.timestampMs,
      mediaTimeMs: frame.mediaTimeMs,
      captureQuality: quality,
    };

    return {
      ...livenessFrame,
      assessment: assessFaceFrame(livenessFrame),
    };
  } catch (cause) {
    if (cause instanceof FaceModelError) throw cause;
    throw new FaceModelError(
      'detection-failed',
      'Face detection could not complete. Please try another camera frame.',
    );
  }
}

/**
 * Scan a frozen frame and provide the observation expected by
 * FaceLivenessSession.update(). Do not save this observation or its landmarks
 * in browser storage, logs, analytics, or a public database.
 */
export function scanFaceFrame(
  frame: CapturedFaceFrame,
  options: FaceScanOptions = {},
): Promise<FaceScanResult> {
  return withInferenceLock((faceapi) => scanUnlocked(faceapi, frame, options));
}

export type FaceDescriptor = Float32Array;

/**
 * Existing face-api.js descriptors contain 128 floating-point values.
 * Do not L2-normalize, hash, or change their coordinate convention: existing
 * templates use the model's original Euclidean embedding space.
 */
export function isValidFaceDescriptor(value: unknown): value is
  number[] | Float32Array | Float64Array {
  if (
    !Array.isArray(value) &&
    !(value instanceof Float32Array) &&
    !(value instanceof Float64Array)
  ) {
    return false;
  }

  if (value.length !== FACE_DESCRIPTOR_LENGTH) return false;

  let normSquared = 0;

  for (let i = 0; i < value.length; i += 1) {
    const number = value[i];

    // Broad numerical sanity bounds only, not recognition thresholds.
    if (typeof number !== 'number' ||
        !Number.isFinite(number) ||
        Math.abs(number) > 100) {
      return false;
    }

    normSquared += number * number;
  }

  // Reject empty/all-zero and non-finite vectors.
  return Number.isFinite(normSquared) && normSquared > 1e-12;
}

export function toFaceDescriptor(value: unknown): FaceDescriptor {
  if (!isValidFaceDescriptor(value)) {
    throw new FaceModelError(
      'invalid-descriptor',
      'The face template is invalid or incompatible. Contact the administrator.',
    );
  }

  return new Float32Array(value);
}

/** Prepare the existing Supabase FLOAT8[] column format; do not persist locally. */
export function serializeFaceDescriptor(value: unknown): number[] {
  return Array.from(toFaceDescriptor(value));
}

/**
 * Calculate the Euclidean distance for one candidate and one enrolled student.
 * This is probabilistic similarity, not a percent, liveness, or authorization.
 */
export function faceDescriptorDistance(candidate: unknown, enrolled: unknown): number {
  const a = toFaceDescriptor(candidate);
  const b = toFaceDescriptor(enrolled);
  let total = 0;

  for (let i = 0; i < FACE_DESCRIPTOR_LENGTH; i += 1) {
    const diff = a[i] - b[i];
    total += diff * diff;
  }

  return Math.sqrt(total);
}

export type FaceComparisonResult =
  | {
      readonly valid: true;
      readonly matched: boolean;
      readonly distance: number;
      readonly threshold: number;
    }
  | {
      readonly valid: false;
      readonly matched: false;
      readonly distance: null;
      readonly threshold: number;
      readonly message: string;
    };

export function compareFaceDescriptors(
  candidate: unknown,
  enrolled: unknown,
  threshold: number = DEFAULT_FACE_MATCH_THRESHOLD,
): FaceComparisonResult {
  if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 1) {
    throw new FaceModelError('invalid-descriptor', 'Invalid comparison threshold.');
  }

  if (!isValidFaceDescriptor(candidate) || !isValidFaceDescriptor(enrolled)) {
    return {
      valid: false,
      matched: false,
      distance: null,
      threshold,
      message: 'One or both face templates are invalid.',
    };
  }

  const distance = faceDescriptorDistance(candidate, enrolled);

  return {
    valid: true,
    matched: distance <= threshold,
    distance,
    threshold,
  };
}

export interface FaceDescriptorResult {
  readonly descriptor: FaceDescriptor;
  readonly assessment: FaceAssessment;
}

/**
 * Extract one descriptor from a fresh, suitable, frozen frame.
 * Call this only when the capture workflow has completed the active challenge
 * and the student is looking straight ahead. First check all detected faces;
 * do not generate descriptors when more than one face is visible.
 *
 * The final result remains untrusted client data. Server-side identity binding,
 * independent verification and authorization are still required.
 */
export function extractSingleFaceDescriptor(
  frame: CapturedFaceFrame,
  options: FaceScanOptions = {},
): Promise<FaceDescriptorResult> {
  return withInferenceLock(async (faceapi) => {
    const scan = await scanUnlocked(faceapi, frame, {
      ...options,
      measureQuality: true,
    });

    if (scan.faces.length === 0) {
      throw new FaceModelError('no-face', 'No face was detected.');
    }
    if (scan.faces.length !== 1) {
      throw new FaceModelError(
        'multiple-faces',
        'Only one face may be visible during face capture.',
      );
    }
    if (scan.assessment.code !== 'ready' || !scan.assessment.metrics) {
      throw new FaceModelError('capture-quality', scan.assessment.message);
    }

    const metrics = scan.assessment.metrics;
    if (Math.abs(metrics.yawProxy) > 0.20 ||
        Math.abs(metrics.rollDegrees) > 15 ||
        metrics.imageLeftEyeEAR < 0.13 ||
        metrics.imageRightEyeEAR < 0.13) {
      throw new FaceModelError(
        'capture-quality',
        'Look straight at the camera with both eyes naturally open.',
      );
    }

    const detectorOptions = new faceapi.SsdMobilenetv1Options({
      minConfidence: confidenceOption(options.minConfidence),
      maxResults: 3,
    });

    try {
      // Use the documented face-api.js aligned landmark/descriptor pipeline.
      // The same canvas was checked above; scanFrame never operates on a
      // changing HTMLVideoElement. Caller must not reuse that canvas yet.
      const result = await faceapi
        .detectSingleFace(frame.canvas, detectorOptions)
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!result || !isValidFaceDescriptor(result.descriptor)) {
        throw new FaceModelError(
          'descriptor-failed',
          'Could not obtain a valid face template. Please try again.',
        );
      }

      return {
        descriptor: toFaceDescriptor(result.descriptor),
        assessment: scan.assessment,
      };
    } catch (cause) {
      if (cause instanceof FaceModelError) throw cause;
      throw new FaceModelError(
        'descriptor-failed',
        'Could not extract the face template. Please try again.',
      );
    }
  });
}

export interface EnrollmentSelection {
  readonly descriptor: FaceDescriptor;
  readonly selectedIndex: number;
  readonly sampleCount: number;
  readonly maximumPairDistance: number;
}

/**
 * Optional enrollment helper for three to five independently captured,
 * suitable frontal samples of the same consenting student.
 *
 * Reject inconsistent samples rather than silently averaging different
 * identities. Select the most central observed sample (medoid), preserving
 * compatibility with the existing single 128-value template. This does not
 * establish that all samples belong to a live or authorized student.
 */
export function selectEnrollmentDescriptor(
  samples: readonly unknown[],
  maxPairDistance: number = DEFAULT_FACE_MATCH_THRESHOLD,
): EnrollmentSelection {
  if (!Array.isArray(samples) || samples.length < 3 || samples.length > 5) {
    throw new FaceModelError(
      'invalid-descriptor',
      'Enrollment requires three to five suitable face samples.',
    );
  }
  if (!Number.isFinite(maxPairDistance) || maxPairDistance <= 0 ||
      maxPairDistance > 1) {
    throw new FaceModelError(
      'invalid-descriptor',
      'Invalid enrollment consistency threshold.',
    );
  }

  const descriptors = samples.map(toFaceDescriptor);
  const sums = descriptors.map(() => 0);
  let largestDistance = 0;

  for (let i = 0; i < descriptors.length; i += 1) {
    for (let j = i + 1; j < descriptors.length; j += 1) {
      const distance = faceDescriptorDistance(descriptors[i], descriptors[j]);

      if (distance > maxPairDistance) {
        throw new FaceModelError(
          'enrollment-inconsistent',
          'The face samples are inconsistent. Please capture them again.',
        );
      }

      sums[i] += distance;
      sums[j] += distance;
      largestDistance = Math.max(largestDistance, distance);
    }
  }

  let selectedIndex = 0;
  for (let i = 1; i < sums.length; i += 1) {
    if (sums[i] < sums[selectedIndex]) selectedIndex = i;
  }

  return {
    descriptor: new Float32Array(descriptors[selectedIndex]),
    selectedIndex,
    sampleCount: descriptors.length,
    maximumPairDistance: largestDistance,
  };
}
