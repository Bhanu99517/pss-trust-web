/** PSS Trust production authentication: password + OTP for staff, email OTP for approved students.
 * Uses the original project's private RPCs and HttpOnly cookies. See .env.example.
 * Legacy public OTP/signup endpoints remain retired. No staging feature flags required. */
import { originalProject, serviceKey, publicKey, cleanSetting, encodedSetting, keyIssues } from '../server/portalKeys.js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import nodemailer, { type Transporter } from 'nodemailer';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

const PRODUCTION_ORIGIN = 'https://pss-trust.vercel.app';
const PRODUCTION_PROJECT_REF = originalProject;

// The application is pinned to the original project. Preview deployments cannot use it.
function targetProjectRef(): string {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') throw unavailable();
  return PRODUCTION_PROJECT_REF;
}
const RECOVERY_COOKIE = '__Host-pss-recovery';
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
  | { action: 'request-password-reset'; email: string }
  | { action: 'reset-password'; email: string; code: string; expiresAt: number; newPassword: string }
  | { action: 'start-login'; email: string; password: string }
  | { action: 'start-student-login'; email: string }
  | { action: 'verify-login-otp'; otp: string }
  | { action: 'change-password'; password: string; newPassword: string }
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

function configError(setting: string): AuthRequestError {
  console.error('PSS auth: check Production setting', setting);
  return new AuthRequestError(503, 'configuration-error', 'Sign-in is not configured. Contact PSS Trust staff.');
}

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
  targetProjectRef();
  return PRODUCTION_ORIGIN;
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
    case 'request-password-reset':
      exactFields(body, ['action', 'email']);
      return { action: body.action, email: emailOrThrow(body.email) };

    case 'reset-password':
      exactFields(body, ['action', 'email', 'code', 'expiresAt', 'newPassword']);
      if (typeof body.code !== 'string' || !/^\d{6,10}$/.test(body.code) ||
          typeof body.expiresAt !== 'number' || !Number.isSafeInteger(body.expiresAt) ||
          typeof body.newPassword !== 'string' || body.newPassword.length < 10 ||
          Buffer.byteLength(body.newPassword, 'utf8') > 72 || body.newPassword.includes('\0')) {
        throw invalidRequest('Check the verification code and new password.');
      }
      return { action: body.action, email: emailOrThrow(body.email), code: body.code,
        expiresAt: body.expiresAt, newPassword: body.newPassword };

    case 'start-login':
      exactFields(body, ['action', 'email', 'password']);
      if (typeof body.password !== 'string' || body.password.length === 0 ||
          Buffer.byteLength(body.password, 'utf8') > 4096) {
        throw invalidRequest('Enter your email and password.');
      }
      return { action: body.action, email: emailOrThrow(body.email), password: body.password };

    case 'change-password':
      exactFields(body,['action','password','newPassword']);
      if(typeof body.password!=='string'||!body.password||body.password.length>4096 ||
         typeof body.newPassword!=='string'||body.newPassword.length<10||body.newPassword.length>72||
         body.password===body.newPassword) throw invalidRequest('Use a new password of 10–72 characters.');
      return {action:body.action,password:body.password,newPassword:body.newPassword};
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
  const deadline = AbortSignal.timeout(AUTH_TIMEOUT_MS);
  const signal = init?.signal
    ? AbortSignal.any([init.signal, deadline])
    : deadline;
  return fetch(input, { ...init, signal, redirect: 'error' });
}

function database(): SupabaseClient {
  const url = supabaseUrl();
  const key = serviceKey();
  if (!key) throw configError('SUPABASE_SERVICE_ROLE_KEY');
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

    if (error) console.error('PSS auth RPC', { action: operation.action, code: error.code });
    if (error?.code === 'PGRST202' || error?.code === '42883')
      throw new AuthRequestError(503,'database-setup','Authentication functions are missing. Contact PSS Trust staff.');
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

// Accept the same 32 random bytes in the three common encodings. Do not
// reinterpret cookies or allow a password, short key or generated fallback.
function otpSecret(): Buffer | null {
  const value = encodedSetting('PSS_AUTH_OTP_SECRET');
  // Support canonical 32-byte standard and URL-safe encodings, with or
  // without base64 padding. Cookie token validation remains unchanged.
  const urlKey = value.replace(/=$/, '');
  if (validToken(urlKey)) return Buffer.from(urlKey, 'base64url');
  if (/^[a-fA-F0-9]{64}$/.test(value)) return Buffer.from(value, 'hex');
  if (/^[a-zA-Z0-9+/]{43}=?$/.test(value)) {
    const key = Buffer.from(value, 'base64');
    if (key.toString('base64').slice(0, -1) === urlKey) return key;
    key.fill(0);
  }
  return null;
}

function secretBytes(): Buffer {
  const bytes = otpSecret();
  if (!bytes) throw configError('PSS_AUTH_OTP_SECRET');
  return bytes;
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

function mailSettings() {
  const user = normalizeEmail(cleanSetting(process.env.SMTP_USER));
  const host = cleanSetting(process.env.SMTP_HOST) || 'smtp.gmail.com';
  const port = Number(cleanSetting(process.env.SMTP_PORT) || '587');
  const pass = host === 'smtp.gmail.com'
    ? cleanSetting(process.env.SMTP_PASS).replace(/\s+/g, '') : process.env.SMTP_PASS;

  return user && pass && /^[a-zA-Z0-9.-]+$/.test(host) && (port === 465 || port === 587)
    ? {user, pass, host, port} : null;
}

function smtp(): Transporter {
  if (mailer) return mailer;
  const settings = mailSettings();
  if (!settings) {
    console.error('PSS auth configuration: invalid SMTP settings');
    throw new AuthRequestError(503,'mail-configuration','Email sign-in is not configured. Contact PSS Trust staff.');
  }

  const { user, pass, host, port } = settings;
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
  const from = normalizeEmail(cleanSetting(process.env.SMTP_USER));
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
    console.error('PSS auth: SMTP delivery failed (check Gmail app password and SMTP settings)');
    throw new AuthRequestError(503,'mail-delivery','We could not send the verification email. Please retry or contact PSS Trust staff.');
  }
}

function passwordClient() {
  const key = publicKey();
  if (!key) throw configError('SUPABASE_ANON_KEY');
  return createClient(supabaseUrl(), key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: { fetch: timedFetch },
  });
}

// Recovery never issues a portal session. A separate HttpOnly proof binds a
// short-lived Supabase recovery code to this browser and email. Supabase
// consumes the code once. The database rate limits requests across instances.
function recoveryProof(email: string, code: string, expires: number): string {
  const digest = keyedHash('password-recovery', JSON.stringify([email, code, expires]));
  return Buffer.from(digest, 'hex').toString('base64url');
}

async function limitRecovery(req: VercelRequest, email: string, step: 'send' | 'verify') {
  await authRpc({
    action: 'preflight-login', mode: 'staff-password', ipKey: ipKey(req),
    emailKey: keyedHash('password-recovery-' + step, email),
  });
}

async function requestRecovery(req: VercelRequest, res: VercelResponse, email: string) {
  const transport = smtp();
  const from = emailOrThrow(cleanSetting(process.env.SMTP_USER));
  await limitRecovery(req, email, 'send');
  const { data, error } = await database().auth.admin.generateLink({ type: 'recovery', email });
  if (error && error.code !== 'user_not_found' && error.status !== 404 &&
      error.status !== 422 && error.status !== 400) {
    console.error('PSS recovery: unable to generate code', error.status);
    throw unavailable();
  }
  const expires = Date.now() + OTP_SECONDS * 1000;
  let proof = newToken();
  // Unknown or unconfirmed accounts receive an indistinguishable dummy
  // receipt. Only send mail to the address returned by the identity provider.
  if (!error && data?.user?.email_confirmed_at && normalizeEmail(data.user.email) === email) {
    const code = data.properties?.email_otp;
    if (data.properties?.verification_type !== 'recovery' || !code || !/^\d{6,10}$/.test(code)) {
      console.error('PSS recovery: unexpected recovery receipt');
      throw unavailable();
    }
    proof = recoveryProof(email, code, expires);
    try {
      const sent = await transport.sendMail({
        from: { name: 'PSS Trust', address: from }, to: { name: '', address: email },
        subject: 'Reset your PSS Trust password',
        text: [
          'Your PSS Trust password reset code is: ' + code,
          'Enter it on the same device and browser within 5 minutes. This is not a sign-in code.',
          'Never share this code. If you did not request a password change, ignore this email.',
        ].join('\n\n'),
      });
      if (!sent.accepted?.length) throw unavailable();
    } catch {
      // A mail failure must not reveal whether a given email is registered.
      console.error('PSS recovery: SMTP delivery failed');
      proof = newToken();
    }
  }
  res.setHeader('Set-Cookie', activeCookie(RECOVERY_COOKIE, proof, expires, OTP_SECONDS));
  res.status(200).json({ success: true, expiresAt: expires });
}

async function finishRecovery(
  req: VercelRequest, res: VercelResponse, action: Extract<AuthAction, { action: 'reset-password' }>,
) {
  const { email, code, expiresAt } = action;
  const proof = readCookie(req, RECOVERY_COOKIE);
  const reject = () => new AuthRequestError(400, 'invalid-reset', 'Invalid or expired reset code.');
  if (!proof || expiresAt <= Date.now() || expiresAt > Date.now() + OTP_SECONDS * 1000 + 5000) throw reject();
  await limitRecovery(req, email, 'verify');
  const expected = recoveryProof(email, code, expiresAt);
  if (!timingSafeEqual(Buffer.from(proof), Buffer.from(expected))) throw reject();

  // Use the recovered user's temporary session for the password update.
  // Never accept a user ID, a role, or a Supabase token from the browser.
  const client = passwordClient();
  const { data, error } = await client.auth.verifyOtp({ type: 'recovery', email, token: code });
  if (error?.status === 429) throw fromDatabaseError('rate_limited');
  if (error && (!error.status || error.status >= 500)) throw unavailable();
  if (error || !data?.session) throw reject();
  res.setHeader('Set-Cookie', clearCookie(RECOVERY_COOKIE));
  try {
    if (!data.user?.email_confirmed_at || !isUuid(data.user.id) ||
        normalizeEmail(data.user.email) !== email || data.session.user.id !== data.user.id) throw reject();
    const updated = await client.auth.updateUser({ password: action.newPassword });
    if (updated.error || updated.data.user?.id !== data.user.id) {
      throw new AuthRequestError(400, 'reset-update', 'Password could not be updated. Request a new code and use a different password.');
    }
    res.setHeader('Set-Cookie', [
      clearCookie(RECOVERY_COOKIE), clearCookie(SESSION_COOKIE), clearCookie(OTP_COOKIE),
    ]);
    res.status(200).json({ success: true });
  } finally {
    try { await client.auth.signOut({ scope: 'global' }); } catch { /* No tokens leave the server. */ }
  }
}

async function verifiedStaffSubject(email: string, password: string): Promise<string> {
  const client = passwordClient();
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

// A deployment check can confirm access without attempting a login, looking
// up anyone, or sending mail. Use only fixed read operations with no identity.
// Normal page loads never wait for this. Coalesce concurrent requests.
let lastCheck: { until: number; result: Promise<boolean> } | undefined;
async function checkPortalServices(): Promise<boolean> {
  const key = publicKey();
  if (!key || !serviceKey()) return false;
  if (lastCheck && lastCheck.until > Date.now()) return lastCheck.result;
  const result = (async () => {
    const db = database();
    const deadline = AbortSignal.timeout(6000);
    const [health, auth, dashboard, attendance] = await Promise.all([
      timedFetch(supabaseUrl() + '/auth/v1/health', { headers: { apikey: key }, signal: deadline }),
      db.rpc(DB_FUNCTION, { p_operation: { action: 'session', sessionHash: null } }).abortSignal(deadline),
      db.rpc('pss_dashboard_recovery', { p_session_hash: null, p_action: 'dashboard' }).abortSignal(deadline),
      db.rpc('pss_attendance_action', { p_session_hash: null, p_operation: { action: 'list-branches' } }).abortSignal(deadline),
    ]);
    return health.ok && !auth.error && auth.data?.ok === true && auth.data.authenticated === false &&
      !dashboard.error && dashboard.data?.ok === false && dashboard.data.code === 'not-authenticated' &&
      !attendance.error && attendance.data?.ok === false && attendance.data.errorCode === 'unauthenticated';
  })().catch(() => false);
  lastCheck = { until: Date.now() + 300000, result };
  return result;
}

let setupLogged = false;
// Presence and format only. No database rows, keys or addresses are returned.
function anonymous(res: VercelResponse, servicesReady?: boolean): void {
  // Fixed support codes only. Never send any environment values, account
  // information, raw errors, key fragments, or per-user state to a visitor.
  const setup: string[] = [];
  if (!serviceKey()) setup.push('DB');
  const key = otpSecret();
  if (!key) setup.push('OTP');
  key?.fill(0);
  if (!mailSettings()) setup.push('MAIL');
  const studentConfigured = setup.length === 0;
  if (!publicKey()) setup.push('AUTH');
  const issues = setup.includes('AUTH') || setup.includes('DB') ? keyIssues() : null;
  // Report a shared category only if BOTH keys fail the same check. No
  // key metadata, project ID, or individual failure details leave the server.
  const sharedKeyIssue = issues?.database && issues.database === issues.passwordAuth
    ? issues.database : null;
  if (setup.length && !setupLogged) {
    setupLogged = true;
    console.error('PSS Production settings', {
      ...issues,
      otp: key ? null : encodedSetting('PSS_AUTH_OTP_SECRET') ? 'format' : 'missing',
      mail: setup.includes('MAIL') ? 'check SMTP settings' : null,
    });
  }
  res.setHeader('Set-Cookie', clearCookie(SESSION_COOKIE));
  res.status(200).json({
    success:true, authenticated:false, staffConfigured:setup.length === 0, studentConfigured,
    ...(setup.length ? { setup } : {}),
    ...(servicesReady === undefined ? {} : { servicesReady }),
    ...(sharedKeyIssue ? { keyPair: sharedKeyIssue } : {}),
  });
}

async function getSession(req: VercelRequest, res: VercelResponse): Promise<void> {
  const sessionHash = cookieHash(req, SESSION_COOKIE);
  if (!sessionHash) {
    anonymous(res, req.query?.readiness === '1' ? await checkPortalServices() : undefined);
    return;
  }
  const data = await authRpc({ action: 'session', sessionHash });
  if (data.authenticated === false) {
    anonymous(res);
    return;
  }
  const session = readSession(data);
  res.status(200).json({ success: true, authenticated: true, ...session });
}

async function changePassword(req: VercelRequest,res: VercelResponse,action: Extract<AuthAction,{action:'change-password'}>) {
  const hash=cookieHash(req,SESSION_COOKIE);
  if(!hash) throw fromDatabaseError('unauthenticated');
  const session=readSession(await authRpc({action:'session',sessionHash:hash}));
  if(session.user.role==='student') throw fromDatabaseError('forbidden');
  const subject=await verifiedStaffSubject(session.user.email,action.password);
  // RPC rechecks the current OTP-backed session and verified subject atomically.
  const {data,error}=await database().rpc('pss_portal_action',{p_session_hash:hash,p_operation:{action:'revoke-sessions',data:{subject}}}).abortSignal(AbortSignal.timeout(DB_TIMEOUT_MS));
  if(error||!isRecord(data)||data.ok!==true) throw unavailable();
  res.setHeader('Set-Cookie',[clearCookie(SESSION_COOKIE),clearCookie(OTP_COOKIE)]);
  const result=await database().auth.admin.updateUserById(subject.slice(9),{password:action.newPassword});
  if(result.error) throw new AuthRequestError(400,'password-update','Password could not be changed. Sign in again using your current password.');
  res.status(200).json({success:true});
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
    // Signed-out visitors do not require a database lookup. Validate
    // credentials on use, and verify every existing session with the DB.
    if (['start-login', 'request-password-reset', 'reset-password'].includes(action.action) && !publicKey()) throw configError('SUPABASE_ANON_KEY');

    switch (action.action) {
      case 'request-password-reset':
        await requestRecovery(req, res, action.email);
        return;
      case 'reset-password':
        await finishRecovery(req, res, action);
        return;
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

      case 'change-password':
        await changePassword(req,res,action);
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
    if (action?.action === 'reset-password') { action.code = ''; action.newPassword = ''; }
    if (action?.action === 'change-password') {action.password='';action.newPassword='';}
  }
}
