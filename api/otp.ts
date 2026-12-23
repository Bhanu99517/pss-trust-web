/** PRODUCTION RECOVERY: the staging-only deployment rules documented below
 * are superseded only when PSS_DEPLOYMENT_TARGET=production, VERCEL=1 and
 * VERCEL_ENV=production. The exact original origin/project are pinned in code.
 * All feature flags, verified sessions, RPC checks and same-origin policy
 * remain required. Do not enable until the corresponding migrations, account
 * bindings, branch grants and end-to-end verification are complete.
 */
/**
 * PSS TRUST — staging-pinned server-only authentication and OTP handler.
 * This revision refuses the production origin and database. It must be
 * reviewed again before any future production cutover.
 * Save as api/otp.ts. POST /api/otp or POST /api/auth (via Vercel rewrite).
 *
 * FREE-PLAN ROUTE CUTOVER (one atomic deployment after staging):
 *   - Preserve /api/auth using an exact rewrite to /api/otp.
 *   - Retire /api/send-login-otp, /api/verify-login-otp,
 *     /api/send-signup-otp, /api/verify-signup-otp,
 *     /api/get-signup-code and /api/generate-signup-code.
 *     Rewrite each exact legacy path to /api/otp?pss_retired_otp=1.
 *   - Remove those six source files and api/auth.ts from api/ in the SAME
 *     commit as the routing cutover. Do not deploy duplicate handlers.
 *   - The old format is intentionally disabled: the legacy routes returned
 *     unbound OTP success or exposed a reusable signup code. They are not
 *     replaced with an insecure fallback. This endpoint uses the current
 *     verified-account, pending-cookie and private RPC authentication model.
 *   - Existing modern callers continue using /api/auth without modification.
 *     Password change, staff-assisted onboarding and legacy dashboards must
 *     remain paused until separately migrated. Retire matching server.ts
 *     development routes too before using that server with sensitive data.
 *   - /api/application-otp is unrelated and is not implemented here.
 *     Do not activate the old fee application flow pending its own security
 *     migration. Keep the existing feature flags false until staging tests.
 *
 * This file incorporates the complete existing api/auth.ts implementation;
 * it does not import another deployable API file.
 *
 * Uses the project's existing Supabase Auth, Nodemailer and Vercel runtime.
 * No passwords, OTPs, Supabase access/refresh tokens or application session
 * tokens are returned as JSON or saved in browser storage.
 *
 * REQUIRED BEFORE ENABLING:
 *   1. Apply face_security.sql on a staging database.
 *   2. Apply auth_security.sql (next migration) for private OTP state,
 *      account-to-principal bindings, rate limits and atomic session issuance.
 *   3. Independently provision trusted account mappings and branch grants.
 *   4. Replace AdminLogin.tsx, AdminOtp.tsx, App.tsx, student onboarding,
 *      dashboards/data APIs and the insecure local server.ts auth routes.
 *   5. Apply the route cutover above and verify retired endpoints reject
 *      requests without issuing a code, creating an account or a session.
 *
 * ENVIRONMENT (server side; do NOT prefix secrets with VITE_):
 *   PSS_AUTH_ENABLED=false             until the above are ready/tested
 *   PSS_FACE_APP_ORIGIN                 exact separate HTTPS staging *.vercel.app origin
 *   SUPABASE_URL=https://jlphusmospcbvjqmxlnp.supabase.co
 *   SUPABASE_SERVICE_ROLE_KEY           staging service_role JWT or secret key
 *   SUPABASE_ANON_KEY                   staging anon JWT or publishable key
 *   No VITE_* fallback for either the database URL or the keys.
 *   Never reuse production credentials on staging. Leave ALL feature flags
 *   false until the remaining APIs and separate staging deployment are ready.
 *   PSS_AUTH_OTP_SECRET                random canonical 32-byte base64url
 *   SMTP_HOST=smtp.gmail.com
 *   SMTP_PORT=587                      587 (STARTTLS) or 465 (TLS)
 *   SMTP_USER
 *   SMTP_PASS                          existing mail app credential
 *
 * Generate PSS_AUTH_OTP_SECRET privately:
 *   node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
 * Never commit or log this value. Rotating it invalidates pending OTPs.
 *
 * CLIENT REQUESTS (same-origin, credentials:'same-origin'):
 *   { action:'start-login', email, password }          staff password + OTP
 *   { action:'start-student-login', email }             approved student only
 *   { action:'resend-login-otp' }                       pending cookie only
 *   { action:'verify-login-otp', otp }                  six digits as string
 *   { action:'session' }
 *   { action:'cancel-login' }
 *   { action:'logout' }
 *
 * Responses:
 *   start/resend: { success:true, otpRequired:true, expiresAt,
 *                   pendingExpiresAt, resendAfterSeconds }
 *   verify/session: { success:true, authenticated:true,
 *                     user:{id,principalId,email,role,studentId}, expiresAt }
 *   no session: { success:true, authenticated:false }
 *   logout/cancel: { success:true }
 *
 * Cookies:
 *   __Host-pss-otp     random 256-bit pending-login token; NOT authorization.
 *   __Host-pss-session random 256-bit verified session; compatible with face.ts.
 *   Both Secure, HttpOnly, SameSite=Strict, Path=/, no Domain.
 *   Store only SHA-256 of UTF-8 token values in the private DB.
 *
 * Staff subject = "supabase:" + verified Supabase Auth UUID, not a client
 * email or claimed role. Student email login is ONLY for an independently
 * provisioned, enabled private student account with approved email binding;
 * no user/profile/account is auto-created. Students without email use a
 * supervised staff workflow. Staff may not use the student passwordless mode.
 *
 * The previous publicly readable/reusable Chairman signup code is retired.
 * New student registration must require an authorized, scoped staff workflow
 * and separately verified identity/consent. This file never creates students
 * or grants staff roles from a request.
 *
 * DATABASE CONTRACT (auth_security.sql):
 * public.pss_auth_action(p_operation jsonb) -> jsonb
 * EXECUTE service_role only; SECURITY DEFINER with a pinned search_path.
 * Use persistent DB rate windows, private account/OTP tables and row locks.
 * All returned failures: {ok:false,errorCode:<one of ERROR_MAP>}.
 *
 * preflight-login: {action,mode,emailKey,ipKey}
 *   durable global/account/IP limits BEFORE password verification or email;
 *   returns {ok:true}. Count failed and successful attempts.
 *
 * begin-login: {action,mode,email,emailKey,ipKey,authSubject,pendingHash,
 *               otpHash,replacePendingHash}
 *   staff: match verified Supabase subject AND verified email against private
 *          approved staff mapping; student: approved student only.
 *   invalidate replaced pending challenge. Store only keyed OTP digest,
 *   pending hash, verified binding and timestamps; max 5 min per OTP,
 *   10 min absolute password/pending challenge lifetime, cooldown 60s,
 *   at most 3 sends total, max 5 failed attempts across resends.
 *   returns {ok:true,delivery:'email'|'skip',recipient? (server-only),
 *            expiresAt,pendingExpiresAt,resendAfterSeconds}
 *   Unknown/unprovisioned account: generic "skip" response, never send mail.
 *
 * resend-login: {action,pendingHash,otpHash,ipKey}
 *   lock pending challenge, enforce expiry, cooldown, attempt/send budget;
 *   rotate digest and invalidate the previous code, never extend absolute
 *   pending lifetime or reset failed attempts. Same response as begin.
 *
 * verify-login: {action,pendingHash,otpHash,sessionHash,oldSessionHash,ipKey}
 *   atomically verify/consume one-time OTP, re-check enabled private account
 *   and principal; count failed attempts, issue session through
 *   pss_face_issue_session(auth_subject,sessionHash,1800) from face_security.sql,
 *   and revoke old session (if supplied) in the same transaction.
 *   return {ok:true,authenticated:true,user:{id,principalId,email,role,studentId},
 *           expiresAt}; never return any raw secret or digest.
 *
 * session: {action,sessionHash}
 *   private verified session lookup + current principal/account permission;
 *   same authenticated receipt or {ok:true,authenticated:false}.
 *
 * cancel-login: {action,pendingHash} -> {ok:true}
 *   invalidate pending challenge only.
 *
 * logout: {action,sessionHash,pendingHash} -> {ok:true}
 *   revoke the verified session and pending challenge. Null hashes allowed.
 *
 * Private registry must be populated from an independently verified source,
 * not old publicly writable incharges/student emails or frontend roles.
 * Disabling an account must disable/revoke its principal/session. Use real
 * authorization for EVERY protected API; this endpoint only authenticates.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import nodemailer, { type Transporter } from 'nodemailer';
import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import { isIP } from 'node:net';

const PRODUCTION_ORIGIN = 'https://pss-trust.vercel.app';
const STAGING_PROJECT_REF = 'jlphusmospcbvjqmxlnp';
const PRODUCTION_PROJECT_REF = 'cnhdlvvuoebmshnxmyvg';

// A production cutover must be explicitly enabled on a Vercel Production
// deployment. Preview builds cannot use the original database.
function targetProjectRef(): string {
  const target = process.env.PSS_DEPLOYMENT_TARGET;
  if (target === 'production') {
    if (process.env.VERCEL !== '1' || process.env.VERCEL_ENV !== 'production') {
      throw unavailable();
    }
    return PRODUCTION_PROJECT_REF;
  }
  if (target === undefined || target === 'staging') return STAGING_PROJECT_REF;
  throw unavailable();
}
const OTP_COOKIE = '__Host-pss-otp';
const SESSION_COOKIE = '__Host-pss-session';
const DB_FUNCTION = 'pss_auth_action';
const MAX_BODY_BYTES = 12 * 1024;
const AUTH_TIMEOUT_MS = 10_000;
const DB_TIMEOUT_MS = 10_000;
const OTP_SECONDS = 5 * 60;
const PENDING_SECONDS = 10 * 60;
const SESSION_SECONDS = 30 * 60;
const COOLDOWN_SECONDS = 60;

type JsonRecord = Record<string, unknown>;
type Mode = 'staff-password' | 'student-email';
type DashboardRole = 'chairman' | 'super_incharge' | 'branch_incharge' | 'student';
type SafeUser = {
  id: string;
  principalId: string;
  email: string;
  role: DashboardRole;
  studentId: string | null;
};

type AuthAction =
  | { action: 'start-login'; email: string; password: string }
  | { action: 'start-student-login'; email: string }
  | { action: 'verify-login-otp'; otp: string }
  | { action: 'resend-login-otp' | 'session' | 'cancel-login' | 'logout' };

type DeliveryReceipt = {
  delivery: 'email' | 'skip';
  recipient: string | null;
  expiresAt: number;
  pendingExpiresAt: number;
  resendAfterSeconds: number;
};

const ERROR_MAP = {
  unauthenticated: [401, 'Authentication failed. Please start again.'],
  forbidden: [403, 'This account is not authorized.'],
  invalid_credentials: [401, 'Invalid email or password.'],
  invalid_otp: [401, 'Invalid or expired verification code.'],
  otp_expired: [401, 'Invalid or expired verification code.'],
  pending_expired: [401, 'This sign-in attempt has expired. Start again.'],
  attempts_exceeded: [429, 'Too many verification attempts. Start again after the cooldown.'],
  rate_limited: [429, 'Too many requests. Please wait and try again.'],
  resend_cooldown: [429, 'Please wait before requesting another code.'],
  invalid_state: [409, 'The sign-in attempt can no longer continue. Start again.'],
  not_ready: [503, 'Authentication is temporarily unavailable.'],
  internal: [503, 'Authentication is temporarily unavailable.'],
} as const;

class AuthRequestError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'AuthRequestError';
    this.status = status;
    this.code = code;
  }
}

let mailer: Transporter | null = null;

function unavailable(): AuthRequestError {
  return new AuthRequestError(503, 'service-unavailable', 'Authentication is temporarily unavailable. Contact PSS Trust staff if the problem continues.');
}

function invalidRequest(message = 'Invalid authentication request.'): AuthRequestError {
  return new AuthRequestError(400, 'invalid-request', message);
}

function header(req: VercelRequest, name: string): string | undefined {
  const value = req.headers[name.toLowerCase()];
  return typeof value === 'string' ? value : undefined;
}

function isRecord(value: unknown): value is JsonRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function exactFields(body: JsonRecord, names: readonly string[]): void {
  if (Object.keys(body).length !== names.length ||
      Object.keys(body).some((key) => !names.includes(key)) ||
      names.some((key) => !Object.prototype.hasOwnProperty.call(body, key))) {
    throw invalidRequest();
  }
}

function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  // Ordinary email addresses used by PSS. Reject control characters,
  // recipient lists, display names and SMTP header injection.
  if (email.length > 254 || email.length < 5 ||
      !/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,63}$/.test(email)) return null;
  const [local, domain] = email.split('@');
  if (!local || local.length > 64 || local.startsWith('.') ||
      local.endsWith('.') || local.includes('..')) return null;
  if (domain.split('.').some((label) =>
    !label || label.length > 63 || label.startsWith('-') || label.endsWith('-'))) return null;
  return email;
}

function emailOrThrow(value: unknown): string {
  const email = normalizeEmail(value);
  if (!email) throw invalidRequest('Enter a valid email address.');
  return email;
}

function trustedOrigin(): string {
  const raw = process.env.PSS_FACE_APP_ORIGIN;
  const isProduction = targetProjectRef() === PRODUCTION_PROJECT_REF;
  if (!raw) throw unavailable();
  try {
    const url = new URL(raw);
    // Match the selected deployment's exact HTTPS origin. Reject custom
    // ports, credentials, paths, query strings and fragments.
    if (url.protocol !== 'https:' ||
        !url.hostname.endsWith('.vercel.app') ||
        url.port !== '' || url.origin !== raw ||
        (isProduction ? url.origin !== PRODUCTION_ORIGIN : url.origin === PRODUCTION_ORIGIN)) throw unavailable();
    return url.origin;
  } catch {
    throw unavailable();
  }
}

function assertSameOrigin(req: VercelRequest): void {
  const origin = trustedOrigin();
  // Vercel supplies Host for the actual domain accessed. Check that as
  // well as the browser Origin; Origin alone is not a deployment guard.
  if (header(req, 'origin') !== origin ||
      header(req, 'host') !== new URL(origin).host) {
    throw new AuthRequestError(403, 'forbidden-origin', 'This request is not authorized.');
  }
  const site = header(req, 'sec-fetch-site');
  if (site !== undefined && site !== 'same-origin') {
    throw new AuthRequestError(403, 'forbidden-origin', 'This request is not authorized.');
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

function readRequest(req: VercelRequest): AuthAction {
  const type = header(req, 'content-type')?.split(';', 1)[0].trim().toLowerCase();
  if (type !== 'application/json') {
    throw new AuthRequestError(415, 'unsupported-content-type', 'Use application/json.');
  }
  const length = header(req, 'content-length');
  if (length !== undefined && (!/^\d+$/.test(length) || !Number.isSafeInteger(Number(length)))) {
    throw invalidRequest();
  }
  if (length !== undefined && Number(length) > MAX_BODY_BYTES) {
    throw new AuthRequestError(413, 'request-too-large', 'The request is too large.');
  }

  let body: unknown = req.body;
  try {
    if (Buffer.isBuffer(body)) {
      if (body.length > MAX_BODY_BYTES) {
        throw new AuthRequestError(413, 'request-too-large', 'The request is too large.');
      }
      body = JSON.parse(body.toString('utf8'));
    } else if (typeof body === 'string') {
      if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES) {
        throw new AuthRequestError(413, 'request-too-large', 'The request is too large.');
      }
      body = JSON.parse(body);
    } else {
      const serialized = JSON.stringify(body);
      if (typeof serialized !== 'string') throw invalidRequest();
      if (Buffer.byteLength(serialized, 'utf8') > MAX_BODY_BYTES) {
        throw new AuthRequestError(413, 'request-too-large', 'The request is too large.');
      }
    }
  } catch (error) {
    if (error instanceof AuthRequestError) throw error;
    throw invalidRequest();
  }

  if (!isRecord(body)) throw invalidRequest();

  switch (body.action) {
    case 'start-login':
      exactFields(body, ['action', 'email', 'password']);
      if (typeof body.password !== 'string' || body.password.length === 0 ||
          Buffer.byteLength(body.password, 'utf8') > 4096) {
        throw invalidRequest('Enter your email and password.');
      }
      return { action: body.action, email: emailOrThrow(body.email), password: body.password };

    case 'start-student-login':
      exactFields(body, ['action', 'email']);
      return { action: body.action, email: emailOrThrow(body.email) };

    case 'verify-login-otp':
      exactFields(body, ['action', 'otp']);
      if (typeof body.otp !== 'string' || !/^\d{6}$/.test(body.otp)) {
        throw invalidRequest('Enter the six-digit verification code.');
      }
      return { action: body.action, otp: body.otp };

    case 'resend-login-otp':
    case 'session':
    case 'cancel-login':
    case 'logout':
      exactFields(body, ['action']);
      return { action: body.action };

    default:
      // The old global signup-code/send-only routes are intentionally not
      // implemented. Legacy clients must migrate to the scoped workflow.
      throw invalidRequest('Unsupported authentication action.');
  }
}

// Pin each deployment target to its intended Supabase project.
// Never resolve a browser VITE_* fallback.
function supabaseUrl(): string {
  const expected = `https://${targetProjectRef()}.supabase.co`;
  const raw = process.env.SUPABASE_URL;
  if (raw !== expected && raw !== expected + '/') throw unavailable();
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
  const publicKey = process.env.SUPABASE_ANON_KEY;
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
  const deadline = AbortSignal.timeout(AUTH_TIMEOUT_MS);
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

function fromDatabaseError(code: unknown): AuthRequestError {
  if (typeof code === 'string' && Object.prototype.hasOwnProperty.call(ERROR_MAP, code)) {
    const [status, message] = ERROR_MAP[code as keyof typeof ERROR_MAP];
    return new AuthRequestError(status, code, message);
  }
  return unavailable();
}

async function authRpc(operation: JsonRecord): Promise<JsonRecord> {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), DB_TIMEOUT_MS);

  try {
    const { data, error } = await database()
      .rpc(DB_FUNCTION, { p_operation: operation })
      .abortSignal(abort.signal);

    if (error || abort.signal.aborted || !isRecord(data)) throw unavailable();
    if (data.ok === false) throw fromDatabaseError(data.errorCode);
    if (data.ok !== true) throw unavailable();
    return data;
  } catch (error) {
    if (error instanceof AuthRequestError) throw error;
    throw unavailable();
  } finally {
    clearTimeout(timeout);
  }
}

function validToken(value: string): boolean {
  if (!/^[A-Za-z0-9_-]{43}$/.test(value)) return false;
  const bytes = Buffer.from(value, 'base64url');
  const valid = bytes.length === 32 && bytes.toString('base64url') === value;
  bytes.fill(0);
  return valid;
}

function readCookie(req: VercelRequest, name: string): string | null {
  const raw = header(req, 'cookie');
  if (!raw || raw.length > 16_384) return null;
  const values: string[] = [];
  for (const part of raw.split(';')) {
    const item = part.trim();
    const i = item.indexOf('=');
    if (i >= 0 && item.slice(0, i) === name) values.push(item.slice(i + 1));
  }
  if (values.length !== 1 || !validToken(values[0])) return null;
  return values[0];
}

function tokenHash(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function cookieHash(req: VercelRequest, name: string): string | null {
  const token = readCookie(req, name);
  return token ? tokenHash(token) : null;
}

function requirePending(req: VercelRequest): string {
  const digest = cookieHash(req, OTP_COOKIE);
  if (!digest) {
    throw new AuthRequestError(401, 'pending_expired', 'Start the sign-in again before entering a verification code.');
  }
  return digest;
}

function newToken(): string {
  return randomBytes(32).toString('base64url');
}

function secretBytes(): Buffer {
  const value = process.env.PSS_AUTH_OTP_SECRET;
  if (!value || !validToken(value)) throw unavailable();
  return Buffer.from(value, 'base64url');
}

function keyedHash(domain: string, value: string): string {
  const secret = secretBytes();
  try {
    return createHmac('sha256', secret).update(`pss-auth-v1:${domain}:${value}`, 'utf8').digest('hex');
  } finally {
    secret.fill(0);
  }
}

function digestOtp(pendingHash: string, code: string): string {
  // HMAC, not a bare hash of a short 6-digit OTP. The server secret is
  // separate from the DB, preventing trivial offline code enumeration.
  return keyedHash('otp', `${pendingHash}:${code}`);
}

function emailKey(email: string): string {
  return keyedHash('email-rate', email);
}

function ipKey(req: VercelRequest): string {
  // In Vercel production use its platform-populated forwarding header.
  // Do not trust arbitrary client forwarding headers in local/proxy mode.
  const ip = process.env.VERCEL === '1'
    ? header(req, 'x-vercel-forwarded-for') ?? header(req, 'x-forwarded-for')
    : undefined;
  const candidate = typeof ip === 'string' ? ip.trim().toLowerCase() : '';
  // An absent/malformed address shares a conservative rate bucket. No raw
  // IP is persisted in this module's rate-state contract.
  return keyedHash('ip-rate', isIP(candidate) ? candidate : 'unknown');
}

function newOtp(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

function activeCookie(name: string, token: string, expiryMs: number, max: number): string {
  const seconds = Math.min(max, Math.floor((expiryMs - Date.now()) / 1000));
  if (seconds < 1 || !validToken(token)) throw unavailable();
  return `${name}=${token}; Path=/; Max-Age=${seconds}; Secure; HttpOnly; SameSite=Strict`;
}

function clearCookie(name: string): string {
  return `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Secure; HttpOnly; SameSite=Strict`;
}

function smtp(): Transporter {
  if (mailer) return mailer;
  const user = normalizeEmail(process.env.SMTP_USER);
  const pass = process.env.SMTP_PASS;
  const host = process.env.SMTP_HOST ?? 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT ?? '587');

  if (!user || !pass || !/^[a-zA-Z0-9.-]+$/.test(host) ||
      (port !== 465 && port !== 587)) throw unavailable();

  mailer = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user, pass },
    tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    connectionTimeout: 7000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
    logger: false,
    debug: false,
  });
  return mailer;
}

async function deliverCode(recipient: string, otp: string): Promise<void> {
  const from = normalizeEmail(process.env.SMTP_USER);
  const to = normalizeEmail(recipient);
  if (!from || !to || !/^\d{6}$/.test(otp)) throw unavailable();

  try {
    const result = await smtp().sendMail({
      from: { name: 'PSS Trust', address: from },
      to: { name: '', address: to },
      subject: 'PSS Trust sign-in verification code',
      text: [
        'Your PSS Trust sign-in code is: ' + otp,
        'This code can be used once and expires within 5 minutes.',
        'Do not share this code. If you did not request it, ignore this email.',
      ].join('\n\n'),
      html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#0f172a">
        <h2>PSS Trust sign-in</h2>
        <p>Enter this verification code in the PSS Trust sign-in page:</p>
        <p style="font-size:32px;font-weight:bold;letter-spacing:6px;background:#f0fdfa;padding:16px;text-align:center">${otp}</p>
        <p>This code can be used once and expires within 5 minutes. Do not share it.</p>
        <p>If you did not request this code, ignore this email.</p>
      </div>`,
    });

    if (!Array.isArray(result.accepted) || result.accepted.length < 1) throw unavailable();
  } catch {
    // Never return SMTP credentials, recipient lists, OTPs or transport errors.
    throw unavailable();
  }
}

/** Verify credentials against Supabase Auth, using a separate public client. */
async function verifiedStaffSubject(email: string, password: string): Promise<string> {
  const { publicKey } = configuredKeys();
  const client = createClient(supabaseUrl(), publicKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { fetch: timedFetch },
  });

  let temporarySession = false;
  try {
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    temporarySession = Boolean(data?.session);
    if (error) {
      if (error.status === 429) throw fromDatabaseError('rate_limited');
      if (typeof error.status !== 'number' || error.status >= 500) throw unavailable();
      throw fromDatabaseError('invalid_credentials');
    }

    const user = data?.user;
    if (!temporarySession || !user || !isUuid(user.id) ||
        !user.email_confirmed_at || normalizeEmail(user.email) !== email) {
      throw fromDatabaseError('invalid_credentials');
    }
    // Only this server-verified immutable subject can be used for mapping.
    return 'supabase:' + user.id.toLowerCase();
  } catch (error) {
    if (error instanceof AuthRequestError) throw error;
    throw unavailable();
  } finally {
    if (temporarySession) {
      // Best effort revocation of the temporary refresh token only. App
      // authentication remains impossible until the private OTP succeeds.
      // Never send the Supabase access/refresh token to the browser.
      try { await client.auth.signOut({ scope: 'local' }); } catch { /* no secrets logged */ }
    }
  }
}

function futureExpiry(value: unknown, maxSeconds: number): number {
  const now = Date.now();
  if (typeof value !== 'number' || !Number.isSafeInteger(value) ||
      value <= now || value > now + maxSeconds * 1000 + 5000) throw unavailable();
  return value;
}

function readDelivery(data: JsonRecord): DeliveryReceipt {
  if (data.delivery !== 'email' && data.delivery !== 'skip') throw unavailable();
  const pendingExpiresAt = futureExpiry(data.pendingExpiresAt, PENDING_SECONDS);
  const expiresAt = futureExpiry(data.expiresAt, OTP_SECONDS);
  const recipient = data.delivery === 'email' ? normalizeEmail(data.recipient) : null;
  if (expiresAt > pendingExpiresAt || (data.delivery === 'email' && !recipient) ||
      typeof data.resendAfterSeconds !== 'number' ||
      !Number.isInteger(data.resendAfterSeconds) ||
      data.resendAfterSeconds < 0 || data.resendAfterSeconds > COOLDOWN_SECONDS) {
    throw unavailable();
  }
  return { delivery: data.delivery, recipient, expiresAt, pendingExpiresAt, resendAfterSeconds: data.resendAfterSeconds };
}

function deliveryJson(receipt: DeliveryReceipt): JsonRecord {
  // Never reveal account existence or send recipient/delivery mode.
  return {
    success: true,
    otpRequired: true,
    expiresAt: receipt.expiresAt,
    pendingExpiresAt: receipt.pendingExpiresAt,
    resendAfterSeconds: receipt.resendAfterSeconds,
  };
}

function readSession(data: JsonRecord): { user: SafeUser; expiresAt: number } {
  if (data.authenticated !== true || !isRecord(data.user)) throw unavailable();
  const user = data.user;
  const role = user.role;
  const email = normalizeEmail(user.email);
  if (!isUuid(user.id) || !isUuid(user.principalId) ||
      user.id.toLowerCase() !== user.principalId.toLowerCase() || !email ||
      (role !== 'chairman' && role !== 'super_incharge' &&
        role !== 'branch_incharge' && role !== 'student') ||
      (role === 'student' ? !isUuid(user.studentId) : user.studentId !== null)) {
    throw unavailable();
  }

  return {
    user: {
      id: user.principalId.toLowerCase(),
      principalId: user.principalId.toLowerCase(),
      email,
      role,
      studentId: role === 'student' ? (user.studentId as string).toLowerCase() : null,
    },
    expiresAt: futureExpiry(data.expiresAt, SESSION_SECONDS),
  };
}

async function cancelPending(pendingHash: string | null): Promise<void> {
  if (!pendingHash) return;
  await authRpc({ action: 'cancel-login', pendingHash });
}

async function deliverReceipt(delivery: DeliveryReceipt, code: string): Promise<void> {
  if (delivery.delivery === 'skip') return;
  if (!delivery.recipient) throw unavailable();
  await deliverCode(delivery.recipient, code);
}

async function beginLogin(
  req: VercelRequest, res: VercelResponse,
  action: Extract<AuthAction, { action: 'start-login' | 'start-student-login' }>,
): Promise<void> {
  const mode: Mode = action.action === 'start-login' ? 'staff-password' : 'student-email';
  const eKey = emailKey(action.email);
  const iKey = ipKey(req);

  // Verify mail configuration before starting a password check or storing OTP.
  smtp();
  await authRpc({ action: 'preflight-login', mode, emailKey: eKey, ipKey: iKey });

  let authSubject: string | null = null;
  if (action.action === 'start-login') {
    try {
      authSubject = await verifiedStaffSubject(action.email, action.password);
    } finally {
      action.password = '';
    }
  }

  const token = newToken();
  const pendingHash = tokenHash(token);
  const otp = newOtp();

  try {
    const reply = await authRpc({
      action: 'begin-login',
      mode,
      email: action.email,
      emailKey: eKey,
      ipKey: iKey,
      authSubject,
      pendingHash,
      otpHash: digestOtp(pendingHash, otp),
      replacePendingHash: cookieHash(req, OTP_COOKIE),
    });
    const receipt = readDelivery(reply);

    // Even a server-side RPC must not accidentally send a code to a
    // different address than the verified staff / requested student address.
    if (receipt.recipient && receipt.recipient !== action.email) throw unavailable();
    await deliverReceipt(receipt, otp);

    // Set the pending cookie even for a generic skip response. It cannot
    // authorize any protected API; only an atomic successful OTP can do that.
    res.setHeader('Set-Cookie', activeCookie(OTP_COOKIE, token, receipt.pendingExpiresAt, PENDING_SECONDS));
    res.status(200).json(deliveryJson(receipt));
  } catch (error) {
    // A prior pending token may already have been replaced. Clear locally.
    try { await cancelPending(pendingHash); } catch { /* expires at DB */ }
    res.setHeader('Set-Cookie', clearCookie(OTP_COOKIE));
    throw error;
  }
}

async function resendLogin(req: VercelRequest, res: VercelResponse): Promise<void> {
  const pendingHash = requirePending(req);
  const otp = newOtp();
  smtp();

  const reply = await authRpc({
    action: 'resend-login',
    pendingHash,
    otpHash: digestOtp(pendingHash, otp),
    ipKey: ipKey(req),
  });
  try {
    const receipt = readDelivery(reply);
    await deliverReceipt(receipt, otp);
    // No cookie lifetime extension. Resend cannot restart the password
    // verification TTL or reset the total failed-attempt budget.
    res.status(200).json(deliveryJson(receipt));
  } catch (error) {
    // The code was rotated but could not be delivered/validated. Invalidate
    // the challenge instead of leaving an ambiguous usable code behind.
    try { await cancelPending(pendingHash); } catch { /* DB expiry still applies */ }
    res.setHeader('Set-Cookie', clearCookie(OTP_COOKIE));
    throw error;
  }
}

async function verifyLogin(
  req: VercelRequest, res: VercelResponse, otp: string,
): Promise<void> {
  const pendingHash = requirePending(req);
  const token = newToken();
  const sessionHash = tokenHash(token);

  const data = await authRpc({
    action: 'verify-login',
    pendingHash,
    otpHash: digestOtp(pendingHash, otp),
    sessionHash,
    oldSessionHash: cookieHash(req, SESSION_COOKIE),
    ipKey: ipKey(req),
  });

  // Only after the DB atomically consumes the OTP AND commits the new
  // authorized session do we set the protected app-session cookie.
  const session = readSession(data);
  res.setHeader('Set-Cookie', [
    activeCookie(SESSION_COOKIE, token, session.expiresAt, SESSION_SECONDS),
    clearCookie(OTP_COOKIE),
  ]);
  res.status(200).json({ success: true, authenticated: true, ...session });
}

async function getSession(req: VercelRequest, res: VercelResponse): Promise<void> {
  const sessionHash = cookieHash(req, SESSION_COOKIE);
  if (!sessionHash) {
    res.setHeader('Set-Cookie', clearCookie(SESSION_COOKIE));
    res.status(200).json({ success: true, authenticated: false });
    return;
  }
  const data = await authRpc({ action: 'session', sessionHash });
  if (data.authenticated === false) {
    res.setHeader('Set-Cookie', clearCookie(SESSION_COOKIE));
    res.status(200).json({ success: true, authenticated: false });
    return;
  }
  const session = readSession(data);
  res.status(200).json({ success: true, authenticated: true, ...session });
}

async function logout(req: VercelRequest, res: VercelResponse): Promise<void> {
  // Always clear local cookies, including when a network/DB failure makes
  // server revocation uncertain. Do not report a confirmed logout on failure.
  res.setHeader('Set-Cookie', [clearCookie(SESSION_COOKIE), clearCookie(OTP_COOKIE)]);
  const sessionHash = cookieHash(req, SESSION_COOKIE);
  const pendingHash = cookieHash(req, OTP_COOKIE);
  if (sessionHash || pendingHash) {
    await authRpc({ action: 'logout', sessionHash, pendingHash });
  }
  res.status(200).json({ success: true });
}

/**
 * Retire legacy endpoints without inspecting credentials or reading the DB.
 * The query marker can ONLY deny access; it is never an authorization input.
 * Raw pathname detection is a second fail-closed check, since rewritten
 * requests may expose the original or destination URL to the handler.
 */
const RETIRED_OTP_PATHS = new Set([
  '/api/send-login-otp',
  '/api/verify-login-otp',
  '/api/send-signup-otp',
  '/api/verify-signup-otp',
  '/api/get-signup-code',
  '/api/generate-signup-code',
]);

const RETIRED_MARKER = 'pss_retired_otp';

function isRetiredOtpRequest(req: VercelRequest): boolean {
  if (req.query &&
      Object.prototype.hasOwnProperty.call(req.query, RETIRED_MARKER)) {
    return true;
  }

  if (typeof req.url !== 'string') return false;
  try {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname.replace(/\/+$/, '');
    return url.searchParams.has(RETIRED_MARKER) || RETIRED_OTP_PATHS.has(path);
  } catch {
    // An invalid request URL is not safe to route as an auth operation.
    return true;
  }
}

function sendRetiredOtpResponse(res: VercelResponse): void {
  res.status(410).json({
    success: false,
    error: 'This legacy verification endpoint is retired. Use the current PSS Trust sign-in page or contact authorized PSS Trust staff.',
    code: 'legacy-otp-retired',
  });
}

function sendError(res: VercelResponse, cause: unknown): void {
  const err = cause instanceof AuthRequestError ? cause : unavailable();
  if (err.status === 429) res.setHeader('Retry-After', String(COOLDOWN_SECONDS));
  res.status(err.status).json({ success: false, error: err.message, code: err.code });
}

export default async function handler(
  req: VercelRequest, res: VercelResponse,
): Promise<void> {
  setHeaders(res);

  // Never execute legacy OTP code or touch the database for retired routes.
  if (isRetiredOtpRequest(req)) {
    sendRetiredOtpResponse(res);
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ success: false, error: 'Method not allowed.', code: 'method-not-allowed' });
    return;
  }

  let action: AuthAction | null = null;
  try {
    assertSameOrigin(req);
    action = readRequest(req);
    // Applies to every modern action, including session and logout. A bad
    // configuration must never access any other database, even to revoke.
    assertTargetDatabase();

    // Fail closed while the SQL migration and UI cutover are incomplete.
    // Logout can still revoke staging cookies when auth is disabled, but
    // only if the verified staging configuration is valid.
    if (process.env.PSS_AUTH_ENABLED !== 'true' && action.action !== 'logout') {
      throw unavailable();
    }

    switch (action.action) {
      case 'start-login':
      case 'start-student-login':
        await beginLogin(req, res, action);
        return;

      case 'resend-login-otp':
        await resendLogin(req, res);
        return;

      case 'verify-login-otp':
        await verifyLogin(req, res, action.otp);
        return;

      case 'session':
        await getSession(req, res);
        return;

      case 'cancel-login':
        res.setHeader('Set-Cookie', clearCookie(OTP_COOKIE));
        await cancelPending(cookieHash(req, OTP_COOKIE));
        res.status(200).json({ success: true });
        return;

      case 'logout':
        await logout(req, res);
        return;
    }
  } catch (error) {
    sendError(res, error);
  } finally {
    // Best-effort reference cleanup; JS cannot promise memory erasure of
    // request strings or serialization buffers. Do not log request bodies.
    if (action?.action === 'start-login') action.password = '';
    if (action?.action === 'verify-login-otp') action.otp = '';
  }
}

