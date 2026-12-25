import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const ORIGIN = 'https://pss-trust.vercel.app';
const PROJECT = 'cnhdlvvuoebmshnxmyvg';
const URL = `https://${PROJECT}.supabase.co`;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function validKey(key: string): boolean {
  if (/^sb_secret_[A-Za-z0-9_-]+$/.test(key)) return true;
  try {
    const parts = key.split('.');
    if (parts.length !== 3) return false;
    const c: unknown = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    return record(c) && c.ref === PROJECT && c.role === 'service_role';
  } catch { return false; }
}
function sessionHash(req: VercelRequest): string | null {
  const raw = req.headers.cookie;
  if (typeof raw !== 'string' || raw.length > 8192) return null;
  const pairs = raw.split(';').map(v => v.trim()).filter(v => v.startsWith('__Host-pss-session='));
  if (pairs.length !== 1) return null;
  const token = pairs[0].slice('__Host-pss-session='.length);
  if (!/^[A-Za-z0-9_-]{43}$/.test(token) || Buffer.from(token, 'base64url').toString('base64url') !== token) return null;
  return createHash('sha256').update(token, 'utf8').digest('hex');
}
export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader('Cache-Control','private, no-store, max-age=0');
  res.setHeader('Pragma','no-cache');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  const fail = (status: number, code: string, error: string) => { res.status(status).json({success:false,code,error}); };
  if (req.method !== 'POST') { res.setHeader('Allow','POST'); return fail(405,'method-not-allowed','POST required.'); }
  if (req.headers.origin !== ORIGIN || req.headers.host !== new globalThis.URL(ORIGIN).host ||
      (req.headers['sec-fetch-site'] !== undefined && req.headers['sec-fetch-site'] !== 'same-origin')) return fail(403,'forbidden-origin','Request not authorized.');
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (process.env.VERCEL !== '1' || process.env.VERCEL_ENV !== 'production' ||
      process.env.PSS_DEPLOYMENT_TARGET !== 'production' || process.env.PSS_FACE_APP_ORIGIN !== ORIGIN ||
      process.env.PSS_AUTH_ENABLED !== 'true' || process.env.PSS_DASHBOARD_READ_ENABLED !== 'true' ||
      ![URL,URL+'/'].includes(process.env.SUPABASE_URL || '') || !validKey(key))
    return fail(503,'unavailable','Dashboard is not configured or is temporarily unavailable.');
  if (typeof req.headers['content-type']!=='string' || !/^application\/json(?:;|$)/i.test(req.headers['content-type'])) return fail(415,'bad-request','JSON required.');
  let body: unknown;
  try { if (typeof req.body==='string') { if(req.body.length>256) throw new Error(); body=JSON.parse(req.body); } else body=req.body; }
  catch { return fail(400,'bad-request','Invalid request.'); }
  if (!record(body) || Object.keys(body).length!==1 || typeof body.action!=='string' || !['dashboard','student-applications'].includes(body.action))
    return fail(400,'bad-request','Invalid request.');
  const hash=sessionHash(req);
  if (!hash) return fail(401,'not-authenticated','Sign in again to access your account.');
  try {
    const db=createClient(URL,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
    const {data,error}=await db.rpc('pss_dashboard_recovery',{p_session_hash:hash,p_action:body.action}).abortSignal(AbortSignal.timeout(12000));
    if (error || !record(data)) return fail(503,'unavailable','Database access is temporarily unavailable.');
    if (data.ok!==true) {
      if(data.code==='not-authenticated') return fail(401,'not-authenticated','Sign in again to access your account.');
      if(data.code==='no-branch-grant') return fail(403,'no-branch-grant','Dashboard read access has not been approved for your assigned branches.');
      if(data.code==='forbidden') return fail(403,'forbidden','Your account is not authorized for this information.');
      if(data.code==='too-many-records') return fail(503,'too-many-records','Too many records for the recovery view. Ask staff to enable pagination.');
      return fail(503,'unavailable','Database access is temporarily unavailable.');
    }
    if (Buffer.byteLength(JSON.stringify(data)) > 3_000_000) return fail(503,'too-many-records','Too many records for the recovery view. Ask staff to enable pagination.');
    res.status(200).json({success:true,...data});
  } catch { return fail(503,'unavailable','Database access is temporarily unavailable.'); }
}
