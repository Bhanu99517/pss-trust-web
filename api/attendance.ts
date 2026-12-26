/** Protected attendance history, staff controls, and restricted face self-checks. */
import { isIP } from 'node:net';
import { originalProject, serviceKey } from '../server/portalKeys.js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createHash, createHmac, randomBytes } from 'node:crypto';

const SESSION_COOKIE = '__Host-pss-session';
const PRODUCTION_ORIGIN = 'https://pss-trust.vercel.app';
const PRODUCTION_PROJECT_REF = originalProject;

// The application is pinned to the original project. Preview deployments cannot use it.
function targetProjectRef(): string {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') throw unavailable();
  return PRODUCTION_PROJECT_REF;
}
const RPC = 'pss_attendance_action';
const DB_TIMEOUT_MS = 12_000;
const MAX_BODY_BYTES = 16 * 1024;
const MAX_BRANCHES = 100;
const MAX_ROSTER = 50;
const MIN_YEAR = 2000;
const MAX_YEAR = 2099;

const STATUSES = ['present', 'absent', 'H', 'HP', 'W', 'E', 'unknown'] as const;
type AttendanceStatus = (typeof STATUSES)[number];
type JsonRecord = Record<string, unknown>;
type Operation =
  | { action: 'list-branches' }
  | { action: 'staff-roster'; branchName: string; search: string; afterStudentId: string | null; limit: number }
  | { action: 'my-history'; year: number }
  | { action: 'student-history'; studentId: string; year: number };

type Student = { studentId: string; trustId: string; fullName: string; branchName: string };
type RosterStudent = Student & { todayStatus: AttendanceStatus | null };
type Branch = { branchName: string; canView: boolean; canMark: boolean };
type HistoryRecord = { date: string; status: AttendanceStatus };
type Receipt =
  | { success: true; todayDate: string; branches: Branch[] }
  | { success: true; todayDate: string; branchName: string; students: RosterStudent[]; nextCursor: string | null }
  | { success: true; year: number; student: Student; records: HistoryRecord[] };

const ERROR_MAP = {
  student_unavailable: [404, 'Check the student ID or ask branch staff to confirm the face registration.'],
  no_geofence: [409, 'The branch location is missing or invalid. Ask the chairman to update the branch geofence.'],
  location_invalid: [422, 'Turn on precise location, check your device time and move nearer the branch centre.'],
  outside_branch: [403, 'You are outside the registered branch boundary. Try again at your own branch.'],
  scan_expired: [409, 'This scan expired or was already used. Search for the student again.'],
  consent_required: [403, 'Current permission for face attendance is required. Please contact branch staff.'],
  not_registered: [409, 'No usable face registration. Please contact branch staff.'],
  review_required: [409, 'Branch staff must review the original registration before use.'],
  invalid_date: [400, 'Choose the documented expiry date, from today to one year ahead.'],
  no_match: [422, 'The face did not match this ID. Check the ID and retry in good light.'],
  setup_required: [503, 'Face attendance setup is pending. Ask the administrator to install PSS-Face-Attendance.sql.'],
  unauthenticated: [401, 'A verified session is required. Please sign in again.'],
  forbidden: [403, 'Your account is not authorized for this attendance action.'],
  not_found: [403, 'Your account is not authorized for this attendance action.'],
  invalid_request: [400, 'Invalid attendance request.'],
  invalid_state: [409, 'Attendance could not be recorded in its current state.'],
  existing_record: [409, 'An attendance record already exists for this student and date. It was not changed.'],
  rate_limited: [429, 'Too many attendance requests. Please wait before retrying.'],
  not_ready: [503, 'Attendance is temporarily unavailable.'],
  internal: [503, 'Attendance is temporarily unavailable.'],
} as const;

class RequestError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'AttendanceRequestError';
    this.status = status;
    this.code = code;
  }
}

function unavailable(): RequestError {
  return new RequestError(503, 'service-unavailable', 'Attendance is temporarily unavailable. Please try again later or contact PSS Trust.');
}
function invalidRequest(): RequestError {
  return new RequestError(400, 'invalid-request', 'Invalid attendance request.');
}
function authRequired(): RequestError {
  return new RequestError(401, 'authentication-required', 'A verified session is required. Please sign in again.');
}

function isRecord(value: unknown): value is JsonRecord {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
function isUuid(value: unknown): value is string {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
function requestUuid(value: unknown): string {
  if (!isUuid(value)) throw invalidRequest();
  return value.toLowerCase();
}
function isStatus(value: unknown): value is AttendanceStatus {
  return typeof value === 'string' && (STATUSES as readonly string[]).includes(value);
}
function textField(value: unknown, max: number, allowEmpty = false): value is string {
  return typeof value === 'string' && value.length <= max &&
    (allowEmpty || value.trim().length > 0) &&
    !/[\u0000-\u001F\u007F-\u009F]/.test(value);
}
function requestText(value: unknown, max: number, allowEmpty = false): string {
  if (!textField(value, max, allowEmpty)) throw invalidRequest();
  const text = value.trim();
  if (!allowEmpty && !text) throw invalidRequest();
  return text;
}
function yearValue(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < MIN_YEAR || value > MAX_YEAR) {
    throw invalidRequest();
  }
  return value;
}

function fields(value: JsonRecord, expected: readonly string[]): void {
  const keys = Object.keys(value);
  if (keys.length !== expected.length ||
      keys.some(key => !expected.includes(key)) ||
      expected.some(key => !Object.prototype.hasOwnProperty.call(value, key))) {
    throw invalidRequest();
  }
}

function header(req: VercelRequest, name: string): string | undefined {
  const value = req.headers[name.toLowerCase()];
  return typeof value === 'string' ? value : undefined;
}

function trustedOrigin(): string {
  targetProjectRef();
  return PRODUCTION_ORIGIN;
}

function assertSameOrigin(req: VercelRequest): void {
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

/**
 * A canonical cookie digest is not authentication by itself. The database
 * must validate the corresponding current, OTP-verified session inside the
 * attendance transaction. Reject query/body tokens and duplicate cookies.
 */
function sessionHash(req: VercelRequest): string {
  const raw = header(req, 'cookie');
  if (!raw || raw.length > 16_384) throw authRequired();
  const tokens: string[] = [];
  for (const part of raw.split(';')) {
    const item = part.trim();
    const i = item.indexOf('=');
    if (i >= 0 && item.slice(0, i) === SESSION_COOKIE) tokens.push(item.slice(i + 1));
  }
  if (tokens.length !== 1 || !/^[A-Za-z0-9_-]{43}$/.test(tokens[0])) throw authRequired();

  const token = tokens[0];
  const bytes = Buffer.from(token, 'base64url');
  const canonical = bytes.length === 32 && bytes.toString('base64url') === token;
  bytes.fill(0);
  if (!canonical) throw authRequired();
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

// Pin each deployment target to its intended Supabase project.
// Never resolve a browser VITE_* fallback.
function supabaseUrl(): string {
  const expected = `https://${targetProjectRef()}.supabase.co`;
  // The original database URL is fixed; no deployment variable needed.
  return expected;
}

function timedFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const rawUrl = typeof input === 'string' ? input :
    input instanceof URL ? input.href : input.url;
  const url = new URL(rawUrl);
  // Never follow redirects or send Supabase credentials/passwords to
  // another origin, even if a downstream library constructs a different URL.
  if (url.origin !== supabaseUrl() || url.username || url.password) throw unavailable();
  const deadline = AbortSignal.timeout(DB_TIMEOUT_MS);
  const signal = init?.signal
    ? AbortSignal.any([init.signal, deadline])
    : deadline;
  return fetch(input, { ...init, signal, redirect: 'error' });
}

function database(): SupabaseClient {
  const url = supabaseUrl();
  const key = serviceKey();
  if (!key) throw unavailable();
  try {
    // Create a server-only client with the currently validated target
    // credentials. Never reuse a client created with another environment.
    return createClient(url, key, {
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

function readBody(req: VercelRequest): JsonRecord {
  const type = header(req, 'content-type')?.split(';', 1)[0].trim().toLowerCase();
  if (type !== 'application/json') {
    throw new RequestError(415, 'unsupported-content-type', 'Use application/json.');
  }
  const length = header(req, 'content-length');
  if (length !== undefined && (!/^\d+$/.test(length) || !Number.isSafeInteger(Number(length)))) {
    throw invalidRequest();
  }
  if (length !== undefined && Number(length) > MAX_BODY_BYTES) {
    throw new RequestError(413, 'request-too-large', 'The request is too large.');
  }

  let body: unknown = req.body;
  try {
    if (Buffer.isBuffer(body)) {
      if (body.length > MAX_BODY_BYTES) throw new RequestError(413, 'request-too-large', 'The request is too large.');
      body = JSON.parse(body.toString('utf8'));
    } else if (typeof body === 'string') {
      if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) throw new RequestError(413, 'request-too-large', 'The request is too large.');
      body = JSON.parse(body);
    } else {
      const json = JSON.stringify(body);
      if (typeof json !== 'string') throw invalidRequest();
      if (Buffer.byteLength(json, 'utf8') > MAX_BODY_BYTES) throw new RequestError(413, 'request-too-large', 'The request is too large.');
    }
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw invalidRequest();
  }
  if (!isRecord(body)) throw invalidRequest();
  return body;
}

function readOperation(body: JsonRecord): Operation {
  switch (body.action) {
    case 'list-branches':
      fields(body, ['action']);
      return { action: body.action };

    case 'staff-roster':
      fields(body, ['action', 'branchName', 'search', 'afterStudentId', 'limit']);
      if (typeof body.limit !== 'number' || !Number.isInteger(body.limit) ||
          body.limit < 1 || body.limit > MAX_ROSTER) throw invalidRequest();
      return {
        action: body.action,
        branchName: requestText(body.branchName, 120),
        search: requestText(body.search, 80, true),
        afterStudentId: body.afterStudentId === null ? null : requestUuid(body.afterStudentId),
        limit: body.limit,
      };

    case 'my-history':
      fields(body, ['action', 'year']);
      return { action: body.action, year: yearValue(body.year) };

    case 'student-history':
      fields(body, ['action', 'studentId', 'year']);
      return { action: body.action, studentId: requestUuid(body.studentId), year: yearValue(body.year) };

    default:
      throw invalidRequest();
  }
}

/** Real calendar date, not a permissive Date.parse() normalization. */
function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  if (year < MIN_YEAR || year > MAX_YEAR) return false;
  const parsed = new Date(value + 'T00:00:00.000Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function receiptDate(value: unknown): string {
  if (!isDate(value)) throw unavailable();
  return value;
}

function readStudent(value: unknown): Student {
  if (!isRecord(value) || !isUuid(value.studentId) ||
      !textField(value.trustId, 80) ||
      !textField(value.fullName, 200) || !textField(value.branchName, 120)) {
    throw unavailable();
  }
  return {
    studentId: value.studentId.toLowerCase(),
    trustId: value.trustId,
    fullName: value.fullName,
    branchName: value.branchName,
  };
}

function readRosterStudent(value: unknown): RosterStudent {
  if (!isRecord(value)) throw unavailable();

  const status = value.todayStatus;
  if (status === null) {
    return { ...readStudent(value), todayStatus: null };
  }
  if (!isStatus(status)) throw unavailable();
  return { ...readStudent(value), todayStatus: status };
}

function readBranch(value: unknown): Branch {
  if (!isRecord(value) || !textField(value.branchName, 120) ||
      typeof value.canView !== 'boolean' || typeof value.canMark !== 'boolean' ||
      !value.canView) throw unavailable();
  return { branchName: value.branchName, canView: value.canView, canMark: value.canMark };
}

function readHistoryRecord(value: unknown, year: number): HistoryRecord {
  if (!isRecord(value) || !isDate(value.date) ||
      Number(value.date.slice(0, 4)) !== year || !isStatus(value.status)) throw unavailable();
  return { date: value.date, status: value.status };
}

function databaseRejection(code: unknown): RequestError {
  if (typeof code === 'string' && Object.prototype.hasOwnProperty.call(ERROR_MAP, code)) {
    const [status, message] = ERROR_MAP[code as keyof typeof ERROR_MAP];
    // Do not disclose whether a target student exists outside staff scope.
    return new RequestError(status, code === 'not_found' ? 'forbidden' : code, message);
  }
  return unavailable();
}

/**
 * Reconstruct an allowlisted reply; never forward arbitrary SQL JSON or
 * credentials/PII the database may accidentally include in its response.
 * Database authorization remains mandatory even for a valid response shape.
 */
function readReceipt(result: unknown, operation: Operation): Receipt {
  if (!isRecord(result)) throw unavailable();
  if (result.ok === false) throw databaseRejection(result.errorCode);
  if (result.ok !== true) throw unavailable();

  switch (operation.action) {
    case 'list-branches': {
      const todayDate = receiptDate(result.todayDate);
      if (!Array.isArray(result.branches) || result.branches.length > MAX_BRANCHES) throw unavailable();
      const branches = result.branches.map(readBranch);
      if (new Set(branches.map(branch => branch.branchName)).size !== branches.length) throw unavailable();
      return { success: true, todayDate, branches };
    }

    case 'staff-roster': {
      const todayDate = receiptDate(result.todayDate);
      if (result.branchName !== operation.branchName ||
          !Array.isArray(result.students) || result.students.length > operation.limit) throw unavailable();

      const cursor = result.nextCursor;
      let nextCursor: string | null = null;
      if (cursor !== null) {
        if (!isUuid(cursor)) throw unavailable();
        nextCursor = cursor.toLowerCase();
      }

      const students = result.students.map(readRosterStudent);
      let previous = operation.afterStudentId;
      for (const student of students) {
        if (student.branchName !== operation.branchName ||
            (previous !== null && student.studentId <= previous)) throw unavailable();
        previous = student.studentId;
      }
      if (nextCursor !== null &&
          (students.length !== operation.limit || nextCursor !== students[students.length - 1].studentId)) {
        throw unavailable();
      }
      return { success: true, todayDate, branchName: operation.branchName, students, nextCursor };
    }

    case 'my-history':
    case 'student-history': {
      if (result.year !== operation.year || !Array.isArray(result.records) ||
          result.records.length > 366) throw unavailable();

      const student = readStudent(result.student);
      if (operation.action === 'student-history' && student.studentId !== operation.studentId) throw unavailable();

      const records = result.records.map(value => readHistoryRecord(value, operation.year));
      let previous = '';
      for (const record of records) {
        if (record.date <= previous) throw unavailable();
        previous = record.date;
      }
      return { success: true, year: operation.year, student, records };
    }

  }
}

const VISITOR_COOKIE = '__Host-pss-attendance';

function validPlan(plan: unknown): plan is string[] {
  return Array.isArray(plan) && plan.length === 3 && plan.includes('blink') &&
    plan.includes('move-closer') && (plan.includes('turn-left') || plan.includes('turn-right'));
}

function readLocation(location: unknown) {
  if (!isRecord(location)) throw invalidRequest();
  fields(location, ['latitude', 'longitude', 'accuracy', 'timestamp']);
  const { latitude, longitude, accuracy, timestamp } = location;
  if (![latitude, longitude, accuracy, timestamp].every(Number.isFinite) ||
      typeof latitude !== 'number' || Math.abs(latitude) > 90 ||
      typeof longitude !== 'number' || Math.abs(longitude) > 180 ||
      typeof accuracy !== 'number' || accuracy <= 0 || !Number.isSafeInteger(timestamp)) {
    throw databaseRejection('location_invalid');
  }
  return { latitude, longitude, accuracy, timestamp };
}

// All fields that select the caller, account, permissions or rate bucket are
// set here. Self-service never uses a staff session or a dashboard RPC.
function faceOperation(body: JsonRecord): JsonRecord {
  const { action, self } = body;
  if (typeof self !== 'boolean') throw invalidRequest();
  const common = { action, trustId: requestText(body.trustId, 80) };
  const base = ['action', 'trustId', 'self'];
  if (action === 'face-preview') {
    fields(body, base);
    return common;
  }
  base.push('ticket');
  const ticket = requestUuid(body.ticket);
  if (action === 'face-approve' && !self) {
    fields(body, [...base, 'verified', 'guardian', 'until']);
    if (body.verified !== true || typeof body.guardian !== 'boolean' || !isDate(body.until)) throw invalidRequest();
    return { ...common, ticket, verified: true, guardian: body.guardian, until: body.until };
  }
  if (action === 'face-withdraw' && !self) {
    fields(body, base);
    return { ...common, ticket };
  }
  if (action === 'face-start') {
    fields(body, [...base, 'location', 'consent']);
    if (body.consent !== true) throw databaseRejection('consent_required');
    return { ...common, ticket, location: readLocation(body.location), consent: true };
  }
  if (action === 'face-complete') {
    fields(body, [...base, 'location', 'plan', 'samples']);
    if (!validPlan(body.plan) || !Array.isArray(body.samples) || body.samples.length !== 3 ||
        !body.samples.every(sample => Array.isArray(sample) && sample.length === 128 &&
          sample.every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 100))) throw invalidRequest();
    return { ...common, ticket, location: readLocation(body.location), plan: body.plan, samples: body.samples };
  }
  throw invalidRequest();
}

function visitorContext(req: VercelRequest, res: VercelResponse, preview: boolean) {
  const key = serviceKey();
  if (!key) throw unavailable();
  const digest = (purpose: string, value: string) =>
    createHmac('sha256', key).update('attendance:' + purpose + ':' + value).digest('hex').slice(0, 32);
  const token = (header(req, 'cookie') ?? '').split(';').map(part => part.trim())
    .find(part => part.startsWith(VISITOR_COOKIE + '='))?.slice(VISITOR_COOKIE.length + 1);
  const valid = token && /^[A-Za-z0-9_-]{43}$/.test(token);
  if (!valid && !preview) throw databaseRejection('scan_expired');
  const value = valid ? token : randomBytes(32).toString('base64url');
  if (preview) res.setHeader('Set-Cookie', VISITOR_COOKIE + '=' + value +
    '; Max-Age=900; Path=/; HttpOnly; Secure; SameSite=Strict');
  const ip = process.env.VERCEL === '1'
    ? (header(req, 'x-vercel-forwarded-for') ?? header(req, 'x-forwarded-for') ?? '').split(',')[0].trim()
    : '';
  return {
    visitor: digest('visit', value),
    source: digest('network-' + Math.floor(Date.now() / 86400000), isIP(ip) ? ip : 'unknown'),
  };
}

function faceReceipt(data: unknown, action: unknown, self: boolean) {
  if (!isRecord(data)) throw unavailable();
  if (data.ok === false) throw databaseRejection(data.errorCode);
  if (data.ok !== true) throw unavailable();
  if (action === 'face-preview') {
    const { displayName, branchName, ticket, block, legacy, reviewed, guardian } = data;
    if (!isUuid(ticket) || !textField(displayName, self ? 12 : 200) ||
        !(block === null || (typeof block === 'string' && Object.hasOwn(ERROR_MAP, block)))) throw unavailable();
    const basic = { success: true, ticket, displayName, block };
    if (self) return basic;
    if (!textField(branchName, 120) || ![legacy, reviewed, guardian].every(v => typeof v === 'boolean')) throw unavailable();
    return { ...basic, branchName, legacy, reviewed, guardian, todayDate: receiptDate(data.todayDate) };
  }
  if (action === 'face-start' && isUuid(data.ticket) && validPlan(data.plan)) {
    return { success: true, ticket: data.ticket, plan: data.plan };
  }
  if (!self && (action === 'face-approve' || action === 'face-withdraw') &&
      data.reviewed === (action === 'face-approve')) return { success: true, reviewed: data.reviewed };
  if (action === 'face-complete' && textField(data.fullName, 200) && data.status === 'present' &&
      (data.outcome === 'recorded' || data.outcome === 'already-present')) {
    return { success: true, fullName: data.fullName, date: receiptDate(data.date), outcome: data.outcome };
  }
  throw unavailable();
}

async function faceRequest(req: VercelRequest, res: VercelResponse, body: JsonRecord) {
  const operation = faceOperation(body);
  const self = body.self === true;
  const digest = self ? null : sessionHash(req);
  if (self) Object.assign(operation, visitorContext(req, res, body.action === 'face-preview'));
  try {
    const { data, error } = await database().rpc('pss_face_attendance', {
      p_session_hash: digest, p_operation: operation,
    }).abortSignal(AbortSignal.timeout(DB_TIMEOUT_MS));
    if (error?.code === 'PGRST202' || error?.code === '42883') throw databaseRejection('setup_required');
    if (error) throw unavailable();
    res.status(200).json(faceReceipt(data, body.action, self));
  } finally {
    if (Array.isArray(operation.samples)) for (const sample of operation.samples) sample.fill(0);
  }
}

function setHeaders(res: VercelResponse): void {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Vary', 'Origin, Cookie');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Referrer-Policy', 'no-referrer');
}

function respondError(res: VercelResponse, cause: unknown): void {
  const error = cause instanceof RequestError ? cause : unavailable();
  if (error.status === 429) res.setHeader('Retry-After', '60');
  res.status(error.status).json({ success: false, error: error.message, code: error.code });
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  setHeaders(res);
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ success: false, error: 'Method not allowed.', code: 'method-not-allowed' });
    return;
  }

  try {
    assertSameOrigin(req);
    const body = readBody(req);
    if (typeof body.action === 'string' && body.action.startsWith('face-')) {
      await faceRequest(req, res, body);
      return;
    }
    const digest = sessionHash(req);
    const operation = readOperation(body);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), DB_TIMEOUT_MS);
    try {
      // One RPC call performs session validation, scope checks, rate limit,
      // date derivation, read/write and audit atomically on the DB server.
      const { data, error } = await database().rpc(RPC, {
        p_session_hash: digest,
        p_operation: operation,
      }).abortSignal(controller.signal);

      if (error || controller.signal.aborted) {
        // No SQL errors, student records, tokens, hashes or request body
        // are printed. No automatic retry of an uncertain attendance write.
        throw unavailable();
      }

      const receipt = readReceipt(data, operation);
      res.status(200).json(receipt);
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    respondError(res, error);
  }
}
