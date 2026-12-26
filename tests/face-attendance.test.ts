// Run with node --import tsx tests/face-attendance.test.ts. No external calls.
import assert from 'node:assert/strict';
import handler from '../api/attendance';
const origin = 'https://pss-trust.vercel.app';
const ticket = 'cda88399-7c22-461f-b68c-7587866e8216';
const search = { action: 'face-preview', trustId: 'TEST-1', self: true };
const staff = '__Host-pss-session=' + Buffer.alloc(32, 7).toString('base64url');
Object.assign(process.env, { VERCEL_ENV: 'production', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_mock_key' });
let calls = 0;
let databaseReply: Record<string, unknown> = { ok: true, ticket, block: null, displayName: 'SP',
  fullName: 'Synthetic Person', studentId: ticket, branchName: 'Example', face_descriptor: [1] };
let last: any;
globalThis.fetch = async (url, init) => {
  assert.ok(String(url).endsWith('/rest/v1/rpc/pss_face_attendance'));
  last = JSON.parse(String(init?.body));
  calls++;
  return new Response(JSON.stringify(databaseReply), { headers: { 'Content-Type': 'application/json' } });
};
async function post(body: object, cookie = '', from = origin) {
  const headers: Record<string, string> = {};
  const res: any = {
    setHeader(k: string, v: string) { headers[k] = v; },
    status(n: number) { res.code = n; return res; },
    json(v: unknown) { res.output = v; },
  };
  await handler({ method: 'POST', headers: { origin: from, host: new URL(origin).host,
    'content-type': 'application/json', cookie }, body } as any, res);
  assert.match(headers['Cache-Control'], /no-store/);
  return { status: res.code, data: res.output, cookie: headers['Set-Cookie'] };
}
assert.equal((await post({ ...search, self: false })).status, 401);
assert.equal((await post(search, '', 'https://example.invalid')).status, 403);
assert.equal((await post({ ...search, source: ticket })).status, 400);
assert.equal((await post({ ...search, action: 'face-approve', ticket, verified: true })).status, 400);
assert.equal((await post({ action: 'mark-present', studentId: ticket, attestation: 'observed-in-person' }, staff)).status, 400);
// Retired approval requests must be rejected even with a valid staff cookie.
assert.equal((await post({ ...search, action: 'face-approve', self: false, ticket,
  verified: true, guardian: true, until: '2027-01-01' }, staff)).status, 400);
assert.equal((await post({ ...search, action: 'face-withdraw', ticket })).status, 400);
assert.equal(calls, 0);
const guest = await post(search, staff);
assert.equal(last.p_session_hash, null);
assert.deepEqual(guest.data, { success: true, ticket, displayName: 'SP', block: null });
assert.match(guest.cookie, /HttpOnly; Secure; SameSite=Strict/);
const visitor = last.p_operation.visitor;
const location = { latitude: 17, longitude: 78, accuracy: 10, timestamp: Date.now() };
const begin = { ...search, action: 'face-start', ticket, consent: true, location };
const cookie = guest.cookie.split(';')[0];
assert.equal((await post(begin)).status, 409);
assert.equal((await post({ ...begin, consent: false }, cookie)).status, 403);
assert.equal((await post({ ...begin, location: { ...location, accuracy: 0 } }, cookie)).status, 422);
assert.equal(calls, 1);
databaseReply = { ok: false, errorCode: 'outside_branch' };
assert.equal((await post(begin, cookie)).status, 403);
assert.equal(last.p_operation.visitor, visitor);
assert.equal(last.p_operation.captureMode, 'quick-v1');
assert.equal((await post({ ...begin, captureMode: 'quick-v1' }, cookie)).status, 400);
for (const plan of [['blink','turn-left','move-closer'], ['turn-right','blink'], ['blink','turn-right'], ['turn-left','blink']]) {
  databaseReply = { ok: true, ticket, plan };
  assert.deepEqual((await post(begin, cookie)).data, { success: true, ticket, plan });
}
const blinkStart = { ...begin, supportsBlinkOnly: true };
const plan = ['blink'];
databaseReply = { ok: true, ticket, plan };
assert.deepEqual((await post(blinkStart, cookie)).data, { success: true, ticket, plan });
assert.equal(last.p_operation.captureMode, 'blink-v1');
assert.equal((await post({ ...blinkStart, plan: [] }, cookie)).status, 400);
assert.equal((await post({ ...blinkStart, supportsBlinkOnly: 'true' }, cookie)).status, 400);
const finish = { ...search, action: 'face-complete', ticket, plan, location, samples: [] as number[][] };
assert.equal((await post(finish, cookie)).status, 400);
assert.equal((await post({ ...finish, match: true }, cookie)).status, 400);
finish.samples = [0.1, 0.11, 0.12].map(x => Array(128).fill(x));
for (const invalid of [[], ['turn-right'], ['move-closer'], ['blink','blink'], ['turn-left','turn-right'], ['blink','move-closer'], ['blink','turn-left','turn-right']]) {
  assert.equal((await post({ ...finish, plan: invalid }, cookie)).status, 400);
}
databaseReply = { ok: false, errorCode: 'no_match' };
assert.equal((await post(finish, cookie)).status, 422);
assert.ok(finish.samples.every(row => row.every(n => n === 0)));
databaseReply = { ok: true, displayName: 'Synthetic Person', ticket, block: null, branchName: 'Example',
  legacy: true, canWithdraw: true };
assert.equal((await post({ ...search, self: false }, staff)).data.displayName, 'Synthetic Person');
assert.ok(last.p_session_hash);
assert.equal(last.p_operation.visitor, undefined);
databaseReply = { ok: true, withdrawn: true };
assert.equal((await post({ ...search, action: 'face-withdraw', self: false, ticket }, staff)).data.withdrawn, true);
console.log('PASS staff isolation, guest initials, location, restricted payloads and sample cleanup.');
