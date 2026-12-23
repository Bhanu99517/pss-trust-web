/**
 * PSS Trust — consented face enrollment (student signup and staff recapture).
 * Path: src/components/FaceRegistration.tsx
 *
 * Requires the improved FaceScanner.tsx, lib/faceLiveness.ts, lib/faceModels.ts.
 * Three independently challenged capture groups; each group contains three
 * distinct, locally quality-checked probe frames. The server receives three
 * representative 128-value descriptors, NOT nine raw vectors or photos.
 * No paid services or additional dependencies.
 *
 * MODEL MIGRATION: these weights/runtime are identified by FACE_MODEL_ID.
 * This client requires the new API/DB to negotiate and bind that exact ID
 * to each enrollment. The legacy API's strict request parser rejects the new
 * modelId field; do not remove it to make an old deployment accept captures.
 * Leave facial enrollment disabled until the matching API and DB migration
 * have been tested. Never relabel legacy face templates as this model.
 * No direct browser writes to students, attendance_faces, or storage.
 *
 * REQUIRED SERVER INTEGRATION (not included in this component):
 * POST /api/face, with a verified, authorized same-origin session:
 *
 *  begin-enrollment
 *    { action, studentId, modelId }
 *    -> { studentId, enrollmentId, modelId, sampleNumber: 1, challenge }
 *
 *  issue-enrollment-challenge
 *    { action, studentId, enrollmentId, modelId, sampleNumber, previousChallengeId }
 *    -> { studentId, enrollmentId, modelId, sampleNumber, challenge }
 *
 *  submit-enrollment
 *    { action, studentId, enrollmentId, modelId, samples }
 *    -> { studentId, enrollmentId, modelId, status: "pending-review" }
 *    samples contain the original descriptor/challengeId/completedChallenges/
 *    durationMs plus sampleCount, maximumPairDistance, sampleDurationMs.
 *    Treat ALL these fields as untrusted client reports, not proof of liveness.
 *
 *  enrollment-status
 *    { action, studentId, enrollmentId, modelId }
 *    -> { studentId, enrollmentId, modelId, status }
 *
 *  cancel-enrollment
 *    { action, studentId, enrollmentId, modelId }
 *    -> { studentId, enrollmentId, modelId, status: "cancelled" }
 *
 * challenge = { id: string, challenges: LivenessChallenge[], expiresAt: number }
 * status = "registered" | "pending-review" | "rejected" | "expired" | "cancelled"
 *
 * The backend must authenticate the actor (student onboarding or authorized
 * branch staff), verify authorization for the specific student, enforce
 * one-time challenge IDs and expiry, rate-limit, prevent cross-site requests,
 * manage atomic/idempotent commits, bind the model ID to the database enrollment
 * and approved template, block duplicate pending enrollments across reloads, and
 * keep biometric templates private. Do not simply echo an arbitrary client ID.
 * The backend must enforce consent and supervision independently, not rely on
 * the local checkbox, metadata, client-side thresholds or capture completion.
 *
 * These RGB browser captures are UNTRUSTED. Reported challenges, timestamps
 * and templates are NOT evidence of a live face. Require independently
 * verified/supervised enrollment and appropriate consent before approving.
 * A pending-review submission must never enable automatic attendance.
 * Return "registered" only after the authorized enrollment is committed.
 *
 * The old project has broad database access and public face storage.
 * Fix those policies and existing photos before enabling this endpoint.
 * This component intentionally fails closed until that backend is deployed.
 */

import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';

import FaceScanner, {
  type FaceScannerChallenge,
  type FaceScannerResult,
} from './FaceScanner.tsx';
import type { LivenessChallenge } from '../lib/faceLiveness.ts';
import {
  faceDescriptorDistance,
  DEFAULT_PROBE_CONSISTENCY_THRESHOLD,
  FACE_MODEL_ID,
  FaceModelError,
  isValidFaceDescriptor,
  selectEnrollmentDescriptor,
  toFaceDescriptor,
  type FaceDescriptor,
} from '../lib/faceModels.ts';

export interface FaceRegistrationProps {
  studentId: string;
  onSuccess?: () => void;
  onComplete?: () => void;
  title?: string;
  subtitle?: string;
  className?: string;
  onCancel?: () => void;
  onAlternative?: () => void;
}

const ENROLLMENT_ENDPOINT = '/api/face';
const SAMPLE_COUNT = 3;
const PROBES_PER_SAMPLE = 3;
const MIN_SAMPLE_DURATION_MS = 200; // two distinct probe intervals >= 100ms
const MAX_SAMPLE_DURATION_MS = 6000;
const MAX_CHALLENGE_TTL_MS = 245_000; // 240s server TTL plus 5s clock allowance
const MAX_LOCAL_ENROLLMENT_MS = 15 * 60_000;
// Consistency only; not a calibrated recognition operating point.
const ENROLLMENT_CONSISTENCY_THRESHOLD = DEFAULT_PROBE_CONSISTENCY_THRESHOLD;
const MIN_DISTINCT_SAMPLE_DISTANCE = 1e-8;
const REQUEST_TIMEOUT_MS = 20_000;
const CAPTURE_CHALLENGES: readonly LivenessChallenge[] = [
  'blink', 'turn-left', 'turn-right', 'move-closer',
];

type EnrollmentStatus = 'registered' | 'pending-review' | 'rejected' | 'expired' | 'cancelled';
type Phase = 'intro' | 'starting' | 'capturing' | 'advancing' | 'submitting' |
  'pending' | 'uncertain' | 'checking' | 'success' | 'error';

type StoredSample = {
  descriptor: FaceDescriptor;
  challengeId: string;
  completedChallenges: readonly LivenessChallenge[];
  durationMs: number;
  sampleCount: number;
  maximumPairDistance: number;
  sampleDurationMs: number;
};

type EnrollmentRun = {
  controller: AbortController;
  studentId: string;
  enrollmentId: string | null;
  challenge: FaceScannerChallenge | null;
  samples: StoredSample[];
  /** Once submission begins, query status instead of automatically retrying. */
  submitStarted: boolean;
  busy: boolean;
  usedChallengeIds: Set<string>;
  deadline: number;
  expiryTimer: number | null;
};

type CaptureView = {
  enrollmentId: string;
  sampleNumber: number;
  challenge: FaceScannerChallenge;
};

type ServerReceipt = {
  studentId: string;
  enrollmentId: string;
  status: EnrollmentStatus;
};

class EnrollmentRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnrollmentRequestError';
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : null;
}

function isOpaqueId(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 &&
    value.length <= 256 && value.trim() === value;
}

function isChallengeName(value: unknown): value is LivenessChallenge {
  return CAPTURE_CHALLENGES.includes(value as LivenessChallenge);
}

function clearSamples(run: EnrollmentRun | null): void {
  if (!run) return;
  // Best-effort in-memory cleanup. JavaScript cannot guarantee secure erasure.
  for (const sample of run.samples) sample.descriptor.fill(0);
  run.samples.length = 0;
}

function stopRun(run: EnrollmentRun | null): void {
  if (!run) return;
  run.controller.abort();
  if (run.expiryTimer !== null) {
    window.clearTimeout(run.expiryTimer);
    run.expiryTimer = null;
  }
  clearSamples(run);
  run.challenge = null;
}

function errorMessage(error: unknown): string {
  if (error instanceof EnrollmentRequestError || error instanceof FaceModelError) {
    return error.message;
  }
  return 'Face enrollment could not continue. Please try again or contact staff.';
}

/** No external URLs, tokens in storage, service-role keys, or direct DB access. */
async function faceRequest(
  payload: Record<string, unknown>,
  lifetimeSignal: AbortSignal,
): Promise<unknown> {
  if (lifetimeSignal.aborted) {
    throw new EnrollmentRequestError('This enrollment has ended.');
  }

  const request = new AbortController();
  const abortRequest = () => request.abort();
  lifetimeSignal.addEventListener('abort', abortRequest, { once: true });
  const timeout = window.setTimeout(abortRequest, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(ENROLLMENT_ENDPOINT, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: request.signal,
    });

    if (response.status === 401 || response.status === 403) {
      throw new EnrollmentRequestError(
        'An authorized enrollment session is required. Sign in again or ask staff to initiate your enrollment.',
      );
    }
    if (response.status === 404 || response.status === 405 ||
        response.status === 501 ||
        !response.headers.get('content-type')?.includes('application/json')) {
      throw new EnrollmentRequestError(
        'The face enrollment service is not available yet. Contact your administrator.',
      );
    }
    if (response.status === 400 && payload.action === 'begin-enrollment') {
      throw new EnrollmentRequestError(
        'The service did not accept the updated face model. Ask the administrator to finish the matching API and database migration.',
      );
    }
    if (response.status === 429) {
      throw new EnrollmentRequestError('Too many attempts. Wait a moment and try again.');
    }
    if (response.status === 409 || response.status === 410) {
      throw new EnrollmentRequestError(
        'This enrollment session is no longer valid. Check its status or start a new session.',
      );
    }
    if (!response.ok) {
      throw new EnrollmentRequestError('The enrollment service could not process this request.');
    }

    // Use only validated response fields. Never display raw server errors.
    return await response.json();
  } catch (error) {
    if (error instanceof EnrollmentRequestError) throw error;
    if (request.signal.aborted) {
      throw new EnrollmentRequestError(
        'The request was interrupted or timed out. Check your connection.',
      );
    }
    throw new EnrollmentRequestError(
      'Unable to contact the enrollment service. Check your connection and try again.',
    );
  } finally {
    window.clearTimeout(timeout);
    lifetimeSignal.removeEventListener('abort', abortRequest);
  }
}

function readChallenge(
  input: unknown,
  run: EnrollmentRun,
  sampleNumber: number,
): CaptureView {
  const value = asRecord(input);
  const challenge = asRecord(value?.challenge);
  if (!value || value.studentId !== run.studentId ||
      value.modelId !== FACE_MODEL_ID ||
      !isOpaqueId(value.enrollmentId) ||
      (run.enrollmentId !== null && value.enrollmentId !== run.enrollmentId) ||
      value.sampleNumber !== sampleNumber || !challenge ||
      !isOpaqueId(challenge.id) || run.usedChallengeIds.has(challenge.id) ||
      !Array.isArray(challenge.challenges) ||
      challenge.challenges.length !== 3 ||
      !Array.from(challenge.challenges).every(isChallengeName) ||
      new Set(challenge.challenges).size !== 3 ||
      !challenge.challenges.includes('blink') ||
      !challenge.challenges.some((x) => x === 'turn-left' || x === 'turn-right') ||
      !challenge.challenges.includes('move-closer') ||
      typeof challenge.expiresAt !== 'number' ||
      !Number.isSafeInteger(challenge.expiresAt) || challenge.expiresAt <= Date.now() ||
      challenge.expiresAt > Date.now() + MAX_CHALLENGE_TTL_MS) {
    throw new EnrollmentRequestError(
      'The enrollment service did not return a valid challenge for the updated face model. Contact staff to verify the API and model migration.',
    );
  }

  const plan: FaceScannerChallenge = {
    id: challenge.id,
    challenges: [...challenge.challenges],
    expiresAt: challenge.expiresAt,
  };
  run.enrollmentId = value.enrollmentId;
  run.challenge = plan;
  run.usedChallengeIds.add(plan.id);

  return { enrollmentId: value.enrollmentId, sampleNumber, challenge: plan };
}

function readReceipt(input: unknown, run: EnrollmentRun, fromSubmission = false): ServerReceipt {
  const value = asRecord(input);
  const status = value?.status;

  if (!value || value.studentId !== run.studentId ||
      value.enrollmentId !== run.enrollmentId ||
      value.modelId !== FACE_MODEL_ID ||
      (fromSubmission && status !== 'pending-review') ||
      !isOpaqueId(value.enrollmentId) ||
      (status !== 'registered' && status !== 'pending-review' &&
        status !== 'rejected' && status !== 'expired' && status !== 'cancelled')) {
    throw new EnrollmentRequestError(
      'The enrollment service did not return a matching final status.',
    );
  }

  return { studentId: run.studentId, enrollmentId: value.enrollmentId, status };
}

function hasExpectedChallenges(
  actual: readonly LivenessChallenge[],
  expected: readonly LivenessChallenge[],
): boolean {
  return Array.isArray(actual) && actual.length === expected.length &&
    Array.from(actual).every((item, index) => item === expected[index]);
}

/** The keyed child resets every capture if the parent switches student IDs. */
export default function FaceRegistration(props: FaceRegistrationProps) {
  return <EnrollmentWorkflow key={props.studentId} {...props} />;
}

function EnrollmentWorkflow({
  studentId,
  onSuccess,
  onComplete,
  title = 'Face Registration',
  subtitle = 'Register your face for PSS Trust attendance.',
  className = 'min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6',
  onCancel,
  onAlternative,
}: FaceRegistrationProps) {
  const [phase, setPhase] = useState<Phase>('intro');
  const [capture, setCapture] = useState<CaptureView | null>(null);
  const [count, setCount] = useState(0);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const mountedRef = useRef(false);
  const runRef = useRef<EnrollmentRun | null>(null);
  const notifiedRef = useRef(false);
  const callbacksRef = useRef({ onSuccess, onComplete });

  useEffect(() => {
    mountedRef.current = true;
    const onPageHide = () => {
      const run = runRef.current;
      if (!run) return;
      if (run.submitStarted) {
        // No biometric buffers are needed after the request body was sent.
        // Preserve enrollment ID and status recovery if this page is restored.
        clearSamples(run);
        return;
      }
      cancelServerSession(run);
      stopRun(run);
      runRef.current = null;
      setCapture(null);
      setCount(0);
      setConsent(false);
      setError('The capture session ended when you left this page. Start a new authorized enrollment.');
      setPhase('error');
    };
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      mountedRef.current = false;
      const run = runRef.current;
      cancelServerSession(run);
      stopRun(run);
      runRef.current = null;
    };
  }, []);

  useEffect(() => {
    callbacksRef.current = { onSuccess, onComplete };
  }, [onSuccess, onComplete]);

  function notifySuccess(): void {
    if (!mountedRef.current || notifiedRef.current) return;
    notifiedRef.current = true;
    const callbacks = callbacksRef.current;
    // Preserve both callback names used by the existing signup and dashboards.
    callbacks.onSuccess?.();
    if (callbacks.onComplete !== callbacks.onSuccess) callbacks.onComplete?.();
  }

  useEffect(() => {
    if (phase !== 'success') return;
    // Match the existing auto-continue behavior; only after a valid receipt.
    const timer = window.setTimeout(notifySuccess, 1300);
    return () => window.clearTimeout(timer);
  }, [phase]);

  function current(run: EnrollmentRun): boolean {
    return mountedRef.current && runRef.current === run && !run.controller.signal.aborted;
  }

  function discardRun(): void {
    const run = runRef.current;
    runRef.current = null;
    stopRun(run);
    setCapture(null);
    setCount(0);
    setConsent(false);
  }

  function abandonBeforeSubmission(): void {
    const run = runRef.current;
    if (run?.submitStarted) return;
    // The server must also expire abandoned sessions and reject replay. Do not
    // represent a local cancellation as a confirmed server cancellation.
    cancelServerSession(run);
    discardRun();
    setError('');
    setPhase('intro');
  }

  function cancelServerSession(run: EnrollmentRun | null): void {
    if (!run?.submitStarted && run?.enrollmentId) {
      const controller = new AbortController();
      void faceRequest({
        action: 'cancel-enrollment',
        modelId: FACE_MODEL_ID,
        studentId: run.studentId,
        enrollmentId: run.enrollmentId,
      }, controller.signal).catch(() => {
        // Best effort. The server-side expiry is required independently.
      });
    }
  }

  function failBeforeSubmission(run: EnrollmentRun, message: string): void {
    if (!current(run)) return;
    cancelServerSession(run);
    discardRun();
    setError(message);
    setPhase('error');
  }

  function applyReceipt(run: EnrollmentRun, receipt: ServerReceipt): void {
    if (!current(run)) return;

    clearSamples(run);
    run.challenge = null;
    setCapture(null);
    setError('');

    if (receipt.status === 'registered') {
      setCount(SAMPLE_COUNT);
      stopRun(run);
      runRef.current = null;
      setPhase('success');
      return;
    }

    if (receipt.status === 'pending-review') {
      // Never call the completion callbacks until approval is confirmed.
      setCount(SAMPLE_COUNT);
      setPhase('pending');
      return;
    }

    stopRun(run);
    runRef.current = null;
    setCount(0);
    setConsent(false);
    setError(receipt.status === 'expired'
      ? 'The enrollment expired. Start a new authorized enrollment.'
      : receipt.status === 'cancelled'
        ? 'The enrollment was cancelled. No new registration was confirmed.'
        : 'The enrollment was not approved. Contact staff for verification or try a new authorized enrollment.');
    setPhase('error');
  }

  async function startEnrollment(): Promise<void> {
    if (!mountedRef.current || runRef.current || !consent) return;
    if (!isOpaqueId(studentId)) {
      setError('A valid student registration is required. Return to signup or ask staff for help.');
      setPhase('error');
      return;
    }

    const run: EnrollmentRun = {
      controller: new AbortController(),
      studentId,
      enrollmentId: null,
      challenge: null,
      samples: [],
      submitStarted: false,
      busy: true,
      usedChallengeIds: new Set(),
      deadline: performance.now() + MAX_LOCAL_ENROLLMENT_MS,
      expiryTimer: null,
    };
    runRef.current = run;
    run.expiryTimer = window.setTimeout(() => {
      if (current(run) && !run.submitStarted) {
        failBeforeSubmission(run, 'The local capture session expired. Start a new authorized enrollment.');
      }
    }, MAX_LOCAL_ENROLLMENT_MS);
    setCount(0);
    setCapture(null);
    setError('');
    setPhase('starting');

    try {
      const response = await faceRequest({
        action: 'begin-enrollment',
        modelId: FACE_MODEL_ID,
        studentId: run.studentId,
      }, run.controller.signal);
      if (!current(run)) return;
      if (performance.now() >= run.deadline) {
        throw new EnrollmentRequestError('The local capture session expired.');
      }
      const view = readChallenge(response, run, 1);
      setCapture(view);
      setPhase('capturing');
    } catch (cause) {
      failBeforeSubmission(run, errorMessage(cause));
    } finally {
      run.busy = false;
    }
  }

  async function issueChallenge(run: EnrollmentRun, sampleNumber: number,
    previousChallengeId: string): Promise<CaptureView> {
    if (!run.enrollmentId || run.submitStarted || performance.now() >= run.deadline) {
      throw new EnrollmentRequestError('This enrollment session is not ready.');
    }
    const response = await faceRequest({
      action: 'issue-enrollment-challenge',
      modelId: FACE_MODEL_ID,
      studentId: run.studentId,
      enrollmentId: run.enrollmentId,
      sampleNumber,
      previousChallengeId,
    }, run.controller.signal);
    if (!current(run)) throw new EnrollmentRequestError('This enrollment has ended.');
    return readChallenge(response, run, sampleNumber);
  }

  async function renewChallenge(expected: CaptureView): Promise<void> {
    const run = runRef.current;
    if (!run || !current(run) || run.busy || run.submitStarted ||
        run.enrollmentId !== expected.enrollmentId ||
        run.challenge?.id !== expected.challenge.id ||
        run.samples.length + 1 !== expected.sampleNumber) {
      throw new EnrollmentRequestError('This capture session has ended.');
    }
    run.busy = true;
    setError('');
    try {
      const next = await issueChallenge(run, expected.sampleNumber, expected.challenge.id);
      if (!current(run)) return;
      setCapture(next);
      setPhase('capturing');
    } catch (cause) {
      failBeforeSubmission(run, errorMessage(cause));
      throw cause;
    } finally {
      run.busy = false;
    }
  }

  async function acceptCapture(
    expected: CaptureView,
    result: FaceScannerResult,
  ): Promise<void> {
    const run = runRef.current;
    // Scanner hands over ownership of the descriptor. Copy it once, then
    // clear that input regardless of acceptance. Never retain photos.
    if (!run || !current(run) || run.busy || run.submitStarted ||
        run.enrollmentId !== expected.enrollmentId ||
        run.challenge?.id !== expected.challenge.id ||
        run.samples.length + 1 !== expected.sampleNumber) {
      result.descriptor.fill(0);
      throw new EnrollmentRequestError('This capture session has ended.');
    }

    run.busy = true;
    let descriptor: FaceDescriptor | null = null;
    let added = false;
    try {
      if (result.captureChecks !== 'completed' ||
          result.modelId !== FACE_MODEL_ID ||
          result.sampleCount !== PROBES_PER_SAMPLE ||
          !Number.isFinite(result.maximumPairDistance) ||
          result.maximumPairDistance < 0 ||
          result.maximumPairDistance > DEFAULT_PROBE_CONSISTENCY_THRESHOLD ||
          !Number.isFinite(result.sampleDurationMs) ||
          result.sampleDurationMs < MIN_SAMPLE_DURATION_MS ||
          result.sampleDurationMs > MAX_SAMPLE_DURATION_MS ||
          performance.now() >= run.deadline ||
          result.photo !== null ||
          result.challengeId !== expected.challenge.id ||
          Date.now() >= expected.challenge.expiresAt ||
          !hasExpectedChallenges(result.completedChallenges, expected.challenge.challenges) ||
          !Number.isFinite(result.durationMs) || result.durationMs <= 0 ||
          result.durationMs > 65_000 ||
          !isValidFaceDescriptor(result.descriptor)) {
        throw new EnrollmentRequestError(
          'The capture is invalid or expired. Please start a new enrollment.',
        );
      }

      descriptor = toFaceDescriptor(result.descriptor);
      result.descriptor.fill(0);

      // Compare only samples from THIS enrollment, never a database gallery.
      // This is a pilot consistency threshold, not a calibrated identity test.
      for (const previous of run.samples) {
        const distance = faceDescriptorDistance(descriptor, previous.descriptor);
        // Exact vector reuse is unexpected across independent groups. Reject
        // it as a quality/collection problem, not as a replay-proof mechanism.
        if (distance <= MIN_DISTINCT_SAMPLE_DISTANCE) {
          throw new EnrollmentRequestError(
            'Two capture groups produced an identical template. Start a fresh enrollment with new camera captures.',
          );
        }
        if (distance > ENROLLMENT_CONSISTENCY_THRESHOLD) {
          throw new EnrollmentRequestError(
            'The samples are inconsistent. Keep the same participant in view and start a new enrollment.',
          );
        }
      }

      run.samples.push({
        descriptor,
        challengeId: expected.challenge.id,
        completedChallenges: [...result.completedChallenges],
        durationMs: result.durationMs,
        sampleCount: result.sampleCount,
        maximumPairDistance: result.maximumPairDistance,
        sampleDurationMs: result.sampleDurationMs,
      });
      added = true;
      setCount(run.samples.length);
      setCapture(null);

      if (run.samples.length < SAMPLE_COUNT) {
        setPhase('advancing');
        const next = await issueChallenge(run, run.samples.length + 1, expected.challenge.id);
        if (!current(run)) return;
        setCapture(next);
        setPhase('capturing');
        return;
      }

      // Validate the local sample set before submitting the actual samples.
      // Backend independently validates numeric format, consistency and its
      // own selection/approval rules. Do not send a client "verified" flag.
      const selection = selectEnrollmentDescriptor(
        run.samples.map((sample) => sample.descriptor),
        ENROLLMENT_CONSISTENCY_THRESHOLD,
      );
      selection.descriptor.fill(0);

      if (!run.enrollmentId) {
        throw new EnrollmentRequestError('The enrollment session has ended.');
      }

      run.submitStarted = true;
      if (run.expiryTimer !== null) {
        window.clearTimeout(run.expiryTimer);
        run.expiryTimer = null;
      }
      setPhase('submitting');

      const payload = {
        action: 'submit-enrollment',
        modelId: FACE_MODEL_ID,
        studentId: run.studentId,
        enrollmentId: run.enrollmentId,
        samples: run.samples.map((sample) => ({
          descriptor: Array.from(sample.descriptor),
          challengeId: sample.challengeId,
          completedChallenges: [...sample.completedChallenges],
          durationMs: sample.durationMs,
          sampleCount: sample.sampleCount,
          maximumPairDistance: sample.maximumPairDistance,
          sampleDurationMs: sample.sampleDurationMs,
        })),
      };

      try {
        // faceRequest serializes synchronously before its first await.
        const pending = faceRequest(payload, run.controller.signal);
        for (const sample of payload.samples) sample.descriptor.fill(0);
        clearSamples(run);
        const response = await pending;
        if (!current(run)) return;
        applyReceipt(run, readReceipt(response, run, true));
      } finally {
        // Request serialization makes a temporary copy; clearing the typed
        // arrays and this request object is best-effort memory hygiene only.
        for (const sample of payload.samples) sample.descriptor.fill(0);
        clearSamples(run);
      }
    } catch (cause) {
      if (!current(run)) return;
      if (run.submitStarted) {
        // A failed/aborted HTTP response does not prove a failed database
        // commit. Keep only the enrollment ID, never re-send the templates.
        clearSamples(run);
        run.challenge = null;
        setCapture(null);
        setError('The final enrollment status could not be confirmed. Check its status before starting another enrollment.');
        setPhase('uncertain');
      } else {
        failBeforeSubmission(run, errorMessage(cause));
      }
    } finally {
      result.descriptor.fill(0);
      if (!added && descriptor) descriptor.fill(0);
      run.busy = false;
    }
  }

  async function checkStatus(): Promise<void> {
    const run = runRef.current;
    if (!run || !current(run) || !run.submitStarted || !run.enrollmentId || run.busy) return;
    run.busy = true;
    setPhase('checking');
    setError('');
    try {
      const response = await faceRequest({
        action: 'enrollment-status',
        modelId: FACE_MODEL_ID,
        studentId: run.studentId,
        enrollmentId: run.enrollmentId,
      }, run.controller.signal);
      if (!current(run)) return;
      applyReceipt(run, readReceipt(response, run));
    } catch {
      if (!current(run)) return;
      setError('The enrollment status could not be confirmed. Please check again or contact staff.');
      setPhase('uncertain');
    } finally {
      run.busy = false;
    }
  }

  function useAlternative(): void {
    if (runRef.current?.submitStarted) return;
    abandonBeforeSubmission();
    onAlternative?.();
  }

  const busy = phase === 'starting' || phase === 'advancing' || phase === 'submitting' ||
    phase === 'checking';
  const awaitingResult = phase === 'pending' || phase === 'uncertain' || phase === 'checking';
  const showSetup = phase === 'intro' || phase === 'error';

  return (
    <div className={className}>
      <section className="mx-auto w-full max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <header className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
          </div>
          {onCancel && phase !== 'submitting' && phase !== 'checking' && (
            <button
              type="button"
              aria-label="Close enrollment"
              onClick={() => {
                if (!awaitingResult) abandonBeforeSubmission();
                onCancel();
              }}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </header>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-2 flex items-center justify-between gap-3 text-sm font-medium text-slate-700">
            <span>Enrollment capture groups</span>
            <span className="tabular-nums">{count} of {SAMPLE_COUNT}</span>
          </div>
          <div className="grid grid-cols-3 gap-2" role="progressbar"
            aria-label="Enrollment samples captured" aria-valuemin={0}
            aria-valuemax={SAMPLE_COUNT} aria-valuenow={count}>
            {Array.from({ length: SAMPLE_COUNT }, (_, index) => (
              <div key={index}
                className={`h-2 rounded-full transition-colors ${index < count ? 'bg-teal-600' : 'bg-slate-200'}`}
              />
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Complete three separate challenges with the same consenting student.
            After each challenge, the scanner checks three fresh face images
            for consistency. Only the three representative templates are submitted.
          </p>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        )}

        {showSetup && (
          <div className="space-y-4">
            <div className="flex gap-3 rounded-xl border border-slate-200 p-4">
              <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-teal-700" aria-hidden="true" />
              <div className="space-y-2 text-sm leading-relaxed text-slate-700">
                <p className="font-semibold text-slate-900">Before you start</p>
                <p>
                  The camera generates numerical face templates for attendance enrollment.
                  This workflow does not save a face photo or video. Templates are sent
                  to the enrollment service for authorized processing and review.
                </p>
                <p>
                  Choose a well-lit area with one person in the camera view.
                  Ask staff how the templates will be protected, retained or deleted
                  and whether guardian permission is needed.
                </p>
              </div>
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-sm leading-relaxed text-slate-700">
              <input type="checkbox" checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-teal-600" />
              <span>
                I consent to face-template capture and submission for PSS Trust
                enrollment, or confirm that the participant and any required guardian
                have given the necessary permission.
              </span>
            </label>
            <button
              type="button"
              disabled={!consent}
              onClick={() => void startEnrollment()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              {phase === 'error' ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : null}
              {phase === 'error' ? 'Start new enrollment' : 'Begin enrollment'}
            </button>
          </div>
        )}

        {phase === 'capturing' && capture && (
          <FaceScanner
            key={`${capture.enrollmentId}:${capture.sampleNumber}:${capture.challenge.id}`}
            purpose="enrollment"
            title={`Capture group ${capture.sampleNumber} of ${SAMPLE_COUNT}`}
            challenge={capture.challenge}
            capturePhoto={false}
            onRequestNewChallenge={() => renewChallenge(capture)}
            onComplete={(result) => acceptCapture(capture, result)}
            onCancel={abandonBeforeSubmission}
            onAlternative={onAlternative ? useAlternative : undefined}
          />
        )}

        {busy && (
          <div className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-xl bg-slate-50 px-4 py-7 text-center" role="status" aria-live="polite">
            <Loader2 className="h-9 w-9 animate-spin text-teal-700 motion-reduce:animate-none" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-800">
              {phase === 'starting' ? 'Opening authorized enrollment…'
                : phase === 'advancing' ? 'Preparing the next capture…'
                : phase === 'submitting' ? 'Submitting face templates…'
                : 'Checking enrollment status…'}
            </p>
            {(phase === 'starting' || phase === 'advancing') && (
              <button type="button" onClick={abandonBeforeSubmission}
                className="text-sm font-medium text-slate-700 underline underline-offset-2">
                Cancel enrollment
              </button>
            )}
          </div>
        )}

        {(phase === 'pending' || phase === 'uncertain') && (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-5 text-center">
            <Clock className="mx-auto h-10 w-10 text-amber-600" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-slate-900">
              {phase === 'pending' ? 'Awaiting enrollment review' : 'Enrollment status is unknown'}
            </h3>
            <p className="text-sm leading-relaxed text-slate-600">
              {phase === 'pending'
                ? 'The service has received the templates for authorized review. Face attendance is not enabled by this submission.'
                : 'Do not repeat the capture until the server confirms whether the enrollment was saved.'}
            </p>
            <button type="button" onClick={() => void checkStatus()}
              className="mx-auto flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800">
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Check status
            </button>
            <p className="text-xs text-slate-500">If review is delayed or you close this page, ask the responsible staff member to check your enrollment status.</p>
          </div>
        )}

        {phase === 'success' && (
          <div className="space-y-3 rounded-xl border border-teal-200 bg-teal-50 p-6 text-center" role="status">
            <CheckCircle2 className="mx-auto h-14 w-14 text-teal-700" aria-hidden="true" />
            <h3 className="text-xl font-bold text-slate-900">Face enrollment confirmed</h3>
            <p className="text-sm text-slate-700">
              The enrollment service confirmed that the authorized face template was registered.
            </p>
            {(onSuccess || onComplete) && (
              <button type="button" onClick={notifySuccess}
                className="rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800">
                Continue
              </button>
            )}
          </div>
        )}

        {showSetup && (
          <div className="border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
            {onAlternative ? (
              <button type="button" onClick={useAlternative}
                className="text-sm font-medium text-teal-700 underline underline-offset-2 hover:text-teal-900">
                Use staff-assisted enrollment instead
              </button>
            ) : (
              <p>If you prefer not to use face recognition, ask staff for an alternative enrollment method.</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

