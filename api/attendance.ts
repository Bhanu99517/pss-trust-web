/** PSS Trust production attendance: verified session and assigned branch scope.
 * Staff observe and mark attendance; students read their own history.
 * Existing database attendance RPC is authoritative. No automatic biometric attendance. */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createHash } from 'node:crypto';

const SESSION_COOKIE = '__Host-pss-session';
const PRODUCTION_ORIGIN = 'https://pss-trust.vercel.app';
const PRODUCTION_PROJECT_REF = 'cnhdlvvuoebmshnxmyvg';

// The application is pinned to the original project. Preview deployments cannot use it.
function targetProjectRef(): string {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') throw unavailable();
  return PRODUCTION_PROJECT_REF;
}
const RPC = 'pss_attendance_action';
const DB_TIMEOUT_MS = 12_000;
const MAX_BODY_BYTES = 4096;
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
  | { action: 'student-history'; studentId: string; year: number }
  | { action: 'mark-present'; studentId: string; attestation: 'observed-in-person' };

type Student = { studentId: string; trustId: string; fullName: string; branchName: string };
type RosterStudent = Student & { todayStatus: AttendanceStatus | null };
type Branch = { branchName: string; canView: boolean; canMark: boolean };
type HistoryRecord = { date: string; status: AttendanceStatus };
type Receipt =
  | { success: true; todayDate: string; branches: Branch[] }
  | { success: true; todayDate: string; branchName: string; students: RosterStudent[]; nextCursor: string | null }
  | { success: true; year: number; student: Student; records: HistoryRecord[] }
  | { success: true; studentId: string; date: string; status: 'present'; outcome: 'recorded' | 'already-present' };

const ERROR_MAP = {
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
    return isRecord(claims) && claims.ref === targetProjectRef() && claims.role === role;
  } catch {
    return false;
  }
}

function configuredKeys(): { serviceKey: string; publicKey: string } {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publicKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!serviceKey || !publicKey || serviceKey === publicKey ||
      !keyMatchesConfig(serviceKey, 'service_role') ||
      !keyMatchesConfig(publicKey, 'anon')) throw unavailable();
  return { serviceKey, publicKey };
}

function assertTargetDatabase(): void {
  supabaseUrl();
  configuredKeys();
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
  const { serviceKey } = configuredKeys();
  try {
    // Create a server-only client with the currently validated target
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

    case 'mark-present':
      fields(body, ['action', 'studentId', 'attestation']);
      if (body.attestation !== 'observed-in-person') throw invalidRequest();
      return { action: body.action, studentId: requestUuid(body.studentId), attestation: body.attestation };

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

    case 'mark-present': {
      if (!isUuid(result.studentId) || result.studentId.toLowerCase() !== operation.studentId ||
          result.status !== 'present' ||
          (result.outcome !== 'recorded' && result.outcome !== 'already-present')) throw unavailable();
      return {
        success: true,
        studentId: operation.studentId,
        date: receiptDate(result.date),
        status: 'present',
        outcome: result.outcome,
      };
    }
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
    assertTargetDatabase();
    // Disabled by default, including if either variable is absent.
    // Never allow a browser role, ID, old session or OTP cookie as fallback.


    const digest = sessionHash(req);
    const operation = readOperation(readBody(req));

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
