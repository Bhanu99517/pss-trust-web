/**
 * PSS Trust — capture quality and recognition on the existing camera pages.
 * Retains the original face-api.js 0.22.2 recognition network, 128-value
 * Float32 descriptors and the three existing /models weight manifests.
 * No dependency, schema or stored-template migration is introduced.
 * Scale/lighting/pose differences can still affect individual matches.
 * This is local capture guidance and similarity, not trusted server PAD.
 */
import {
  assessFaceFrame,
  measureCaptureQuality,
  type CaptureQuality,
  type DetectedFace,
  type FaceAssessment,
  type LivenessFrame,
  type FaceMetrics,
} from './faceLiveness.ts';
import { meshFaces } from './eyeMesh.ts';

export const FACE_MODEL_URL = '/models';
export const FACE_DESCRIPTOR_LENGTH = 128;
export const FACE_MODEL_ID = 'pss-face-128-ssd68-dlib-faceapi0222';
export const FACE_RUNTIME_VERSION = '0.22.2';

// Preserve the existing distance cutoff; require all three probes to pass.
// Tune only with consented comparisons and measured error rates.
export const DEFAULT_FACE_MATCH_THRESHOLD = 0.60;
// Detect at a deliberately lower threshold than the liveness quality gate,
// including a less clear second face. Pilot thresholds, not accuracy claims.
export const DEFAULT_DETECTION_CONFIDENCE = 0.40;
export const DEFAULT_PROBE_CONSISTENCY_THRESHOLD = 0.45;
export const DEFAULT_MAX_FRAME_DIMENSION = 720;

type FaceApi = typeof import('face-api.js');
type LibraryDetection = Awaited<ReturnType<FaceApi['detectAllFaces']>>[number];
type LibraryLandmarks = InstanceType<FaceApi['FaceLandmarks68']>;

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
  | 'enrollment-inconsistent'
  | 'probe-inconsistent';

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

/** The first run of each network compiles its GPU shaders, which can take
 * seconds on a phone. Do that on a blank image, before the student blinks. */
async function warmUp(faceapi: FaceApi): Promise<void> {
  if (typeof document === 'undefined') return;
  const blank = (width: number, height: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')?.fillRect(0, 0, width, height);
    return canvas;
  };
  try {
    const frame = blank(640, 480);
    await faceapi.detectAllFaces(frame, new faceapi.SsdMobilenetv1Options());
    await faceapi.nets.faceLandmark68Net.detectLandmarks(blank(112, 112));
    await faceapi.nets.faceRecognitionNet.computeFaceDescriptor(blank(150, 150));
  } catch {
    // Warm-up is best effort; real scans report their own errors.
  }
}

async function initializeModels(): Promise<FaceApi> {
  // Vite uses the existing browser ESM runtime. Dynamic import
  // avoids loading models during public site visits.
  const faceapi = api ?? await import('face-api.js');
  api = faceapi;

  // Let TensorFlow select an available browser backend before loading weights.
  // Do not change the backend after networks have been loaded.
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

  await warmUp(faceapi);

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
  publishStatus('loading', 'Loading the local face recognition models…');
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

// A frame issued by this module becomes invalid if its canvas is redrawn or
// cleared. Weak keys avoid retaining abandoned canvases and videos.
const currentFrames = new WeakMap<HTMLCanvasElement, CapturedFaceFrame>();
const lockedCanvases = new WeakSet<HTMLCanvasElement>();
const pendingClear = new WeakSet<HTMLCanvasElement>();
const videoHistory = new WeakMap<HTMLVideoElement, { stream: MediaProvider | null; mediaTimeMs: number }>();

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

  if (!Number.isSafeInteger(video.videoWidth) || !Number.isSafeInteger(video.videoHeight) ||
      video.videoWidth < 1 || video.videoHeight < 1) {
    throw new FaceModelError('camera-not-ready', 'Waiting for a valid camera image.');
  }

  const last = videoHistory.get(video);
  if (last && last.stream === video.srcObject && mediaTimeMs <= last.mediaTimeMs) {
    throw new FaceModelError('camera-not-ready', 'Waiting for a new decoded camera frame.');
  }

  const scale = Math.min(
    1,
    maxDimension / Math.max(video.videoWidth, video.videoHeight),
  );

  const width = Math.max(1, Math.round(video.videoWidth * scale));
  const height = Math.max(1, Math.round(video.videoHeight * scale));
  const canvas = options.canvas ?? document.createElement('canvas');
  if (lockedCanvases.has(canvas)) {
    throw new FaceModelError('inference-busy', 'The previous camera frame is still being analyzed.');
  }

  // Invalidate the prior generation even if drawing the next one fails.
  currentFrames.delete(canvas);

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
    context.filter = 'none';
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.clearRect(0, 0, width, height);
    const timestampMs = performance.now();
    context.drawImage(video, 0, 0, width, height);

    const frame = Object.freeze({ canvas, width, height, timestampMs, mediaTimeMs });
    currentFrames.set(canvas, frame);
    videoHistory.set(video, { stream: video.srcObject, mediaTimeMs });
    return frame;
  } catch (cause) {
    eraseCanvas(canvas);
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
function eraseCanvas(canvas: HTMLCanvasElement): void {
  try {
    const context = canvas.getContext('2d');
    context?.setTransform(1, 0, 0, 1, 0, 0);
    context?.clearRect(0, 0, canvas.width, canvas.height);
  } catch {
    // Best-effort only; browsers cannot promise secure memory erasure.
  }
}

export function clearCapturedFrame(frame: CapturedFaceFrame | null): void {
  // Never erase a newer frame through an obsolete frame handle.
  if (!frame || currentFrames.get(frame.canvas) !== frame) return;
  if (lockedCanvases.has(frame.canvas)) {
    pendingClear.add(frame.canvas);
    return;
  }
  currentFrames.delete(frame.canvas);
  eraseCanvas(frame.canvas);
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
  frame: CapturedFaceFrame,
  work: (faceapi: FaceApi) => Promise<T>,
): Promise<T> {
  if (inferenceBusy) {
    throw new FaceModelError(
      'inference-busy',
      'A face scan is already in progress. Wait for the next camera frame.',
    );
  }

  assertFrame(frame);
  inferenceBusy = true;
  lockedCanvases.add(frame.canvas);

  try {
    const faceapi = await loadFaceModels();
    assertFrame(frame);
    return await work(faceapi);
  } finally {
    lockedCanvases.delete(frame.canvas);
    inferenceBusy = false;
    if (pendingClear.has(frame.canvas)) {
      pendingClear.delete(frame.canvas);
      clearCapturedFrame(frame);
    }
  }
}

function assertFrame(frame: CapturedFaceFrame): void {
  if (!frame?.canvas || currentFrames.get(frame.canvas) !== frame ||
      pendingClear.has(frame.canvas) ||
      !Number.isSafeInteger(frame.width) || !Number.isSafeInteger(frame.height) ||
      frame.width < 1 || frame.height < 1 ||
      frame.width > 1920 || frame.height > 1920 ||
      frame.width !== frame.canvas.width || frame.height !== frame.canvas.height ||
      !Number.isFinite(frame.timestampMs) || frame.timestampMs < 0 ||
      !Number.isFinite(frame.mediaTimeMs) || frame.mediaTimeMs < 0) {
    throw new FaceModelError(
      'invalid-frame',
      'The camera frame is unavailable, cleared, or no longer current. Please capture another image.',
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
    eraseCanvas(crop);
    crop.width = 0;
    crop.height = 0;
  }
}

interface AlignedObservation {
  readonly scan: FaceScanResult;
  readonly landmarks: LibraryLandmarks | null;
}

function toDetection(detected: LibraryDetection, points: readonly {x: number; y: number}[] = []): DetectedFace {
  return {
    detection: {
      score: detected.score,
      box: { x: detected.box.x, y: detected.box.y,
        width: detected.box.width, height: detected.box.height },
    },
    landmarks: { positions: points.map((point) => ({ x: point.x, y: point.y })) },
  };
}

function releaseCrops(crops: HTMLCanvasElement[]): void {
  for (const canvas of crops) {
    eraseCanvas(canvas);
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Detect ALL faces first; landmark or descriptor failures must never hide a
 * second detection. Run landmarks only for the single accepted candidate.
 * Using the package's crop and shift helpers preserves raw camera coordinates.
 */
async function scanAligned(
  faceapi: FaceApi,
  frame: CapturedFaceFrame,
  options: FaceScanOptions = {},
): Promise<AlignedObservation> {
  assertFrame(frame);
  const detectorOptions = new faceapi.SsdMobilenetv1Options({
    minConfidence: confidenceOption(options.minConfidence),
    maxResults: 3,
  });

  let landmarks: LibraryLandmarks | null = null;
  let crops: HTMLCanvasElement[] = [];
  try {
    const detections = await faceapi.detectAllFaces(frame.canvas, detectorOptions);
    assertFrame(frame);
    let faces = detections.map((detected) => toDetection(detected));

    // Preserve every detection irrespective of landmark inference quality.
    // The liveness engine immediately rejects counts other than one.
    if (detections.length === 1) {
      const detection = detections[0];
      // Cheap geometry gate before allocating a face crop. An empty landmark
      // list on an unsuitable face is intentionally rejected downstream.
      const box = detection.box;
      if ([box.x, box.y, box.width, box.height, detection.score].every(Number.isFinite) &&
          box.width >= 4 && box.height >= 4 &&
          box.x >= 0 && box.y >= 0 &&
          box.x + box.width <= frame.width &&
          box.y + box.height <= frame.height &&
          detection.score >= 0.75) {
        crops = await faceapi.extractFaces(frame.canvas, [detection]);
        if (crops.length !== 1 || crops[0].width < 4 || crops[0].height < 4) {
          throw new FaceModelError('capture-quality', 'Move toward the center of the camera.');
        }
        const detected = await faceapi.nets.faceLandmark68Net.detectLandmarks(crops[0]);
        assertFrame(frame);
        if (Array.isArray(detected)) {
          throw new FaceModelError('detection-failed', 'Face landmark detection returned unexpected results.');
        }
        // This is the library's normal full-frame shifting path.
        landmarks = faceapi.extendWithFaceLandmarks({ detection }, detected).landmarks;
        faces = [toDetection(detection, landmarks.positions)];
      }
    }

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
      scan: { ...livenessFrame, assessment: assessFaceFrame(livenessFrame) },
      landmarks,
    };
  } catch (cause) {
    if (cause instanceof FaceModelError) throw cause;
    throw new FaceModelError(
      'detection-failed',
      'Face detection could not complete. Please try another camera frame.',
    );
  } finally {
    releaseCrops(crops);
  }
}

async function scanUnlocked(
  faceapi: FaceApi,
  frame: CapturedFaceFrame,
  options: FaceScanOptions = {},
): Promise<FaceScanResult> {
  return (await scanAligned(faceapi, frame, options)).scan;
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
  return withInferenceLock(frame, (faceapi) => scanUnlocked(faceapi, frame, options));
}

/** Attendance blink frames: eyelids from MediaPipe, no face-api inference. */
export function scanBlinkFrame(frame: CapturedFaceFrame): Promise<FaceScanResult> {
  return withInferenceLock(frame, async () => {
    const faces = await meshFaces(frame.canvas);
    assertFrame(frame);
    const livenessFrame: LivenessFrame = {
      faces,
      width: frame.width,
      height: frame.height,
      timestampMs: frame.timestampMs,
      mediaTimeMs: frame.mediaTimeMs,
      captureQuality: faces.length === 1 ? captureQuality(frame, faces[0]) : undefined,
    };
    return { ...livenessFrame, assessment: assessFaceFrame(livenessFrame) };
  });
}

export type FaceDescriptor = Float32Array;

/**
 * The local recognition network emits 128 floating-point values.
 * Preserve the Float32 Euclidean representation. Shape compatibility does
 * not establish interoperability with any other model or runtime version.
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
  const copy = toFaceDescriptor(value);
  try {
    return Array.from(copy);
  } finally {
    copy.fill(0);
  }
}

/**
 * Calculate the Euclidean distance for one candidate and one enrolled student.
 * This is probabilistic similarity, not a percent, liveness, or authorization.
 */
function distanceBetween(a: FaceDescriptor, b: FaceDescriptor): number {
  let total = 0;
  for (let i = 0; i < FACE_DESCRIPTOR_LENGTH; i += 1) {
    const diff = a[i] - b[i];
    total += diff * diff;
  }
  return Math.sqrt(total);
}

export function faceDescriptorDistance(candidate: unknown, enrolled: unknown): number {
  const a = toFaceDescriptor(candidate);
  let b: FaceDescriptor | null = null;
  try {
    b = toFaceDescriptor(enrolled);
    return distanceBetween(a, b);
  } finally {
    a.fill(0);
    b?.fill(0);
  }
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
  readonly timestampMs: number;
  readonly mediaTimeMs: number;
  readonly modelId: typeof FACE_MODEL_ID;
}

export function isFrontal(metrics: FaceMetrics | null): boolean {
  return metrics !== null &&
    Math.abs(metrics.yawProxy) <= 0.15 &&
    Math.abs(metrics.rollDegrees) <= 12 &&
    metrics.imageLeftEyeEAR >= 0.13 && metrics.imageLeftEyeEAR <= 0.58 &&
    metrics.imageRightEyeEAR >= 0.13 && metrics.imageRightEyeEAR <= 0.58;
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
  return withInferenceLock(frame, async (faceapi) => {
    const aligned = await scanAligned(faceapi, frame, { ...options, measureQuality: true });
    return descriptorFromAligned(faceapi, frame, aligned);
  });
}

/** Analyze one frozen frame, optionally extracting its descriptor without
 * running a second detector. The callback receives only local observations.
 * Nothing here authorizes an account or attendance entry. */
export function scanFaceFrameWithDescriptor(
  frame: CapturedFaceFrame,
  shouldCapture: (scan: FaceScanResult) => boolean,
): Promise<{ scan: FaceScanResult; observation: FaceDescriptorResult | null }> {
  return withInferenceLock(frame, async (faceapi) => {
    const aligned = await scanAligned(faceapi, frame, { measureQuality: true });
    const observation = shouldCapture(aligned.scan)
      ? await descriptorFromAligned(faceapi, frame, aligned)
      : null;
    return { scan: aligned.scan, observation };
  });
}

// Enrollment needs a clear image, not the attendance challenge's eye and yaw thresholds.
export function signupFrameReady(scan: FaceScanResult): boolean {
  return scan.faces.length === 1 && !!scan.captureQuality &&
    scan.assessment.code === 'ready' && !!scan.assessment.metrics;
}

export function scanSignupFrame(frame: CapturedFaceFrame, report: (scan: FaceScanResult) => void) {
  return withInferenceLock(frame, async faceapi => {
    const aligned = await scanAligned(faceapi, frame);
    report(aligned.scan);
    if (!signupFrameReady(aligned.scan)) return null;
    return descriptorFromAligned(faceapi, frame, aligned, true);
  });
}

async function descriptorFromAligned(
  faceapi: FaceApi, frame: CapturedFaceFrame, { scan, landmarks }: AlignedObservation,
  signup = false,
): Promise<FaceDescriptorResult> {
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

  if (!landmarks || (!signup && !isFrontal(scan.assessment.metrics))) {
    throw new FaceModelError(
      'capture-quality',
      'Look straight at the camera with both eyes naturally open.',
    );
  }

  let crops: HTMLCanvasElement[] = [];
  let raw: Float32Array | Float32Array[] | null = null;
  try {
    // Derive the dlib-aligned region from the SAME detection & landmarks
    // that passed capture assessment; never pick a different "best face".
    // This matches the original library's descriptor alignment pipeline.
    const region = landmarks.align(null, { useDlibAlignment: true });
    // Padding around a fully visible face can extend beyond a portrait camera frame.
    const alignedBox = signup ? region.clipAtImageBorders(frame.width, frame.height) : region;
    if (![alignedBox.x, alignedBox.y, alignedBox.width, alignedBox.height].every(Number.isFinite) ||
        alignedBox.width < 48 || alignedBox.height < 48 ||
        alignedBox.x < 0 || alignedBox.y < 0 ||
        alignedBox.x + alignedBox.width > frame.width ||
        alignedBox.y + alignedBox.height > frame.height) {
      throw new FaceModelError('capture-quality', 'Keep your whole face comfortably inside the camera frame.');
    }
    crops = await faceapi.extractFaces(frame.canvas, [alignedBox]);
    assertFrame(frame);
    if (crops.length !== 1 || crops[0].width < 48 || crops[0].height < 48) {
      throw new FaceModelError('capture-quality', 'The aligned face image is too small.');
    }
    raw = await faceapi.nets.faceRecognitionNet.computeFaceDescriptor(crops[0]);
    assertFrame(frame);
    if (!(raw instanceof Float32Array) || !isValidFaceDescriptor(raw)) {
      throw new FaceModelError(
        'descriptor-failed',
        'Could not obtain a valid face template. Please try again.',
      );
    }
    return {
      descriptor: toFaceDescriptor(raw),
      assessment: scan.assessment,
      timestampMs: frame.timestampMs,
      mediaTimeMs: frame.mediaTimeMs,
      modelId: FACE_MODEL_ID,
    };
  } catch (cause) {
    if (cause instanceof FaceModelError) throw cause;
    throw new FaceModelError(
      'descriptor-failed',
      'Could not extract the face template. Please try again.',
    );
  } finally {
    if (raw instanceof Float32Array) raw.fill(0);
    else if (Array.isArray(raw)) {
      for (const item of raw) if (item instanceof Float32Array) item.fill(0);
    }
    releaseCrops(crops);
  }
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

  const descriptors: FaceDescriptor[] = [];
  try {
    // Validate every slot, including sparse arrays, before comparing.
    for (const sample of samples) descriptors.push(toFaceDescriptor(sample));
    const sums = descriptors.map(() => 0);
    let largestDistance = 0;

    for (let i = 0; i < descriptors.length; i += 1) {
      for (let j = i + 1; j < descriptors.length; j += 1) {
        const distance = distanceBetween(descriptors[i], descriptors[j]);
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
  } finally {
    for (const descriptor of descriptors) descriptor.fill(0);
  }
}

export interface ProbeSelection extends EnrollmentSelection {
  readonly modelId: typeof FACE_MODEL_ID;
  readonly durationMs: number;
}

/**
 * Select a medoid from three to five consecutive distinct frontal probe
 * observations taken AFTER completing one liveness attempt. Reject inconsistent
 * descriptors instead of accepting the closest single match or averaging away
 * an outlier. The scanner must own these samples, bind them to one challenge,
 * and erase its input descriptor buffers when done.
 *
 * The timestamps only enforce local capture sequencing; they are not trusted
 * proof for a server. Without calibrated PAD and independent authorization,
 * this is capture guidance and diagnostic evidence only.
 */
export function selectConsistentProbeDescriptor(
  observations: readonly FaceDescriptorResult[],
  maxPairDistance = DEFAULT_PROBE_CONSISTENCY_THRESHOLD,
): ProbeSelection {
  if (!Array.isArray(observations) || observations.length < 3 || observations.length > 5) {
    throw new FaceModelError('probe-inconsistent', 'Capture three to five clear, fresh camera images.');
  }
  let firstTime = 0;
  let previousTime = -Infinity;
  let firstMedia = 0;
  let previousMedia = -Infinity;
  const descriptors: FaceDescriptor[] = [];
  for (const observation of observations) {
    if (!observation || observation.modelId !== FACE_MODEL_ID ||
        observation.assessment?.code !== 'ready' || observation.assessment.faceCount !== 1 ||
        !isFrontal(observation.assessment.metrics) ||
        !isValidFaceDescriptor(observation.descriptor) ||
        !Number.isFinite(observation.timestampMs) || observation.timestampMs < 0 ||
        !Number.isFinite(observation.mediaTimeMs) || observation.mediaTimeMs < 0 ||
        observation.timestampMs - previousTime < 100 ||
        observation.mediaTimeMs - previousMedia < 100 ||
        (descriptors.length > 0 &&
          (observation.timestampMs - previousTime > 1800 ||
           observation.mediaTimeMs - previousMedia > 1800))) {
      throw new FaceModelError('probe-inconsistent', 'Hold still for distinct, consecutive, clear camera images.');
    }
    if (descriptors.length === 0) {
      firstTime = observation.timestampMs;
      firstMedia = observation.mediaTimeMs;
    }
    previousTime = observation.timestampMs;
    previousMedia = observation.mediaTimeMs;
    descriptors.push(observation.descriptor);
  }

  const durationMs = previousTime - firstTime;
  const mediaDuration = previousMedia - firstMedia;
  if (durationMs > 6000 || mediaDuration > 6000) {
    throw new FaceModelError('probe-inconsistent', 'Face capture took too long. Please start a new attempt.');
  }

  try {
    return { ...selectEnrollmentDescriptor(descriptors, maxPairDistance), modelId: FACE_MODEL_ID, durationMs };
  } catch (error) {
    if (error instanceof FaceModelError && error.code === 'enrollment-inconsistent') {
      throw new FaceModelError('probe-inconsistent', 'Face appearance was inconsistent between camera images.');
    }
    throw error;
  }
}

export type FaceConsensusComparison =
  | {
      readonly valid: true;
      readonly matched: boolean;
      readonly maximumDistance: number;
      readonly sampleCount: number;
      readonly threshold: number;
    }
  | {
      readonly valid: false;
      readonly matched: false;
      readonly maximumDistance: null;
      readonly sampleCount: number;
      readonly threshold: number;
      readonly message: string;
    };

/**
 * Compare every suitable probe against ONE already-authorized enrolled
 * template. No searching against a roster, no confidence percentage, and no
 * automatic attendance decision. Require same model identifier explicitly.
 * In deployment the authoritative comparison and role scope belong server-side.
 */
export function compareFaceConsensus(
  observations: readonly FaceDescriptorResult[],
  enrolled: unknown,
  enrolledModelId: string,
  threshold = DEFAULT_FACE_MATCH_THRESHOLD,
): FaceConsensusComparison {
  if (!Number.isFinite(threshold) || threshold <= 0 || threshold > 1) {
    throw new FaceModelError('invalid-descriptor', 'Invalid comparison threshold.');
  }
  const sampleCount = Array.isArray(observations) ? observations.length : 0;
  if (enrolledModelId !== FACE_MODEL_ID || !isValidFaceDescriptor(enrolled)) {
    return { valid: false, matched: false, maximumDistance: null, sampleCount,
      threshold, message: 'The enrolled face template uses an incompatible model or is invalid.' };
  }
  let selection: ProbeSelection;
  try {
    selection = selectConsistentProbeDescriptor(observations);
  } catch (cause) {
    if (cause instanceof FaceModelError) {
      return { valid: false, matched: false, maximumDistance: null, sampleCount,
        threshold, message: cause.message };
    }
    throw cause;
  }
  try {
    let maximumDistance = 0;
    for (const observation of observations) {
      maximumDistance = Math.max(maximumDistance, faceDescriptorDistance(observation.descriptor, enrolled));
    }
    return { valid: true, matched: maximumDistance <= threshold, maximumDistance, sampleCount, threshold };
  } finally {
    selection.descriptor.fill(0);
  }
}
