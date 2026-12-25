import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';
import handler from '../api/otp';

const origin = 'https://pss-trust.vercel.app';
const email = 'staff@example.invalid';
const code = '01762139';
const user = {
  id: '65547fa8-687a-4508-999c-ead033d9e4fd',
  email,
  email_confirmed_at: new Date().toISOString(),
  aud: 'authenticated',
  role: 'authenticated',
  app_metadata: {},
  user_metadata: {},
  created_at: new Date().toISOString(),
};
Object.assign(process.env, {
  VERCEL_ENV: 'production',
  SUPABASE_ANON_KEY: 'sb_publishable_test',
  SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_test',
  SMTP_USER: 'sender@example.invalid',
  SMTP_PASS: 'mock-password',
  PSS_AUTH_OTP_SECRET: Buffer.alloc(32, 5).toString('base64url'),
});

let sent = 0,
  verified = 0,
  updated = 0,
  revoked = 0,
  limited = false;
(nodemailer as any).createTransport = () => ({
  sendMail: async (msg: any) => {
    assert.equal(msg.to.address, email);
    assert.ok(msg.text.includes(code));
    assert.match(msg.subject, /reset/i);
    ++sent;
    return { accepted: [email] };
  },
});
function response(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' },
  });
}
globalThis.fetch = async (input: any, init: any) => {
  const url = new URL(input.url || input);
  assert.equal(url.origin, 'https://cnhdlvvuoebmshnxmyvg.supabase.co');
  const body = JSON.parse(init.body || '{}');
  switch (url.pathname) {
    case '/rest/v1/rpc/pss_auth_action':
      assert.equal(body.p_operation.action, 'preflight-login');
      assert.ok(!init.body.includes(email) && !init.body.includes('Example-Pass'));
      return response(limited ? { ok: false, errorCode: 'rate_limited' } : { ok: true });
    case '/auth/v1/admin/generate_link':
      assert.equal(body.type, 'recovery');
      if (body.email !== email) return response({ code: 'user_not_found', message: 'No user' }, 404);
      return response({
        ...user,
        email_otp: code,
        verification_type: 'recovery',
        hashed_token: 'secret-hash',
        action_link: 'private-link',
      });
    case '/auth/v1/verify':
      assert.equal(body.type, 'recovery');
      assert.equal(body.email, email);
      assert.equal(body.token, code);
      if (++verified !== 1) return response({ code: 'otp_expired', message: 'Expired' }, 403);
      return response({
        access_token: 'mock-access',
        refresh_token: 'mock-refresh',
        token_type: 'bearer',
        expires_in: 3600,
        user,
      });
    case '/auth/v1/user':
      assert.equal(init.method, 'PUT');
      assert.equal(new Headers(init.headers).get('authorization'), 'Bearer mock-access');
      assert.equal(body.password, 'Example-Pass-01');
      ++updated;
      return response(user);
    case '/auth/v1/logout':
      assert.equal(url.searchParams.get('scope'), 'global');
      ++revoked;
      return new Response(null, { status: 204 });
    default:
      throw Error('Unexpected request');
  }
};

async function run(body: any, cookie = '', expected = 200, requestOrigin = origin) {
  let result: any,
    status = 0;
  const headers: Record<string, any> = {};
  const res: any = {
    status(n: number) {
      status = n;
      return res;
    },
    setHeader(k: string, v: any) {
      headers[k.toLowerCase()] = v;
      return res;
    },
    json(v: any) {
      result = v;
      return res;
    },
  };
  await handler(
    {
      method: 'POST',
      url: '/api/otp',
      query: {},
      headers: {
        origin: requestOrigin,
        host: 'pss-trust.vercel.app',
        'content-type': 'application/json',
        'sec-fetch-site': 'same-origin',
        cookie,
      },
      body,
    } as any,
    res
  );
  assert.equal(status, expected, JSON.stringify(result));
  for (const value of [
    code,
    email,
    'Example-Pass-01',
    'mock-access',
    'mock-refresh',
    'private-link',
    'secret-hash',
  ])
    assert.ok(!JSON.stringify(result).includes(value));
  assert.ok(!result.authenticated && !result.user);
  return { result, cookie: headers['set-cookie'] };
}
const request = { action: 'request-password-reset', email };
await run(request, '', 403, 'https://other.example');
await run({ ...request, role: 'chairman' }, '', 400);
limited = true;
await run(request, '', 429);
limited = false;
const dummy = await run({ ...request, email: 'missing@example.invalid' });
assert.equal(sent, 0);
const real = await run(request);
assert.deepEqual(Object.keys(dummy.result), Object.keys(real.result));
assert.equal(sent, 1);
assert.match(real.cookie, /^__Host-pss-recovery=.*Secure; HttpOnly; SameSite=Strict/);
const cookie = real.cookie.split(';')[0];
const change = {
  action: 'reset-password',
  code,
  email,
  newPassword: 'Example-Pass-01',
  expiresAt: real.result.expiresAt,
};
await run(change, '', 400);
await run({ ...change, code: '111111' }, cookie, 400);
await run({ ...change, email: 'different@example.invalid' }, cookie, 400);
await run({ ...change, expiresAt: 1 }, cookie, 400);
await run({ ...change, newPassword: 'short' }, cookie, 400);
await run({ ...change, id: user.id }, cookie, 400);
await run(change, dummy.cookie.split(';')[0], 400);
assert.equal(verified, 0);
assert.equal(updated, 0);
const success = await run(change, cookie);
assert.equal(success.result.success, true);
assert.ok(success.cookie.every((v: string) => v.includes('Max-Age=0')));
assert.equal(revoked, 1);
await run(change, cookie, 400);
assert.equal(updated, 1);
console.log(
  'PASS: reset code delivery, cookie and email binding, limits, expiry, update, sign-out and replay rejection.'
);
