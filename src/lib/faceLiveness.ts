/**
 * PSS Trust — active face-liveness challenge engine.
 *
 * Dependency-free TypeScript; works with any detector adapted to the
 * conventional 68-point topology used by the existing scanner. No paid
 * services, API keys, image uploads, or network calls. Pass actual fresh
 * camera observations in the original, unmirrored image coordinates.
 *
 * Improvements: dual-clock evidence holds, face-geometry continuity,
 * bounded luminance/clipping checks, individualized eye calibration,
 * bilateral blink timing and corroborated forward/return scale changes.
 * No identity matching is performed here.
 *
 * This is a client-side capture-quality and challenge component, NOT an
 * independently evaluated presentation-attack detection (PAD) model. It does
 * not authenticate a person, prove physical depth, or authorize attendance.
 * Completion must not be trusted as a security decision by the backend.
 *
 * Thresholds are starting values for a pilot, not certified operating points.
 * Validate on supported phones, lighting conditions and consenting students.
 */

export type LivenessChallenge =
  | 'blink'
  | 'turn-left'
  | 'turn-right'
  | 'move-closer';

export type LivenessStatus =
  | 'calibrating'
  | 'challenge'
  | 'complete'
  | 'failed';

export type ChallengePhase = 'prepare' | 'action' | 'return';

export type FaceQualityCode =
  | 'ready'
  | 'no-face'
  | 'multiple-faces'
  | 'low-confidence'
  | 'too-small'
  | 'too-close'
  | 'off-center'
  | 'face-clipped'
  | 'tilted'
  | 'invalid-frame'
  | 'invalid-landmarks'
  | 'low-light'
  | 'overexposed'
  | 'low-detail'
  | 'stale-frame';

export type LivenessFailure =
  | 'session-timeout'
  | 'challenge-timeout'
  | 'multiple-faces'
  | 'tracking-lost'
  | 'camera-restarted'
  | 'invalid-frame';

export interface LandmarkPoint {
  readonly x: number;
  readonly y: number;
}

export interface FaceBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Structurally compatible with face-api.js face + landmark results. */
export interface DetectedFace {
  readonly detection: {
    readonly score: number;
    readonly box: FaceBox;
  };
  readonly landmarks: {
    readonly positions: readonly LandmarkPoint[];
  };
}

/** Optional exposure/detail hints, measured from a cropped face image. */
export interface CaptureQuality {
  readonly meanLuminance: number; // 0–255
  readonly contrast: number; // standard deviation of luminance, in 0–255 units
  readonly edgeDetail: number; // mean sampled neighbour difference
  /** Optional fraction of sampled luminance values near black/white (0–1). */
  readonly darkFraction?: number;
  readonly brightFraction?: number;
}

export interface LivenessFrame {
  readonly faces: readonly DetectedFace[];
  /** Width and height of the UNMIRRORED input delivered to the face detector. */
  readonly width: number;
  readonly height: number;
  /** Monotonic time (performance.now()), not wall-clock time. */
  readonly timestampMs: number;
  /**
   * Optional actual media timestamp (for example video.currentTime * 1000).
   * When provided, the same decoded video frame cannot advance the challenge.
   * For production integration, always supply this from the camera pipeline.
   */
  readonly mediaTimeMs?: number;
  readonly captureQuality?: CaptureQuality;
}

export interface FaceMetrics {
  readonly detectorConfidence: number;
  /** EAR for the eye on the left/right of the raw camera image, respectively. */
  readonly imageLeftEyeEAR: number;
  readonly imageRightEyeEAR: number;
  readonly averageEAR: number;
  /** Nose displacement along the eye axis, divided by inter-eye distance. */
  readonly yawProxy: number;
  readonly rollDegrees: number;
  /** Inter-eye distance divided by full frame width. Not physical depth. */
  readonly relativeFaceScale: number;
  readonly faceWidthRatio: number;
  readonly faceHeightRatio: number;
  readonly centerX: number;
  readonly centerY: number;
}

export interface FaceAssessment {
  readonly code: FaceQualityCode;
  readonly message: string;
  readonly faceCount: number;
  readonly metrics: FaceMetrics | null;
}

export interface LivenessProgress {
  readonly status: LivenessStatus;
  readonly phase: ChallengePhase | 'calibration' | 'finished';
  /** Reveals only the current challenge, after the neutral preparation pose. */
  readonly currentChallenge: LivenessChallenge | null;
  readonly step: number;
  readonly totalSteps: number;
  readonly completedSteps: number;
  readonly completedChallenges: readonly LivenessChallenge[];
  /** Fraction of challenge steps finished, NOT a biometric probability. */
  readonly progress: number;
  readonly prompt: string;
  readonly assessment: FaceAssessment;
  readonly elapsedMs: number;
  readonly remainingMs: number;
  readonly failure: LivenessFailure | null;
}

export interface LivenessConfig {
  readonly minDetectionConfidence: number;
  readonly minFaceWidthRatio: number;
  readonly maxFaceWidthRatio: number;
  readonly minFacePixels: number;
  readonly maxCenterOffset: number;
  readonly maxRollDegrees: number;
  readonly minMeanLuminance: number;
  readonly maxMeanLuminance: number;
  readonly minContrast: number;
  readonly minEdgeDetail: number;
  readonly calibrationSamples: number;
  readonly calibrationHoldMs: number;
  readonly minOpenEAR: number;
  readonly maxOpenEAR: number;
  readonly blinkClosedRatio: number;
  readonly blinkReopenRatio: number;
  readonly blinkHoldMs: number;
  /** When set, one frame with both eyes this far closed, followed by reopening
   * within MAX_QUICK_BLINK_MS, is a blink. Needs accurate eyelid points. */
  readonly quickBlinkRatio?: number;
  readonly maxEyeClosureMs: number;
  readonly neutralYawTolerance: number;
  readonly turnYawDelta: number;
  readonly closerScaleRatio: number;
  readonly neutralScaleTolerance: number;
  readonly neutralHoldMs: number;
  readonly actionHoldMs: number;
  readonly sessionTimeoutMs: number;
  readonly challengeTimeoutMs: number;
  readonly maxTrackingLossMs: number;
  readonly maxFrameGapMs: number;
}

export const DEFAULT_LIVENESS_CONFIG: LivenessConfig = Object.freeze({
  minDetectionConfidence: 0.75,
  minFaceWidthRatio: 0.19,
  maxFaceWidthRatio: 0.84,
  minFacePixels: 80,
  maxCenterOffset: 0.27,
  maxRollDegrees: 26,
  minMeanLuminance: 25,
  maxMeanLuminance: 239,
  minContrast: 7,
  minEdgeDetail: 1.6,
  calibrationSamples: 4,
  calibrationHoldMs: 350,
  minOpenEAR: 0.13,
  maxOpenEAR: 0.58,
  blinkClosedRatio: 0.67,
  blinkReopenRatio: 0.83,
  blinkHoldMs: 90,
  maxEyeClosureMs: 2400,
  neutralYawTolerance: 0.09,
  turnYawDelta: 0.13,
  closerScaleRatio: 1.18,
  neutralScaleTolerance: 0.13,
  neutralHoldMs: 180,
  actionHoldMs: 180,
  sessionTimeoutMs: 65_000,
  challengeTimeoutMs: 14_000,
  maxTrackingLossMs: 1800,
  maxFrameGapMs: 1800,
});

/** Daily attendance only, for MediaPipe eyelid points. */
export const ATTENDANCE_LIVENESS_CONFIG: Partial<LivenessConfig> = Object.freeze({
  calibrationHoldMs: 250,
  neutralHoldMs: 120,
  quickBlinkRatio: 0.6,
});

export interface LivenessOptions {
  /**
   * Use a fresh, authenticated, server-issued plan when integrated with a
   * verifier. Omit for local UX development with a cryptographically sampled
   * random plan. A local plan alone does not secure a transaction.
   */
  readonly challenges?: readonly LivenessChallenge[];
  /** Only attendance may use an explicit one-blink plan. */
  readonly attendance?: boolean;
  readonly config?: Partial<LivenessConfig>;
}

const QUALITY_PROMPTS: Record<FaceQualityCode, string> = {
  ready: 'Face positioned correctly.',
  'no-face': 'Position your face inside the camera guide.',
  'multiple-faces': 'Only one person may be visible. Start a new attempt.',
  'low-confidence': 'Look toward the camera with your face clearly visible.',
  'too-small': 'Move a little closer to the camera.',
  'too-close': 'Move a little farther away.',
  'off-center': 'Move your face toward the center of the guide.',
  'face-clipped': 'Keep your entire face inside the camera frame.',
  tilted: 'Keep your head upright.',
  'invalid-frame': 'Waiting for a valid camera frame.',
  'invalid-landmarks': 'Keep your eyes and nose clearly visible.',
  'low-light': 'Use better, even lighting in front of your face.',
  overexposed: 'Avoid strong light directly on your face.',
  'low-detail': 'Hold still and clean the camera lens if necessary.',
  'stale-frame': 'Waiting for a new camera frame.',
};

const FAILURE_PROMPTS: Record<LivenessFailure, string> = {
  'session-timeout': 'The capture session expired. Please start a new attempt.',
  'challenge-timeout': 'The current challenge expired. Please start again.',
  'multiple-faces': 'More than one face was detected. Please start again alone.',
  'tracking-lost': 'The camera lost a clear view of your face. Please start again.',
  'camera-restarted': 'The camera stream changed. Please start again.',
  'invalid-frame': 'The camera returned an invalid frame. Please start again.',
};

const ACTION_PROMPTS: Record<LivenessChallenge, string> = {
  blink: 'Blink slowly once.',
  'turn-left': 'Turn slightly to your left.',
  'turn-right': 'Turn slightly to your right.',
  'move-closer': 'Move your face a little closer to the camera.',
};

const RETURN_PROMPTS: Record<LivenessChallenge, string> = {
  blink: 'Open your eyes and look ahead.',
  'turn-left': 'Look straight ahead.',
  'turn-right': 'Look straight ahead.',
  'move-closer': 'Return to your original distance and look straight ahead.',
};

// Conservative pilot settings. These are capture heuristics, not biometric
// operating points. Tune only with representative, consented device testing.
const MAX_EVIDENCE_GAP_MS = 1000;
const MAX_QUICK_BLINK_MS = 800;
const MAX_CENTER_JUMP = 0.24;
const MAX_ADJACENT_SCALE_RATIO = 1.65;
const MAX_DARK_FRACTION = 0.65;
const MAX_BRIGHT_FRACTION = 0.50;

const ALL_CHALLENGES: readonly LivenessChallenge[] = [
  'blink',
  'turn-left',
  'turn-right',
  'move-closer',
];

function distance(a: LandmarkPoint, b: LandmarkPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function meanPoint(points: readonly LandmarkPoint[]): LandmarkPoint {
  return {
    x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
  };
}

function median(numbers: readonly number[]): number {
  const sorted = [...numbers].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Eye aspect ratio for six conventional 68-landmark eye points:
 * mean of the two vertical distances divided by horizontal eye width.
 */
export function eyeAspectRatio(eye: readonly LandmarkPoint[]): number | null {
  if (!Array.isArray(eye) || eye.length !== 6 ||
      Array.from(eye).some((p) => !p || !Number.isFinite(p.x) || !Number.isFinite(p.y))) {
    return null;
  }

  const horizontal = distance(eye[0], eye[3]);
  if (horizontal < 2) return null;
  const vertical = distance(eye[1], eye[5]) + distance(eye[2], eye[4]);
  const ratio = vertical / (2 * horizontal);
  return Number.isFinite(ratio) ? ratio : null;
}

/**
 * Optional inexpensive image-quality measurement.
 * Supply RGBA pixels of a FACE CROP, not the full scene. A caller can downsample
 * the crop to a small canvas. This is guidance only, not an anti-spoof model.
 * No pixels are stored by this function.
 */
export function measureCaptureQuality(
  rgba: ArrayLike<number>,
  width: number,
  height: number,
): CaptureQuality | null {
  if (
    !Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
    width < 4 || height < 4 ||
    !Number.isSafeInteger(width * height * 4) ||
    !rgba || rgba.length < width * height * 4
  ) {
    return null;
  }

  // At most roughly 64 x 64 observations, even for a large camera crop.
  const stride = Math.max(1, Math.ceil(Math.max(width, height) / 64));
  let sum = 0;
  let sumSquared = 0;
  let count = 0;
  let edges = 0;
  let edgeCount = 0;
  let dark = 0;
  let bright = 0;

  const luma = (x: number, y: number): number => {
    const offset = (y * width + x) * 4;
    const r = rgba[offset];
    const g = rgba[offset + 1];
    const b = rgba[offset + 2];
    if (![r, g, b].every((v) => Number.isFinite(v) && v >= 0 && v <= 255)) {
      return NaN;
    }
    return r * 0.2126 + g * 0.7152 + b * 0.0722;
  };

  for (let y = 0; y < height; y += stride) {
    for (let x = 0; x < width; x += stride) {
      const value = luma(x, y);
      if (!Number.isFinite(value) || value < 0 || value > 255) return null;
      sum += value;
      sumSquared += value * value;
      count += 1;
      if (value <= 12) dark += 1;
      if (value >= 250) bright += 1;

      if (x >= stride) {
        edges += Math.abs(value - luma(x - stride, y));
        edgeCount += 1;
      }
      if (y >= stride) {
        edges += Math.abs(value - luma(x, y - stride));
        edgeCount += 1;
      }
    }
  }

  const meanLuminance = sum / count;
  return {
    meanLuminance,
    contrast: Math.sqrt(Math.max(0, sumSquared / count - meanLuminance ** 2)),
    edgeDetail: edgeCount ? edges / edgeCount : 0,
    darkFraction: dark / count,
    brightFraction: bright / count,
  };
}

function assessment(
  code: FaceQualityCode,
  count: number,
  metrics: FaceMetrics | null = null,
): FaceAssessment {
  return { code, message: QUALITY_PROMPTS[code], faceCount: count, metrics };
}

/**
 * Validate one detection and derive scale-normalized 2D landmark signals.
 * No identity descriptors are collected or retained here.
 */
export function assessFaceFrame(
  frame: LivenessFrame,
  config: LivenessConfig = DEFAULT_LIVENESS_CONFIG,
): FaceAssessment {
  const count = Array.isArray(frame.faces) ? frame.faces.length : 0;

  if (
    !Array.isArray(frame.faces) ||
    !Number.isSafeInteger(frame.width) || !Number.isSafeInteger(frame.height) ||
    frame.width < 1 || frame.height < 1
  ) {
    return assessment('invalid-frame', count);
  }

  if (count === 0) return assessment('no-face', count);
  if (count !== 1) return assessment('multiple-faces', count);

  const face = frame.faces[0];
  const score = face?.detection?.score;
  const box = face?.detection?.box;
  if (!Number.isFinite(score) || score < 0 || score > 1 || !box) {
    return assessment('invalid-frame', count);
  }
  if (score < config.minDetectionConfidence) {
    return assessment('low-confidence', count);
  }
  if (![box.x, box.y, box.width, box.height].every(Number.isFinite) ||
      box.width <= 0 || box.height <= 0) {
    return assessment('invalid-frame', count);
  }

  const widthRatio = box.width / frame.width;
  const heightRatio = box.height / frame.height;
  const centerX = (box.x + box.width / 2) / frame.width;
  const centerY = (box.y + box.height / 2) / frame.height;

  if (widthRatio < config.minFaceWidthRatio || box.width < config.minFacePixels) {
    return assessment('too-small', count);
  }
  if (widthRatio > config.maxFaceWidthRatio || heightRatio > 0.94) {
    return assessment('too-close', count);
  }
  if (Math.abs(centerX - 0.5) > config.maxCenterOffset ||
      Math.abs(centerY - 0.5) > config.maxCenterOffset) {
    return assessment('off-center', count);
  }
  if (box.x < 0 || box.y < 0 ||
      box.x + box.width > frame.width || box.y + box.height > frame.height) {
    return assessment('face-clipped', count);
  }

  const points = face.landmarks?.positions;
  if (!Array.isArray(points) || points.length !== 68 ||
      Array.from(points).some((p) => !p || !Number.isFinite(p.x) || !Number.isFinite(p.y) ||
        p.x < 0 || p.x > frame.width || p.y < 0 || p.y > frame.height ||
        // A detector box can be tighter than the landmarks; allow generous
        // padding, but reject unrelated/out-of-frame landmark coordinates.
        p.x < box.x - box.width * 0.20 ||
        p.x > box.x + box.width * 1.20 ||
        p.y < box.y - box.height * 0.20 ||
        p.y > box.y + box.height * 1.20)) {
    return assessment('invalid-landmarks', count);
  }

  // Use the conventional 68-point topology, not ambiguous anatomical eye names.
  const eyeA = points.slice(36, 42);
  const eyeB = points.slice(42, 48);
  const aCenter = meanPoint(eyeA);
  const bCenter = meanPoint(eyeB);
  const aEAR = eyeAspectRatio(eyeA);
  const bEAR = eyeAspectRatio(eyeB);

  if (aEAR === null || bEAR === null || aEAR > 1 || bEAR > 1) {
    return assessment('invalid-landmarks', count);
  }

  // Sort by raw image x so the calculation is independent of eye-getter naming.
  const aIsImageLeft = aCenter.x <= bCenter.x;
  const left = aIsImageLeft ? aCenter : bCenter;
  const right = aIsImageLeft ? bCenter : aCenter;
  const interEye = distance(left, right);
  if (interEye < 18 || interEye < box.width * 0.12 || interEye > box.width * 0.85) {
    return assessment('invalid-landmarks', count);
  }

  const eyeAxisX = (right.x - left.x) / interEye;
  const eyeAxisY = (right.y - left.y) / interEye;
  const eyeMid = { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
  const noseTip = points[30];
  const noseAlongEyeAxis = (
    (noseTip.x - eyeMid.x) * eyeAxisX +
    (noseTip.y - eyeMid.y) * eyeAxisY
  );

  // In a plausible upright face the nose lies below the eye axis. This
  // catches grossly invalid, swapped or misaligned landmark observations.
  const noseBelowEyes = (-(noseTip.x - eyeMid.x) * eyeAxisY +
    (noseTip.y - eyeMid.y) * eyeAxisX) / interEye;
  if (noseBelowEyes < 0.10 || noseBelowEyes > 1.8 ||
      Math.abs(noseAlongEyeAxis / interEye) > 0.85) {
    return assessment('invalid-landmarks', count);
  }

  const metrics: FaceMetrics = {
    detectorConfidence: score,
    imageLeftEyeEAR: aIsImageLeft ? aEAR : bEAR,
    imageRightEyeEAR: aIsImageLeft ? bEAR : aEAR,
    averageEAR: (aEAR + bEAR) / 2,
    yawProxy: noseAlongEyeAxis / interEye,
    rollDegrees: Math.atan2(right.y - left.y, right.x - left.x) * 180 / Math.PI,
    relativeFaceScale: interEye / frame.width,
    faceWidthRatio: widthRatio,
    faceHeightRatio: heightRatio,
    centerX,
    centerY,
  };

  if (Math.abs(metrics.rollDegrees) > config.maxRollDegrees) {
    return assessment('tilted', count, metrics);
  }

  const quality = frame.captureQuality;
  if (quality) {
    if (![quality.meanLuminance, quality.contrast, quality.edgeDetail].every(Number.isFinite) ||
        quality.meanLuminance < 0 || quality.meanLuminance > 255 ||
        quality.contrast < 0 || quality.edgeDetail < 0 ||
        [quality.darkFraction, quality.brightFraction].some((v) =>
          v !== undefined && (!Number.isFinite(v) || v < 0 || v > 1)) ||
        (quality.darkFraction ?? 0) + (quality.brightFraction ?? 0) > 1.000001) {
      return assessment('invalid-frame', count, metrics);
    }
    if (quality.meanLuminance < config.minMeanLuminance ||
        (quality.darkFraction ?? 0) >= MAX_DARK_FRACTION) {
      return assessment('low-light', count, metrics);
    }
    if (quality.meanLuminance > config.maxMeanLuminance ||
        (quality.brightFraction ?? 0) >= MAX_BRIGHT_FRACTION) {
      return assessment('overexposed', count, metrics);
    }
    if (quality.contrast < config.minContrast || quality.edgeDetail < config.minEdgeDetail) {
      return assessment('low-detail', count, metrics);
    }
  }

  return assessment('ready', count, metrics);
}

/** Cryptographically sampled integer. No Math.random fallback. */
function secureRandomInt(maxExclusive: number): number {
  const webCrypto = globalThis.crypto;
  if (!webCrypto?.getRandomValues) {
    throw new Error('A secure random source is required for liveness challenges.');
  }
  const range = 0x100000000;
  const limit = range - (range % maxExclusive);
  const buffer = new Uint32Array(1);
  do {
    webCrypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % maxExclusive;
}

/**
 * Default plan: blink + one randomized turn + move closer, shuffled.
 * Deliberately keep prompts sequential: do not display the future plan in UI.
 */
export function createRandomChallengePlan(): LivenessChallenge[] {
  const plan: LivenessChallenge[] = [
    'blink',
    secureRandomInt(2) === 0 ? 'turn-left' : 'turn-right',
    'move-closer',
  ];
  for (let i = plan.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(i + 1);
    [plan[i], plan[j]] = [plan[j], plan[i]];
  }
  return plan;
}

function validatePlan(plan: readonly LivenessChallenge[], attendance = false): LivenessChallenge[] {
  if (attendance && Array.isArray(plan) && plan.length === 1 && plan[0] === 'blink') {
    return ['blink'];
  }
  if (
    !Array.isArray(plan) || plan.length < 2 || plan.length > 5 ||
    Array.from(plan).some((item) => !ALL_CHALLENGES.includes(item)) ||
    !plan.includes('blink') ||
    !plan.some((item) => item === 'turn-left' || item === 'turn-right')
  ) {
    throw new Error('Liveness requires a valid plan with a blink and a head-turn challenge.');
  }
  return [...plan];
}

function buildConfig(partial?: Partial<LivenessConfig>): LivenessConfig {
  const config = { ...DEFAULT_LIVENESS_CONFIG, ...partial };
  if (Object.values(config).some((value) => !Number.isFinite(value) || value <= 0) ||
      config.minDetectionConfidence > 1 ||
      config.minFaceWidthRatio >= config.maxFaceWidthRatio ||
      config.maxFaceWidthRatio >= 1 ||
      config.maxCenterOffset >= 0.5 ||
      config.maxRollDegrees >= 90 ||
      config.minMeanLuminance >= config.maxMeanLuminance ||
      config.maxMeanLuminance > 255 ||
      !Number.isSafeInteger(config.calibrationSamples) ||
      config.calibrationSamples < 3 ||
      config.calibrationSamples > 20 ||
      config.minOpenEAR >= config.maxOpenEAR ||
      config.maxOpenEAR > 1 ||
      config.blinkClosedRatio >= config.blinkReopenRatio ||
      config.blinkReopenRatio >= 1 ||
      config.blinkHoldMs >= config.maxEyeClosureMs ||
      config.neutralYawTolerance >= config.turnYawDelta ||
      config.closerScaleRatio <= 1 + config.neutralScaleTolerance ||
      config.maxFrameGapMs >= config.challengeTimeoutMs ||
      config.maxTrackingLossMs >= config.challengeTimeoutMs ||
      config.challengeTimeoutMs >= config.sessionTimeoutMs) {
    throw new Error('Invalid liveness thresholds or timing configuration.');
  }
  return Object.freeze(config);
}

interface Baseline {
  readonly leftEAR: number;
  readonly rightEAR: number;
  readonly yaw: number;
  readonly scale: number;
  readonly widthRatio: number;
  readonly heightRatio: number;
}

function relativePose(metrics: FaceMetrics, base: Baseline, cfg: LivenessConfig) {
  const yawDelta = metrics.yawProxy - base.yaw;
  const scaleRatio = metrics.relativeFaceScale / base.scale;
  const neutralYaw = Math.abs(yawDelta) <= cfg.neutralYawTolerance;
  const boxWidthRatio = metrics.faceWidthRatio / base.widthRatio;
  const boxHeightRatio = metrics.faceHeightRatio / base.heightRatio;
  const boxTolerance = Math.max(0.20, cfg.neutralScaleTolerance * 1.5);
  const neutralScale = Math.abs(scaleRatio - 1) <= cfg.neutralScaleTolerance &&
    Math.abs(boxWidthRatio - 1) <= boxTolerance &&
    Math.abs(boxHeightRatio - 1) <= boxTolerance;
  const eyesOpen =
    metrics.imageLeftEyeEAR >= base.leftEAR * cfg.blinkReopenRatio &&
    metrics.imageRightEyeEAR >= base.rightEAR * cfg.blinkReopenRatio;
  const eyesClosed =
    metrics.imageLeftEyeEAR <= base.leftEAR * cfg.blinkClosedRatio &&
    metrics.imageRightEyeEAR <= base.rightEAR * cfg.blinkClosedRatio;
  const neutral = neutralYaw && neutralScale && eyesOpen &&
    Math.abs(metrics.rollDegrees) <= Math.min(15, cfg.maxRollDegrees);
  return { yawDelta, scaleRatio, neutralYaw, boxWidthRatio, boxHeightRatio, neutralScale, eyesOpen, eyesClosed, neutral };
}

// Attendance-only timing. A phone can process fewer frames than its camera
// delivers. A short blink needs a distinct open → deep dip → open sequence,
// with both eyes moving together and a steady face on BOTH sides of the dip.
function steadyEyes(a: FaceMetrics, b: FaceMetrics) {
  return Math.hypot(a.centerX - b.centerX, a.centerY - b.centerY) <= 0.05 &&
    Math.abs(a.yawProxy - b.yawProxy) <= 0.06 &&
    Math.abs(a.rollDegrees - b.rollDegrees) <= 6 &&
    Math.abs(a.relativeFaceScale / b.relativeFaceScale - 1) <= 0.09;
}

function fullyOpen(m: FaceMetrics, base: Baseline) {
  return m.imageLeftEyeEAR >= base.leftEAR * 0.90 && m.imageRightEyeEAR >= base.rightEAR * 0.90;
}

interface CalibrationSample {
  readonly metrics: FaceMetrics;
  readonly time: number;
  readonly mediaTime: number | null;
}

/**
 * Stateful challenge session: calibrate → prepare → action → neutral return.
 * The same class can be used for new enrollment and one-to-one attendance UX.
 * It never writes to Supabase, marks attendance, or stores images/descriptors.
 */
export class FaceLivenessSession {
  private readonly config: LivenessConfig;
  private readonly plan: readonly LivenessChallenge[];
  private status: LivenessStatus = 'calibrating';
  private phase: ChallengePhase = 'prepare';
  private index = 0;
  private completed: LivenessChallenge[] = [];
  private failure: LivenessFailure | null = null;
  private baseline: Baseline | null = null;
  private samples: CalibrationSample[] = [];
  private startAt: number | null = null;
  private stepAt: number | null = null;
  private lastAt: number | null = null;
  private lastMediaAt: number | null = null;
  private lastValidAt: number | null = null;
  private lastReadyMetrics: FaceMetrics | null = null;
  private frameDimensions: { width: number; height: number } | null = null;
  private usesMediaClock: boolean | null = null;
  private holdSince: number | null = null;
  private holdMediaSince: number | null = null;
  private holdCount = 0;
  private actionAt: number | null = null;
  private blinkDip = false;
  private quickDipAt: number | null = null;
  private latestAssessment: FaceAssessment = assessment('no-face', 0);
  private prompt = 'Look straight at the camera with your eyes open.';

  constructor(options: LivenessOptions = {}) {
    this.config = buildConfig(options.config);
    this.plan = Object.freeze(
      validatePlan(options.challenges ?? createRandomChallengePlan(), options.attendance),
    );
  }

  /** Snapshot for the UI; callers cannot mutate internal challenge state. */
  getProgress(): LivenessProgress {
    const now = this.lastAt ?? this.startAt ?? 0;
    const elapsed = this.startAt === null ? 0 : Math.max(0, now - this.startAt);
    const sessionRemaining = Math.max(0, this.config.sessionTimeoutMs - elapsed);
    const stepRemaining = this.stepAt === null
      ? sessionRemaining
      : Math.max(0, this.config.challengeTimeoutMs - (now - this.stepAt));

    return {
      status: this.status,
      phase: this.status === 'calibrating'
        ? 'calibration'
        : this.status === 'challenge' ? this.phase : 'finished',
      currentChallenge: this.status === 'challenge' && this.phase !== 'prepare'
        ? this.plan[this.index] : null,
      step: Math.min(this.index + 1, this.plan.length),
      totalSteps: this.plan.length,
      completedSteps: this.completed.length,
      completedChallenges: [...this.completed],
      progress: this.completed.length / this.plan.length,
      prompt: this.prompt,
      assessment: {
        ...this.latestAssessment,
        metrics: this.latestAssessment.metrics ? { ...this.latestAssessment.metrics } : null,
      },
      elapsedMs: elapsed,
      remainingMs: this.status === 'complete' || this.status === 'failed'
        ? 0 : Math.min(sessionRemaining, stepRemaining),
      failure: this.failure,
    };
  }

  /**
   * Process a fresh decoded camera frame. Call sequentially: await each
   * detection, then process the next frame; never use overlapping async loops.
   */
  update(frame: LivenessFrame): LivenessProgress {
    if (this.status === 'complete' || this.status === 'failed') {
      return this.getProgress();
    }

    const now = frame.timestampMs;
    if (!Number.isFinite(now) || now < 0) {
      return this.fail('invalid-frame');
    }

    if (this.startAt === null) this.startAt = now;
    if (this.lastAt !== null && now < this.lastAt) {
      return this.fail('camera-restarted');
    }

    // Check deadlines even if the caller keeps submitting duplicate frames.
    if (now - this.startAt > this.config.sessionTimeoutMs) {
      this.lastAt = now;
      return this.fail('session-timeout');
    }
    if (this.stepAt !== null && now - this.stepAt > this.config.challengeTimeoutMs) {
      this.lastAt = now;
      return this.fail('challenge-timeout');
    }

    // A camera may rotate or restart. Keep one coordinate and timing system
    // for the whole plan rather than carrying a challenge across streams.
    if (!Number.isSafeInteger(frame.width) || !Number.isSafeInteger(frame.height) ||
        frame.width < 1 || frame.height < 1) {
      return this.fail('invalid-frame');
    }
    if (this.frameDimensions &&
        (this.frameDimensions.width !== frame.width ||
         this.frameDimensions.height !== frame.height)) {
      return this.fail('camera-restarted');
    }
    this.frameDimensions ??= { width: frame.width, height: frame.height };
    const hasMediaTime = frame.mediaTimeMs !== undefined;
    if (this.usesMediaClock !== null && this.usesMediaClock !== hasMediaTime) {
      return this.fail('invalid-frame');
    }
    this.usesMediaClock = hasMediaTime;

    if (frame.mediaTimeMs !== undefined &&
        (!Number.isFinite(frame.mediaTimeMs) || frame.mediaTimeMs < 0)) {
      return this.fail('invalid-frame');
    }
    if (frame.mediaTimeMs !== undefined &&
        this.lastMediaAt !== null && frame.mediaTimeMs < this.lastMediaAt) {
      return this.fail('camera-restarted');
    }

    if ((this.lastAt !== null && now === this.lastAt) ||
        (frame.mediaTimeMs !== undefined && frame.mediaTimeMs === this.lastMediaAt)) {
      // A duplicate frame is not evidence of continuous movement or closure.
      this.lastAt = now;
      this.latestAssessment = assessment('stale-frame', this.latestAssessment.faceCount);
      this.clearHold();
      this.prompt = QUALITY_PROMPTS['stale-frame'];
      if (this.status === 'calibrating') {
        this.samples = [];
      } else {
        this.phase = 'prepare';
        this.actionAt = null;
        if (this.lastValidAt !== null &&
            now - this.lastValidAt > this.config.maxTrackingLossMs) {
          return this.fail('tracking-lost');
        }
      }
      return this.getProgress();
    }

    const wallGap = this.lastAt === null ? 0 : now - this.lastAt;
    const mediaGap = frame.mediaTimeMs !== undefined && this.lastMediaAt !== null
      ? frame.mediaTimeMs - this.lastMediaAt : wallGap;
    const frameGap = Math.max(wallGap, mediaGap);
    this.lastAt = now;
    if (frame.mediaTimeMs !== undefined) this.lastMediaAt = frame.mediaTimeMs;

    if (frameGap > this.config.maxFrameGapMs) {
      if (this.status === 'challenge') return this.fail('tracking-lost');
      this.samples = [];
      this.clearHold();
    }

    // Two distant observations do not establish continuous eye closure,
    // head position or movement. Restart the current step on a sparse gap.
    if (frameGap > Math.min(MAX_EVIDENCE_GAP_MS, this.config.maxFrameGapMs)) {
      this.samples = [];
      this.clearHold();
      this.actionAt = null;
      this.quickDipAt = null;
      if (this.status === 'challenge') this.phase = 'prepare';
      // Especially after a completed step, do not accept a new capture after
      // long loss of continuity. A new session is required.
      if (this.completed.length > 0) return this.fail('tracking-lost');
    }

    const result = assessFaceFrame(frame, this.config);
    this.latestAssessment = result;

    if (result.code === 'multiple-faces') return this.fail('multiple-faces');

    if (result.code !== 'ready' || !result.metrics) {
      this.prompt = result.message;
      this.clearHold();
      this.actionAt = null;
      this.quickDipAt = null;
      if (this.status === 'calibrating') {
        this.samples = [];
      } else {
        // A challenge cannot carry its partial action through an occlusion.
        this.phase = 'prepare';
        if (this.lastValidAt !== null &&
            now - this.lastValidAt > this.config.maxTrackingLossMs) {
          return this.fail('tracking-lost');
        }
      }
      return this.getProgress();
    }

    // Do not resume an old challenge after an extended loss of tracking.
    if (this.status === 'challenge' && this.lastValidAt !== null &&
        now - this.lastValidAt > this.config.maxTrackingLossMs) {
      return this.fail('tracking-lost');
    }

    // Track only derived geometry, not images or identity descriptors.
    // An abrupt position/scale discontinuity is not a verified continuous
    // capture. This is not identity tracking: similarly positioned people
    // can still have similar geometry.
    const previous = this.lastReadyMetrics;
    if (previous) {
      const m = result.metrics;
      const centerJump = Math.hypot(m.centerX - previous.centerX, m.centerY - previous.centerY);
      const scaleRatio = m.relativeFaceScale / previous.relativeFaceScale;
      const widthRatio = m.faceWidthRatio / previous.faceWidthRatio;
      if (centerJump > MAX_CENTER_JUMP ||
          scaleRatio > MAX_ADJACENT_SCALE_RATIO ||
          scaleRatio < 1 / MAX_ADJACENT_SCALE_RATIO ||
          widthRatio > MAX_ADJACENT_SCALE_RATIO ||
          widthRatio < 1 / MAX_ADJACENT_SCALE_RATIO) {
        if (this.status === 'challenge') return this.fail('tracking-lost');
        this.samples = [];
      }
    }
    this.lastReadyMetrics = result.metrics;
    this.lastValidAt = now;

    if (this.status === 'calibrating') {
      this.updateCalibration(result.metrics, now);
    } else {
      this.updateChallenge(result.metrics, now, previous, wallGap, mediaGap);
    }
    return this.getProgress();
  }

  private updateCalibration(metrics: FaceMetrics, now: number): void {
    const cfg = this.config;

    // Require a naturally open, reasonably frontal, moderate-size starting pose.
    if (
      metrics.imageLeftEyeEAR < cfg.minOpenEAR ||
      metrics.imageRightEyeEAR < cfg.minOpenEAR ||
      metrics.imageLeftEyeEAR > cfg.maxOpenEAR ||
      metrics.imageRightEyeEAR > cfg.maxOpenEAR ||
      Math.max(metrics.imageLeftEyeEAR, metrics.imageRightEyeEAR) /
        Math.min(metrics.imageLeftEyeEAR, metrics.imageRightEyeEAR) > 2.25
    ) {
      this.samples = [];
      this.prompt = 'Keep both eyes naturally open and look at the camera.';
      return;
    }

    if (Math.abs(metrics.yawProxy) > 0.20 || Math.abs(metrics.rollDegrees) > 15) {
      this.samples = [];
      this.prompt = 'Look directly at the camera with your head upright.';
      return;
    }

    if (metrics.faceWidthRatio > 0.68) {
      this.samples = [];
      this.prompt = 'Move a little farther away.';
      return;
    }

    this.samples.push({ metrics, time: now, mediaTime: this.lastMediaAt });
    // Keep enough observations to cover the minimum calibration hold time
    // even on fast camera/device combinations.
    const windowLimit = 120;
    if (this.samples.length > windowLimit) this.samples.shift();

    const sampleMetrics = this.samples.map((sample) => sample.metrics);
    const yaw = sampleMetrics.map((sample) => sample.yawProxy);
    const scale = sampleMetrics.map((sample) => sample.relativeFaceScale);
    const left = sampleMetrics.map((sample) => sample.imageLeftEyeEAR);
    const right = sampleMetrics.map((sample) => sample.imageRightEyeEAR);
    const widths = sampleMetrics.map((sample) => sample.faceWidthRatio);
    const heights = sampleMetrics.map((sample) => sample.faceHeightRatio);
    const centersX = sampleMetrics.map((sample) => sample.centerX);
    const centersY = sampleMetrics.map((sample) => sample.centerY);

    const consistent =
      Math.max(...yaw) - Math.min(...yaw) <= 0.08 &&
      Math.max(...scale) / Math.min(...scale) <= 1.16 &&
      Math.max(...widths) / Math.min(...widths) <= 1.18 &&
      Math.max(...heights) / Math.min(...heights) <= 1.18 &&
      Math.max(...centersX) - Math.min(...centersX) <= 0.10 &&
      Math.max(...centersY) - Math.min(...centersY) <= 0.10 &&
      Math.max(...left) - Math.min(...left) <= 0.09 &&
      Math.max(...right) - Math.min(...right) <= 0.09;

    if (!consistent) {
      this.samples = [{ metrics, time: now, mediaTime: this.lastMediaAt }];
      this.prompt = 'Hold still and look straight ahead for a moment.';
      return;
    }

    const first = this.samples[0];
    const calibrationElapsed = this.evidenceElapsed(now, first.time, first.mediaTime);
    if (this.samples.length < cfg.calibrationSamples ||
        calibrationElapsed < cfg.calibrationHoldMs) {
      this.prompt = 'Hold still while we position your face.';
      return;
    }

    const baseline: Baseline = {
      leftEAR: median(left),
      rightEAR: median(right),
      yaw: median(yaw),
      scale: median(scale),
      widthRatio: median(widths),
      heightRatio: median(heights),
    };
    // A stable calibration can also prove the initial open-eye neutral hold.
    // Fall back to explicit preparation when either clock or any pose disagrees.
    const prepared = this.plan.length <= 2 && this.samples.length >= 3 &&
      calibrationElapsed >= cfg.neutralHoldMs &&
      sampleMetrics.every(m => relativePose(m, baseline, cfg).neutral);
    this.baseline = baseline;
    this.samples = [];
    this.status = 'challenge';
    this.phase = prepared ? 'action' : 'prepare';
    this.stepAt = now;
    this.clearHold();
    this.prompt = prepared ? ACTION_PROMPTS[this.plan[0]] : 'Look straight ahead and keep your eyes open.';
  }

  private updateChallenge(
    metrics: FaceMetrics, now: number, previous: FaceMetrics | null, wallGap: number, mediaGap: number,
  ): void {
    const base = this.baseline;
    if (!base) {
      this.fail('invalid-frame');
      return;
    }

    const cfg = this.config;
    const challenge = this.plan[this.index];
    const { yawDelta, scaleRatio, neutralYaw, boxWidthRatio, boxHeightRatio, neutralScale,
      eyesOpen, eyesClosed, neutral } = relativePose(metrics, base, cfg);

    const singleBlink = this.plan.length === 1 && challenge === 'blink';
    const prompt = singleBlink && now - (this.stepAt ?? now) >= 3000
      ? 'Close both eyes for 1 second, then open them.'
      : ACTION_PROMPTS[challenge];

    if (this.phase === 'prepare') {
      this.prompt = 'Look straight ahead and keep both eyes open.';
      if (this.hold(neutral, now, cfg.neutralHoldMs, 3)) {
        this.phase = 'action';
        this.clearHold();
        this.prompt = prompt;
      }
      return;
    }

    const facing = neutralYaw && neutralScale && Math.abs(metrics.rollDegrees) <= 12;
    const gap = Math.min(wallGap, mediaGap);
    const continuous = singleBlink && previous && this.lastMediaAt !== null &&
      Math.max(wallGap, mediaGap) <= 400 && steadyEyes(previous, metrics);
    if (this.phase === 'action' && singleBlink) {
      // Only the immediately following fresh, fully open frame can confirm a
      // dip. Continue through the normal three-frame return hold below.
      const reopened = this.blinkDip && continuous && gap >= 40 && neutral && fullyOpen(metrics, base);
      this.blinkDip = false;
      if (reopened) {
        this.phase = 'return';
        this.clearHold();
      } else if (continuous && gap >= 80 && this.actionAt === null && facing &&
          relativePose(previous, base, cfg).neutral && fullyOpen(previous, base) &&
          metrics.imageLeftEyeEAR <= base.leftEAR * 0.55 &&
          metrics.imageRightEyeEAR <= base.rightEAR * 0.55) {
        this.blinkDip = true;
      }
    }

    if (this.phase === 'action' && singleBlink && cfg.quickBlinkRatio !== undefined) {
      const steady = facing && Math.max(wallGap, mediaGap) <= 400;
      const closed = metrics.imageLeftEyeEAR <= base.leftEAR * cfg.quickBlinkRatio &&
        metrics.imageRightEyeEAR <= base.rightEAR * cfg.quickBlinkRatio;
      if (!steady || (this.quickDipAt !== null && now - this.quickDipAt > MAX_QUICK_BLINK_MS)) {
        this.quickDipAt = null;
      } else if (closed) {
        this.quickDipAt ??= now;
      } else if (this.quickDipAt !== null && eyesOpen) {
        this.phase = 'return';
        this.quickDipAt = null;
        this.actionAt = null;
        this.clearHold();
      }
    }

    if (this.phase === 'action') {
      this.prompt = prompt;
      let action = false;
      let holdMs = cfg.actionHoldMs;

      // Time the closure starting at the first observed non-open pose, not
      // after the closed-eye hold has already elapsed. A wink is not a blink.
      if (challenge === 'blink') {
        if (eyesOpen) {
          this.actionAt = null;
        } else {
          this.actionAt ??= now;
          if (now - this.actionAt > cfg.maxEyeClosureMs) {
            this.phase = 'prepare';
            this.actionAt = null;
            this.clearHold();
            this.prompt = 'Open both eyes, then try the blink challenge again.';
            return;
          }
        }
      }

      switch (challenge) {
        case 'blink':
          // Both eyes must close after an open-eye preparation pose.
          action = eyesClosed && neutralYaw && neutralScale;
          holdMs = cfg.blinkHoldMs;
          if (singleBlink) {
            // Two clear closed frames can be closer than 90 ms. Smaller
            // movements must be sustained, bilateral and distinct from jitter.
            const left = metrics.imageLeftEyeEAR / base.leftEAR;
            const right = metrics.imageRightEyeEAR / base.rightEAR;
            action = facing && Math.max(left, right) <= 0.75 &&
              base.leftEAR - metrics.imageLeftEyeEAR >= 0.045 &&
              base.rightEAR - metrics.imageRightEyeEAR >= 0.045;
            if (eyesClosed && continuous && relativePose(previous, base, cfg).eyesClosed) {
              holdMs = Math.min(holdMs, 30);
            }
            if (!facing) this.prompt = 'Look straight ahead and keep your head still.';
          }
          break;
        case 'turn-left':
          // For an unmirrored front-camera image, the student's own left
          // moves the nose toward the right side of the raw camera frame.
          action = yawDelta >= cfg.turnYawDelta && scaleRatio >= 0.7 && scaleRatio <= 1.3;
          break;
        case 'turn-right':
          action = yawDelta <= -cfg.turnYawDelta && scaleRatio >= 0.7 && scaleRatio <= 1.3;
          break;
        case 'move-closer':
          // Perspective/size change is only a movement signal, NOT true depth.
          // Corroborate increased inter-eye scale with detector-box size,
          // rather than counting a change in landmark spacing alone.
          const requiredBoxRatio = 1 + (cfg.closerScaleRatio - 1) * 0.55;
          action = neutralYaw && eyesOpen && scaleRatio >= cfg.closerScaleRatio &&
            boxWidthRatio >= requiredBoxRatio && boxHeightRatio >= requiredBoxRatio &&
            Math.abs(metrics.rollDegrees) <= Math.min(15, cfg.maxRollDegrees);
          break;
      }

      if (this.hold(action, now, holdMs, challenge === 'blink' ? 2 : 3)) {
        if (challenge !== 'blink') this.actionAt = this.holdSince ?? now;
        this.phase = 'return';
        this.clearHold();
        this.prompt = RETURN_PROMPTS[challenge];
      }
      return;
    }

    this.prompt = singleBlink && eyesOpen ? 'Keep both eyes open.' : RETURN_PROMPTS[challenge];

    if (
      challenge === 'blink' &&
      this.actionAt !== null &&
      now - this.actionAt > cfg.maxEyeClosureMs
    ) {
      // Long closure is not counted as a completed blink; start this step over.
      this.phase = 'prepare';
      this.actionAt = null;
      this.clearHold();
      this.prompt = 'Open both eyes, then try the blink challenge again.';
      return;
    }

    // The first observed reopening must occur within the blink duration limit.
    if (challenge === 'blink' && eyesOpen) this.actionAt = null;

    // Require a return to a neutral pose for every action, including reopening
    // both eyes after a blink. Three distinct frames must support a return hold.
    if (this.hold(neutral, now, cfg.neutralHoldMs, 3)) {
      this.completed.push(challenge);
      this.index += 1;
      this.actionAt = null;
      this.clearHold();

      if (this.index >= this.plan.length) {
        this.status = 'complete';
        this.stepAt = null;
        this.baseline = null;
        this.lastReadyMetrics = null;
        this.prompt = 'Capture challenges completed. Continue to independent face verification.';
      } else {
        // The return just proved the same three-frame neutral hold required
        // for preparation. Never reuse any action or closure evidence.
        this.phase = this.plan.length === 2 ? 'action' : 'prepare';
        this.stepAt = now;
        this.prompt = this.phase === 'action'
          ? ACTION_PROMPTS[this.plan[this.index]] : 'Look straight ahead and keep both eyes open.';
      }
    }
  }

  /**
   * Count only elapsed time supported by both clocks, when a media clock
   * exists. Slow-decoding or repeated media must not inflate evidence.
   * These are client observations, not cryptographically trusted timestamps.
   */
  private evidenceElapsed(now: number, since: number, mediaSince: number | null): number {
    const wallElapsed = Math.max(0, now - since);
    if (mediaSince === null || this.lastMediaAt === null) return wallElapsed;
    return Math.min(wallElapsed, Math.max(0, this.lastMediaAt - mediaSince));
  }

  /** Consecutive fresh observations and real elapsed hold time are required. */
  private hold(condition: boolean, now: number, minimumMs: number, minimumFrames: number): boolean {
    if (!condition) {
      this.clearHold();
      return false;
    }
    if (this.holdSince === null) {
      this.holdSince = now;
      this.holdMediaSince = this.lastMediaAt;
      this.holdCount = 1;
      return false;
    }
    this.holdCount += 1;
    return this.holdCount >= minimumFrames &&
      this.evidenceElapsed(now, this.holdSince, this.holdMediaSince) >= minimumMs;
  }

  private clearHold(): void {
    this.blinkDip = false;
    this.holdSince = null;
    this.holdMediaSince = null;
    this.holdCount = 0;
  }

  private fail(reason: LivenessFailure): LivenessProgress {
    this.failure = reason;
    this.status = 'failed';
    this.prompt = FAILURE_PROMPTS[reason];
    this.baseline = null;
    this.samples = [];
    this.lastReadyMetrics = null;
    this.actionAt = null;
    this.clearHold();
    return this.getProgress();
  }
}

/** Always create a fresh session for a new attempt or a restarted camera. */
export function createFaceLivenessSession(
  options: LivenessOptions = {},
): FaceLivenessSession {
  return new FaceLivenessSession(options);
}
