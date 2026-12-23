/**
 * PSS Trust — staging-pinned server-only face enrollment API (model v2).
 * This API matches the updated scanner and registration; three independent
 * groups of three client-observed frames, with only three representative
 * embeddings submitted. No paid service or browser face-model import.
 * This revision rejects the original production project and origin.
 * Do not enable face enrollment pending separate security, privacy,
 * consent and supervised workflow review. Review again before launch.
 *
 * Save at: api/face.ts
 * Route: POST /api/face
 *
 * Matches src/components/FaceRegistration.tsx. Intentionally disabled until
 * the private database migration and authenticated session issuer are ready.
 * No browser-to-biometric-table writes. No public photos. No paid face API.
 *
 * SERVER ENVIRONMENT (Vercel; never put the secret in a VITE_ variable):
 *   SUPABASE_URL=https://jlphusmospcbvjqmxlnp.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY (staging service_role JWT or secret key)
 *   SUPABASE_ANON_KEY (staging anon JWT or publishable key)
 *   PSS_FACE_APP_ORIGIN (exact separate HTTPS staging *.vercel.app origin)
 *   PSS_AUTH_ENABLED=false (until authenticated staging cutover is tested)
 *   PSS_FACE_ENABLED=false (until a separately approved face-enrollment pilot)
 *   Never reuse production credentials or real student biometrics for staging.
 *   No VITE_* fallback.
 *
 * AUTH CONTRACT:
 * A separate, repaired authentication/onboarding flow must issue a random
 * 32-byte base64url cookie named __Host-pss-session, with Secure, HttpOnly,
 * SameSite=Strict, Path=/ and an appropriate short lifetime (no Domain).
 * Store only SHA-256(cookie value as UTF-8) in the private session table.
 * Existing localStorage roles, supplied student IDs, public signup codes and
 * the old OTP success response are NOT authenticated sessions.
 *
 * DATABASE CONTRACT (next migration, transactional and service-role-only):
 * public.pss_face_enrollment_v2(p_session_hash text, p_operation jsonb) -> jsonb
 * A separate versioned RPC deliberately does not fall back to the old RPC.
 * All HTTP actions (including find/review) require modelId = MODEL_VERSION;
 * the request parser adds modelVersion to every DB operation.
 * The migration must set model_version at enrollment creation and verify
 * the persisted value for every issue, submit, status, cancel, find and review.
 * Return modelId from the persisted record, NEVER from the caller or a constant
 * alone. Existing legacy runs/templates must not be relabelled as model v2.
 *
 * p_operation contains a validated action + studentId and, as appropriate:
 *   begin-enrollment: enrollmentId, challenge {id,challenges,ttlSeconds}
 *   issue-enrollment-challenge: enrollmentId, sampleNumber,
 *                             previousChallengeId, challenge proposal
 *   submit-enrollment: enrollmentId, samples [{challengeId,
 *                      completedChallenges,durationMs,sampleCount,
 *                      maximumPairDistance,sampleDurationMs}], faceDescriptor,
 *                      modelVersion, consistencyThreshold
 *                      (only one selected vector, no raw sample vectors)
 *   enrollment-status / cancel-enrollment: enrollmentId
 *   find-enrollment: studentId
 *   review-enrollment: enrollmentId, decision, attestation (approve only)
 *
 * DB returns either:
 *   {ok:true,studentId,enrollmentId,modelId,sampleNumber,challenge:
 *        {id,challenges,expiresAt}}                        for begin/issue
 *   {ok:true,studentId,enrollmentId,modelId,status}       for other actions
 *   {ok:false,errorCode:<one of ERROR_MAP>}                for rejections
 *
 * The DB function MUST, within one transaction:
 *   1. Resolve the hashed cookie to a nonexpired/nonrevoked server session;
 *      check target-student authority, branch/role and stored consent.
 *      A studentId or a client-supplied role is never permission.
 *   2. Lock the student/enrollment rows and apply persistent rate limits
 *      per actor and student (not process-memory rate limits).
 *      Don't create a second enrollment while a review is pending.
 *   3. Generate expiry using DB time: at most 15 minutes per capture
 *      enrollment and 4 minutes per challenge. Bind challenge IDs/plans
 *      to session, actor, student, enrollment and ordered sample slot.
 *      Renewing a slot invalidates its old challenge. Advancing one slot
 *      seals the previous unexpired challenge; sealing is NOT proof of
 *      capture. Require all three correct, ordered, unique challenges on
 *      submit, the last unexpired, and atomically consume them. Enforce
 *      the current model per persisted enrollment; reject old/mixed-model
 *      rows instead of re-labelling. Check new capture metadata shape/ranges;
 *      it is still client-reported and cannot establish fresh frames.
 *   4. Store ONLY the server-selected descriptor in a private pending
 *      review record; do not activate a template on submission.
 *      Never store a submitted photo or video. Bound pending retention.
 *   5. Re-check an authorized staff reviewer's scope, independently
 *      recorded in-person supervision, identity and consent before
 *      approval; attestations from clients alone are not sufficient.
 *      Atomically upsert attendance_faces and return "registered" only
 *      after a genuine approved commit. Cancel/reject/expire securely,
 *      clear pending templates and retain minimal audit metadata.
 *   6. Return only the controlled response fields above. Never return
 *      descriptors, identifying face images, session hashes or DB errors.
 *      Restrict EXECUTE to service_role; revoke public/anon/authenticated
 *      grants on biometric, session, enrollment and challenge state.
 *
 * IMPORTANT: Browser-reported challenge completions are untrusted.
 * This server checks request integrity, authorization (via the DB
 * transaction), consistency and challenge sequencing. Neither 2-D
 * descriptors nor this endpoint constitute independent presentation-attack
 * detection or physical depth measurement. No automatic attendance action
 * is implemented here. Supervised enrollment is required before approval.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createHash, randomInt, randomUUID } from 'node:crypto';

const SESSION_COOKIE = '__Host-pss-session';
const PRODUCTION_ORIGIN = 'https://pss-trust.vercel.app';
const STAGING_PROJECT_REF = 'jlphusmospcbvjqmxlnp';
const STAGING_SUPABASE_ORIGIN = `https://${STAGING_PROJECT_REF}.supabase.co`;
const DATABASE_FUNCTION = 'pss_face_enrollment_v2';
const SAMPLE_COUNT = 3;
const PROBES_PER_SAMPLE = 3;
const MIN_SAMPLE_DURATION_MS = 200;
const MAX_SAMPLE_DURATION_MS = 6000;
const MIN_DISTINCT_SAMPLE_DISTANCE = 1e-8;
const DESCRIPTOR_LENGTH = 128;
const CHALLENGE_TTL_SECONDS = 240;
const MAX_CAPTURE_DURATION_MS = 65_000;
const MAX_BODY_BYTES = 48 * 1024;
const DATABASE_TIMEOUT_MS = 12_000;

// Starting value for a supervised pilot. Must be calibrated with consented
// representative data before using any similarity threshold in production.
const CONSISTENCY_THRESHOLD = 0.45;
const MODEL_VERSION = 'pss-face-128-ssd68-dlib-tfjs4-pilot-v1' as const;

const CHALLENGES = ['blink', 'turn-left', 'turn-right', 'move-closer'] as const;
type ChallengeName = (typeof CHALLENGES)[number];
type EnrollmentStatus = 'registered' | 'pending-review' | 'rejected' | 'expired' | 'cancelled';

type RecordValue = Record<string, unknown>;

type ChallengeProposal = {
  id: string;
  challenges: ChallengeName[];
  ttlSeconds: number;
};

type CaptureSample = {
  descriptor: number[];
  challengeId: string;
  completedChallenges: ChallengeName[];
  durationMs: number;
  sampleCount: number;
  maximumPairDistance: number;
  sampleDurationMs: number;
};

type EnrollmentOperation = { modelVersion: typeof MODEL_VERSION } & (
  | {
      action: 'begin-enrollment';
      studentId: string;
      enrollmentId: string;
      challenge: ChallengeProposal;
    }
  | {
      action: 'issue-enrollment-challenge';
      studentId: string;
      enrollmentId: string;
      sampleNumber: number;
      previousChallengeId: string;
      challenge: ChallengeProposal;
    }
  | {
      action: 'submit-enrollment';
      studentId: string;
      enrollmentId: string;
      samples: Omit<CaptureSample, 'descriptor'>[];
      faceDescriptor: number[];
      consistencyThreshold: number;
    }
  | {
      action: 'enrollment-status' | 'cancel-enrollment';
      studentId: string;
      enrollmentId: string;
    }
  | {
      action: 'find-enrollment';
      studentId: string;
    }
  | {
      action: 'review-enrollment';
      studentId: string;
      enrollmentId: string;
      decision: 'approve' | 'reject';
      attestation?: {
        inPersonIdentityConfirmed: true;
        supervisedCaptureConfirmed: true;
        consentConfirmed: true;
      };
    });

const ERROR_MAP = {
  unauthenticated: [401, 'An authenticated session is required.'],
  forbidden: [403, 'This enrollment is not authorized.'],
  consent_required: [403, 'Enrollment requires documented consent.'],
  not_found: [409, 'This enrollment is not available.'],
  session_conflict: [409, 'An enrollment already exists or needs review.'],
  invalid_state: [409, 'This enrollment is no longer in the expected state.'],
  invalid_challenge: [409, 'The capture challenge is no longer valid.'],
  challenge_expired: [410, 'The capture challenge has expired.'],
  enrollment_expired: [410, 'The enrollment has expired.'],
  invalid_samples: [400, 'The capture samples could not be accepted.'],
  incompatible_model: [409, 'This enrollment belongs to a different face model. A new authorized enrollment is required.'],
  review_required: [403, 'Authorized in-person review is required.'],
  rate_limited: [429, 'Too many requests. Please wait before trying again.'],
  not_ready: [503, 'The face enrollment service is not available yet.'],
  internal: [503, 'The enrollment service is temporarily unavailable.'],
} as const;

class RequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'RequestError';
    this.status = status;
    this.code = code;
  }
}

function unavailable(): RequestError {
  return new RequestError(503, 'service-unavailable', 'The face enrollment service is not available yet.');
}

function invalidRequest(message = 'Invalid enrollment request.'): RequestError {
  return new RequestError(400, 'invalid-request', message);
}

// Deliberately pin this staging release to the independently created
// staging Supabase project. Never resolve a browser VITE_* fallback.
function supabaseUrl(): string {
  const raw = process.env.SUPABASE_URL;
  if (raw !== STAGING_SUPABASE_ORIGIN &&
      raw !== STAGING_SUPABASE_ORIGIN + '/') throw unavailable();
  return STAGING_SUPABASE_ORIGIN;
}

function keyMatchesConfig(key: string, role: 'anon' | 'service_role'): boolean {
  if (!key || key.length > 16384) return false;
  const prefix = role === 'anon' ? 'sb_publishable_' : 'sb_secret_';
  // New keys are opaque; the pinned project must validate them at runtime.
  if (key.startsWith(prefix)) return /^[A-Za-z0-9_-]+$/.test(key.slice(prefix.length));
  // For legacy JWT keys, reject an obviously wrong project or role before
  // transmitting it. This is only a configuration sanity check, NOT JWT
  // verification or user authentication. Supabase verifies the signature.
  const parts = key.split('.');
  if (parts.length !== 3 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) return false;
  try {
    const claims: unknown = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return isRecord(claims) && claims.ref === STAGING_PROJECT_REF && claims.role === role;
  } catch {
    return false;
  }
}

function stagingKeys(): { serviceKey: string; publicKey: string } {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publicKey = process.env.SUPABASE_ANON_KEY;
  if (!serviceKey || !publicKey || serviceKey === publicKey ||
      !keyMatchesConfig(serviceKey, 'service_role') ||
      !keyMatchesConfig(publicKey, 'anon')) throw unavailable();
  return { serviceKey, publicKey };
}

function assertStagingDatabase(): void {
  supabaseUrl();
  stagingKeys();
}

function timedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const rawUrl = typeof input === 'string' ? input :
    input instanceof URL ? input.href : input.url;
  const url = new URL(rawUrl);
  // Never follow redirects or send Supabase credentials/passwords to
  // another origin, even if a downstream library constructs a different URL.
  if (url.origin !== supabaseUrl() || url.username || url.password) throw unavailable();
  const deadline = AbortSignal.timeout(DATABASE_TIMEOUT_MS);
  const signal = init?.signal
    ? AbortSignal.any([init.signal, deadline])
    : deadline;
  return fetch(input, { ...init, signal, redirect: 'error' });
}

function database(): SupabaseClient {
  const url = supabaseUrl();
  const { serviceKey } = stagingKeys();
  try {
    // Create a server-only client with the currently validated staging
    // credentials. Never reuse a client created with another environment.
    return createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: { fetch: timedFetch },
    });
  } catch {
    throw unavailable();
  }
}

function isRecord(value: unknown): value is RecordValue {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/** IDs in the existing PSS schema are UUIDs, not login credentials. */
function isUuid(value: unknown): value is string {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function uuid(value: unknown): string {
  if (!isUuid(value)) throw invalidRequest();
  return value.toLowerCase();
}

function header(req: VercelRequest, name: string): string | undefined {
  const value = req.headers[name.toLowerCase()];
  return typeof value === 'string' ? value : undefined;
}

function trustedOrigin(): string {
  const raw = process.env.PSS_FACE_APP_ORIGIN;
  if (!raw) throw unavailable();
  try {
    const url = new URL(raw);
    // Match the UI's exact staging-origin configuration. No production
    // default, custom port, credentials, path, query or fragment.
    if (url.protocol !== 'https:' ||
        !url.hostname.endsWith('.vercel.app') ||
        url.port !== '' || url.origin !== raw ||
        url.origin === PRODUCTION_ORIGIN) throw unavailable();
    return url.origin;
  } catch {
    throw unavailable();
  }
}

function checkRequestOrigin(req: VercelRequest): void {
  const origin = trustedOrigin();
  // Vercel supplies Host for the actual domain accessed. Check that as
  // well as the browser Origin; Origin alone is not a deployment guard.
  if (header(req, 'origin') !== origin ||
      header(req, 'host') !== new URL(origin).host) {
    throw new RequestError(403, 'forbidden-origin', 'The request origin is not authorized.');
  }
  const site = header(req, 'sec-fetch-site');
  if (site !== undefined && site !== 'same-origin') {
    throw new RequestError(403, 'forbidden-origin', 'The request origin is not authorized.');
  }
}

function sessionHash(req: VercelRequest): string {
  const raw = header(req, 'cookie');
  const denied = () => new RequestError(401, 'authentication-required', 'An authenticated session is required.');
  if (!raw || raw.length > 16_384) throw denied();

  // Parse ONLY this exact cookie. Reject duplicate cookies instead of
  // accepting a potentially ambiguous value from req.cookies.
  const values: string[] = [];
  for (const part of raw.split(';')) {
    const item = part.trim();
    const separator = item.indexOf('=');
    if (separator < 0) continue;
    if (item.slice(0, separator) === SESSION_COOKIE) {
      values.push(item.slice(separator + 1));
    }
  }

  if (values.length !== 1 || !/^[A-Za-z0-9_-]{43}$/.test(values[0])) {
    throw denied();
  }
  const token = values[0];
  const bytes = Buffer.from(token, 'base64url');
  // Canonical 32-byte random-token encoding. Do not decode arbitrary URLs
  // or accept session tokens supplied in query parameters or JSON.
  if (bytes.length !== 32 || bytes.toString('base64url') !== token) {
    bytes.fill(0);
    throw denied();
  }
  bytes.fill(0);

  // This is merely the lookup digest; it does not establish authentication.
  // A valid private session + scope MUST be verified by the DB transaction.
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

function readBody(req: VercelRequest): RecordValue {
  const contentType = header(req, 'content-type')?.split(';', 1)[0].trim().toLowerCase();
  if (contentType !== 'application/json') {
    throw new RequestError(415, 'unsupported-content-type', 'Use application/json.');
  }

  const length = header(req, 'content-length');
  if (length !== undefined && (!/^\d+$/.test(length) ||
      !Number.isSafeInteger(Number(length)))) throw invalidRequest();
  if (length !== undefined && Number(length) > MAX_BODY_BYTES) {
    throw new RequestError(413, 'request-too-large', 'The request is too large.');
  }

  let value: unknown = req.body;
  try {
    if (Buffer.isBuffer(value)) {
      if (value.length > MAX_BODY_BYTES) {
        throw new RequestError(413, 'request-too-large', 'The request is too large.');
      }
      value = JSON.parse(value.toString('utf8'));
    } else if (typeof value === 'string') {
      if (Buffer.byteLength(value, 'utf8') > MAX_BODY_BYTES) {
        throw new RequestError(413, 'request-too-large', 'The request is too large.');
      }
      value = JSON.parse(value);
    } else {
      const serialized = JSON.stringify(value);
      if (typeof serialized !== 'string') throw invalidRequest();
      if (Buffer.byteLength(serialized, 'utf8') > MAX_BODY_BYTES) {
        throw new RequestError(413, 'request-too-large', 'The request is too large.');
      }
    }
  } catch (cause) {
    if (cause instanceof RequestError) throw cause;
    throw invalidRequest();
  }
  if (!isRecord(value)) throw invalidRequest();
  return value;
}

function exactFields(body: RecordValue, allowed: readonly string[]): void {
  // Reject unexpected fields, including any client "isLive", "verified",
  // reviewer role, selected template, arbitrary expiry or student auth claim.
  if (Object.keys(body).length !== allowed.length ||
      Object.keys(body).some((key) => !allowed.includes(key)) ||
      allowed.some((key) => !Object.prototype.hasOwnProperty.call(body, key))) {
    throw invalidRequest();
  }
}

function proposal(): ChallengeProposal {
  const plan: ChallengeName[] = [
    'blink',
    randomInt(2) === 0 ? 'turn-left' : 'turn-right',
    'move-closer',
  ];
  // Cryptographically sampled unbiased shuffle; client cannot choose the plan.
  for (let i = plan.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [plan[i], plan[j]] = [plan[j], plan[i]];
  }
  return { id: randomUUID(), challenges: plan, ttlSeconds: CHALLENGE_TTL_SECONDS };
}

function isChallengeName(value: unknown): value is ChallengeName {
  return CHALLENGES.includes(value as ChallengeName);
}

function validPlan(value: unknown): value is ChallengeName[] {
  return Array.isArray(value) && value.length === 3 &&
    Array.from(value).every(isChallengeName) && new Set(value).size === 3 &&
    value.includes('blink') &&
    value.includes('move-closer') &&
    value.some((item) => item === 'turn-left' || item === 'turn-right');
}

function samePlan(a: readonly ChallengeName[], b: readonly ChallengeName[]): boolean {
  return a.length === b.length && a.every((name, index) => name === b[index]);
}

function readDescriptor(value: unknown): number[] {
  if (!Array.isArray(value) || value.length !== DESCRIPTOR_LENGTH) {
    throw invalidRequest('A compatible face template is required.');
  }

  const descriptor: number[] = [];
  let normSquared = 0;

  for (const coordinate of value) {
    if (typeof coordinate !== 'number' || !Number.isFinite(coordinate) ||
        Math.abs(coordinate) > 100) {
      descriptor.fill(0);
      throw invalidRequest('A compatible face template is required.');
    }
    // Preserve the original face-api.js Float32 embedding convention.
    // Never normalize or hash the descriptor as a matching template.
    const normalized = Math.fround(coordinate);
    descriptor.push(normalized);
    normSquared += normalized * normalized;
  }

  if (!Number.isFinite(normSquared) || normSquared <= 1e-12) {
    descriptor.fill(0);
    throw invalidRequest('A compatible face template is required.');
  }
  return descriptor;
}

function readSample(value: unknown): CaptureSample {
  if (!isRecord(value)) throw invalidRequest();
  exactFields(value, [
    'descriptor', 'challengeId', 'completedChallenges', 'durationMs',
    'sampleCount', 'maximumPairDistance', 'sampleDurationMs',
  ]);
  const challengeId = uuid(value.challengeId);
  if (!validPlan(value.completedChallenges) ||
      typeof value.durationMs !== 'number' ||
      !Number.isFinite(value.durationMs) ||
      value.durationMs <= 0 || value.durationMs > MAX_CAPTURE_DURATION_MS ||
      value.sampleCount !== PROBES_PER_SAMPLE ||
      typeof value.maximumPairDistance !== 'number' ||
      !Number.isFinite(value.maximumPairDistance) ||
      value.maximumPairDistance < 0 ||
      value.maximumPairDistance > CONSISTENCY_THRESHOLD ||
      typeof value.sampleDurationMs !== 'number' ||
      !Number.isFinite(value.sampleDurationMs) ||
      value.sampleDurationMs < MIN_SAMPLE_DURATION_MS ||
      value.sampleDurationMs > MAX_SAMPLE_DURATION_MS) {
    throw invalidRequest('The capture metadata could not be accepted.');
  }
  return {
    descriptor: readDescriptor(value.descriptor),
    challengeId,
    completedChallenges: [...value.completedChallenges],
    durationMs: value.durationMs,
    sampleCount: value.sampleCount,
    maximumPairDistance: value.maximumPairDistance,
    sampleDurationMs: value.sampleDurationMs,
  };
}

function distance(a: readonly number[], b: readonly number[]): number {
  let squared = 0;
  for (let i = 0; i < DESCRIPTOR_LENGTH; i += 1) {
    const difference = a[i] - b[i];
    squared += difference * difference;
  }
  return Math.sqrt(squared);
}

/** Validate consistency between the same participant's three captures. */
function selectTemplate(samples: readonly CaptureSample[]): number[] {
  if (samples.length !== SAMPLE_COUNT) throw invalidRequest();
  const sums = samples.map(() => 0);

  for (let i = 0; i < samples.length; i += 1) {
    for (let j = i + 1; j < samples.length; j += 1) {
      const d = distance(samples[i].descriptor, samples[j].descriptor);
      // Reject identical medoids in independently challenged groups as a
      // collection-quality problem, not a complete anti-replay defense.
      if (d <= MIN_DISTINCT_SAMPLE_DISTANCE) {
        throw new RequestError(400, 'duplicate-samples',
          'Repeated face samples are not accepted. Start a new supervised capture.');
      }
      if (!Number.isFinite(d) || d > CONSISTENCY_THRESHOLD) {
        throw new RequestError(
          400, 'inconsistent-samples',
          'The face samples are inconsistent. A new supervised capture is required.',
        );
      }
      sums[i] += d;
      sums[j] += d;
    }
  }

  let selectedIndex = 0;
  for (let i = 1; i < sums.length; i += 1) {
    if (sums[i] < sums[selectedIndex]) selectedIndex = i;
  }
  // Medoid: use a real captured sample, compatible with FLOAT8[] storage.
  // This consistency check is not a liveness or identity decision.
  return [...samples[selectedIndex].descriptor];
}

function readOperation(body: RecordValue): EnrollmentOperation {
  const studentId = uuid(body.studentId);
  if (body.modelId !== MODEL_VERSION) {
    throw new RequestError(400, 'incompatible-model',
      'Use the updated face model for this enrollment.');
  }
  const modelVersion = MODEL_VERSION;

  switch (body.action) {
    case 'begin-enrollment': {
      exactFields(body, ['action', 'studentId', 'modelId']);
      return {
        action: body.action,
        studentId,
        modelVersion,
        enrollmentId: randomUUID(),
        challenge: proposal(),
      };
    }

    case 'issue-enrollment-challenge': {
      exactFields(body, ['action', 'studentId', 'modelId', 'enrollmentId', 'sampleNumber', 'previousChallengeId']);
      if (typeof body.sampleNumber !== 'number' ||
          !Number.isInteger(body.sampleNumber) ||
          body.sampleNumber < 1 || body.sampleNumber > SAMPLE_COUNT) {
        throw invalidRequest();
      }
      return {
        action: body.action,
        studentId,
        modelVersion,
        enrollmentId: uuid(body.enrollmentId),
        sampleNumber: body.sampleNumber,
        previousChallengeId: uuid(body.previousChallengeId),
        challenge: proposal(),
      };
    }

    case 'submit-enrollment': {
      exactFields(body, ['action', 'studentId', 'modelId', 'enrollmentId', 'samples']);
      const enrollmentId = uuid(body.enrollmentId);
      if (!Array.isArray(body.samples) || body.samples.length !== SAMPLE_COUNT) {
        throw invalidRequest('Three capture samples are required.');
      }

      const samples: CaptureSample[] = [];
      try {
        for (const sample of body.samples) samples.push(readSample(sample));
        if (new Set(samples.map((sample) => sample.challengeId)).size !== SAMPLE_COUNT) {
          throw invalidRequest('Duplicate capture challenges are not accepted.');
        }
        const selected = selectTemplate(samples);

        return {
          action: body.action,
          studentId,
          modelVersion,
          enrollmentId,
          // Store no raw sample set. DB independently verifies the exact
          // server-issued challenge IDs, order, plans, scope and expiry.
          samples: samples.map(({
            challengeId, completedChallenges, durationMs,
            sampleCount, maximumPairDistance, sampleDurationMs,
          }) => ({
            challengeId,
            completedChallenges,
            durationMs,
            sampleCount,
            maximumPairDistance,
            sampleDurationMs,
          })),
          faceDescriptor: selected,
          consistencyThreshold: CONSISTENCY_THRESHOLD,
        };
      } finally {
        for (const sample of samples) sample.descriptor.fill(0);
      }
    }

    case 'enrollment-status':
    case 'cancel-enrollment': {
      exactFields(body, ['action', 'studentId', 'modelId', 'enrollmentId']);
      return {
        action: body.action,
        studentId,
        modelVersion,
        enrollmentId: uuid(body.enrollmentId),
      };
    }

    case 'find-enrollment': {
      exactFields(body, ['action', 'studentId', 'modelId']);
      // Future authenticated dashboard/status recovery; no gallery or list.
      return { action: body.action, studentId, modelVersion };
    }

    case 'review-enrollment': {
      const enrollmentId = uuid(body.enrollmentId);
      if (body.decision === 'reject') {
        exactFields(body, ['action', 'studentId', 'modelId', 'enrollmentId', 'decision']);
        return { action: body.action, studentId, modelVersion, enrollmentId, decision: 'reject' };
      }

      if (body.decision === 'approve') {
        exactFields(body, ['action', 'studentId', 'modelId', 'enrollmentId', 'decision', 'attestation']);
        if (!isRecord(body.attestation)) throw invalidRequest();
        exactFields(body.attestation, [
          'inPersonIdentityConfirmed', 'supervisedCaptureConfirmed', 'consentConfirmed',
        ]);
        if (body.attestation.inPersonIdentityConfirmed !== true ||
            body.attestation.supervisedCaptureConfirmed !== true ||
            body.attestation.consentConfirmed !== true) {
          throw new RequestError(403, 'review-required', 'Authorized in-person review is required.');
        }
        // The RPC still enforces reviewer authority AND independently
        // recorded supervision and consent. A boolean is never permission.
        return {
          action: body.action,
          studentId,
          modelVersion,
          enrollmentId,
          decision: 'approve',
          attestation: {
            inPersonIdentityConfirmed: true,
            supervisedCaptureConfirmed: true,
            consentConfirmed: true,
          },
        };
      }
      throw invalidRequest();
    }

    default:
      throw invalidRequest('Unsupported enrollment action.');
  }
}

function isStatus(value: unknown): value is EnrollmentStatus {
  return value === 'registered' || value === 'pending-review' ||
    value === 'rejected' || value === 'expired' || value === 'cancelled';
}

function databaseRejection(code: unknown): RequestError {
  if (typeof code === 'string' && Object.prototype.hasOwnProperty.call(ERROR_MAP, code)) {
    const [status, message] = ERROR_MAP[code as keyof typeof ERROR_MAP];
    return new RequestError(status, code, message);
  }
  return unavailable();
}

/** Only emit the whitelisted receipt/challenge fields, not raw RPC data. */
function readDatabaseResult(data: unknown, operation: EnrollmentOperation): RecordValue {
  if (!isRecord(data)) throw unavailable();
  if (data.ok === false) throw databaseRejection(data.errorCode);

  if (data.ok !== true || data.modelId !== operation.modelVersion ||
      !isUuid(data.studentId) ||
      data.studentId.toLowerCase() !== operation.studentId ||
      !isUuid(data.enrollmentId) ||
      ('enrollmentId' in operation &&
        data.enrollmentId.toLowerCase() !== operation.enrollmentId)) {
    throw unavailable();
  }

  const identity = {
    studentId: operation.studentId,
    enrollmentId: data.enrollmentId.toLowerCase(),
    modelId: data.modelId as typeof MODEL_VERSION,
  };

  if (operation.action === 'begin-enrollment' ||
      operation.action === 'issue-enrollment-challenge') {
    const number = operation.action === 'begin-enrollment' ? 1 : operation.sampleNumber;
    const challenge = data.challenge;
    const now = Date.now();
    if (data.sampleNumber !== number || !isRecord(challenge) ||
        challenge.id !== operation.challenge.id ||
        !validPlan(challenge.challenges) ||
        !samePlan(challenge.challenges, operation.challenge.challenges) ||
        typeof challenge.expiresAt !== 'number' ||
        !Number.isSafeInteger(challenge.expiresAt) || challenge.expiresAt <= now ||
        challenge.expiresAt > now + CHALLENGE_TTL_SECONDS * 1000 + 5_000) {
      throw unavailable();
    }
    return {
      ...identity,
      sampleNumber: number,
      challenge: {
        id: operation.challenge.id,
        challenges: [...operation.challenge.challenges],
        expiresAt: challenge.expiresAt,
      },
    };
  }

  if (!isStatus(data.status)) throw unavailable();
  // No auto-approval from a client submission. Only a reviewed/committed
  // enrollment may ever have a "registered" receipt from status/review.
  if (operation.action === 'submit-enrollment' && data.status !== 'pending-review') {
    throw unavailable();
  }
  if (operation.action === 'cancel-enrollment' && data.status !== 'cancelled') {
    throw unavailable();
  }
  if (operation.action === 'review-enrollment' &&
      data.status !== (operation.decision === 'approve' ? 'registered' : 'rejected')) {
    throw unavailable();
  }

  return { ...identity, status: data.status };
}

function setResponseHeaders(res: VercelResponse): void {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Vary', 'Origin, Cookie');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

function sendError(res: VercelResponse, error: unknown): void {
  const safe = error instanceof RequestError ? error : unavailable();
  if (safe.status === 429) res.setHeader('Retry-After', '60');
  res.status(safe.status).json({ error: safe.message, code: safe.code });
}

function clearTemplate(operation: EnrollmentOperation | null, body: RecordValue | null): void {
  // Best effort only; JavaScript cannot guarantee erasure of copies created
  // by JSON serialization, by the HTTP runtime or by the database client.
  if (operation?.action === 'submit-enrollment') operation.faceDescriptor.fill(0);
  if (body && Array.isArray(body.samples)) {
    for (const item of body.samples) {
      if (isRecord(item) && Array.isArray(item.descriptor)) item.descriptor.fill(0);
    }
  }
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
): Promise<void> {
  setResponseHeaders(res);

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.', code: 'method-not-allowed' });
    return;
  }

  let operation: EnrollmentOperation | null = null;
  let body: RecordValue | null = null;

  try {
    checkRequestOrigin(req);
    assertStagingDatabase();

    // Fail closed until migration, private grants, consent, authenticated
    // session issuer and supervised approval workflow are tested.
    if (process.env.PSS_AUTH_ENABLED !== 'true' ||
        process.env.PSS_FACE_ENABLED !== 'true') throw unavailable();

    const digest = sessionHash(req);
    body = readBody(req);
    operation = readOperation(body);
    // Independent server-selected vector is retained; the three submitted
    // vectors are no longer needed during the database call.
    clearTemplate(null, body);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), DATABASE_TIMEOUT_MS);

    try {
      const { data, error } = await database()
        .rpc(DATABASE_FUNCTION, {
          p_session_hash: digest,
          p_operation: operation,
        })
        .abortSignal(controller.signal);

      if (error || controller.signal.aborted) {
        // Never return/log SQL error text, session tokens or face templates.
        // An uncertain commit is resolved through enrollment-status, not by
        // automatically repeating a potentially committed write.
        throw unavailable();
      }
      const receipt = readDatabaseResult(data, operation);
      res.status(200).json(receipt);
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    sendError(res, error);
  } finally {
    clearTemplate(operation, body);
  }
}


