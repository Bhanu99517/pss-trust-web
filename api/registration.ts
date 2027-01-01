import { decodePhoto, saveWithPhoto } from '../server/facePhoto.js';
import { encodedSetting, originalProject, serviceKey } from '../server/portalKeys.js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash, createHmac, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const ORIGIN = 'https://pss-trust.vercel.app';
const PROJECT = originalProject;
const URL = `https://${PROJECT}.supabase.co`;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function sessionHash(req: VercelRequest): string | null {
  const raw = req.headers.cookie;
  if (typeof raw !== 'string' || raw.length > 8192) return null;
  const pairs = raw.split(';').map(v => v.trim()).filter(v => v.startsWith('__Host-pss-session='));
  if (pairs.length !== 1) return null;
  const token = pairs[0].slice('__Host-pss-session='.length);
  if (!/^[A-Za-z0-9_-]{43}$/.test(token) || Buffer.from(token, 'base64url').toString('base64url') !== token) return null;
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

// Map only fields on the chosen form. IDs, approval state and dashboard roles
// are never taken from the browser.
function studentFields(form: Record<string, unknown>) {
  function field(key: string, max = 160, optional = false) {
    const raw = form[key];
    if (optional && raw == null) return '';
    if (typeof raw !== 'string' || raw.length > max || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(raw)
        || (!optional && !raw.trim())) throw Error();
    return raw.trim();
  }
  function choice(key: string, choices: string[]) {
    const value = field(key);
    if (!choices.includes(value)) throw Error();
    return value;
  }
  function year(key: string) {
    const value = form[key];
    if (!['string','number'].includes(typeof value) || !/^\d{4}$/.test(String(value))
      || Number(value) < 1900 || Number(value) > new Date().getUTCFullYear()) throw Error();
    return Number(value);
  }
  function percentage(key: string) {
    const value = field(key,10);
    if (!/^(?:\d{1,3}(?:\.\d{0,2})?|\.\d{1,2})$/.test(value) || Number(value)>100) throw Error();
    return Number(value);
  }
  function phone(key: string, optional = false) {
    const value = field(key,10,optional);
    if ((value || !optional) && !/^[6-9]\d{9}$/.test(value)) throw Error();
    return value || null;
  }
  const grade = choice('classStandard',['10th','intermediate','diploma','degree','b-tech']);
  const school = grade === '10th';
  const degree = grade === 'degree' || grade === 'b-tech';
  const dob = field('dob',10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || new Date(dob).toISOString().slice(0,10)!==dob
      || dob < '1900-01-01' || Date.parse(dob)>Date.now()) throw Error();
  const email = field('email',254,school).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error();
  return {
    full_name:field('fullName'), father_name:field('fatherName'), mother_name:field('motherName'),
    father_occupation:field('fatherOccupation'), mother_occupation:field('motherOccupation'),
    gender:choice('gender',['male','female','other']), dob, email:email || null,
    cast:choice('cast',['SC','ST','BC-A','BC-B','BC-C','BC-D','OBC','OC']),
    address:field('address',1000), trust_branch:field('trustBranch'), class_standard:grade,
    mobile_number:phone('mobileNumber',school), father_mobile:phone('fatherMobile'), mother_mobile:phone('motherMobile'),
    ssc_school:field('sscSchool'), ssc_board:choice('sscBoard',['SSC','CBSE','ICSE','Other']),
    year_of_joining:school ? new Date().getUTCFullYear() : year('yearOfJoining'),
    ...(!school && {
      course_type:grade === 'b-tech' ? 'btech' : grade,
      ssc_year:year('sscYear'), ssc_percentage:percentage('sscPercentage'),
      college_name:field('collegeName'), branch:field('branch'), pin_number:field('pinNumber'),
      diploma_percentage:percentage('diplomaPercentage'),
      btech_year:choice('btechYear',['1st','2nd','3rd','4th'].slice(0,degree?4:grade==='diploma'?3:2)),
    }),
    ...(degree && {
      btech_college:field('btechCollege'), btech_branch:field('btechBranch'), btech_pin:field('btechPin'),
      university_name:choice('universityName',['intermediate','diploma']),
    }),
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  const fail = (status:number,message:string) => res.status(status).json({success:false,message});
  const unavailable = () => fail(503,'Registration is temporarily unavailable. Please contact your branch.');
  if (req.method !== 'POST') return fail(405,'POST required.');
  if (req.headers.origin !== ORIGIN || req.headers.host !== new globalThis.URL(ORIGIN).host ||
      (req.headers['sec-fetch-site'] !== undefined && req.headers['sec-fetch-site'] !== 'same-origin'))
    return fail(403,'Request not authorized.');
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return unavailable();
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return fail(415,'JSON required.');
  let body: unknown;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch { return fail(400,'Invalid request.'); }
  if (!record(body) || Buffer.byteLength(JSON.stringify(body))>(body.action === 'register' ? 720000 : 16384)) return fail(400,'Invalid request.');
  const {action} = body;
  const admin = action === 'generate' || action === 'current';
  if (!admin && action !== 'register' && action !== 'verify' && action !== 'branches') return fail(400,'Unknown action.');
  const hash = admin ? sessionHash(req) : null;
  if (admin && !hash) return fail(401,'Please sign in as Chairman.');
  const key = serviceKey(), secret = encodedSetting('PSS_AUTH_OTP_SECRET');
  if (!key || (action !== 'branches' && !secret)) return unavailable();

  // Domain-separated server-only values. A database snapshot contains neither
  // the six digits nor any material sufficient to test guesses offline.
  const mac = (label:string, value:string) => createHmac('sha256',secret)
    .update('pss-signup-v1:'+label+':'+value).digest('hex');
  const digits = (nonce:string) => String(100000 + parseInt(mac('digits',nonce).slice(0,12),16)%900000);
  let photo: Buffer | null = null;
  const operation: Record<string,unknown> = {action};
  if (action === 'generate') {
    const nonce = randomUUID();
    operation.nonce = nonce;
    operation.proof = mac('proof',digits(nonce));
  } else if (action === 'register' || action === 'verify') {
    if (typeof body.code!=='string' || !/^\d{6}$/.test(body.code)) return fail(400,'Enter the six-digit registration code.');
    if (!record(body.formData)) return fail(400,'Missing student details.');
    try { operation.student = studentFields(body.formData); }
    catch { return fail(400,'Go back and check your student details, contact numbers, dates and marks.'); }
    // Older signup bundles submitted 'register' from the code screen. They cannot
    // handle a verification-only response and must never create a partial record.
    if (action === 'register' && body.descriptor === undefined && body.formData.classStandard !== '10th')
      return fail(409,'This signup form is out of date. Reload the signup page to continue with face registration.');
    if (action === 'register' && body.descriptor !== undefined) {
      const face = body.descriptor;
      if (body.consent !== true || !Array.isArray(face) || face.length !== 128 ||
          !face.every(n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 100) ||
          Math.hypot(...face) <= 1e-6) return fail(400,'Please complete face capture again.');
      photo = decodePhoto(body.photo);
      if (!photo) return fail(400,'A clear JPEG photo is required. Reload the page and capture again.');
      operation.descriptor = face;
      operation.consent = true;
    }
    const ip = String(req.headers['x-vercel-forwarded-for'] ?? req.headers['x-forwarded-for'] ?? 'unknown').split(',')[0].trim();
    operation.source = mac('network',new Date().toISOString().slice(0,10)+':'+ip).slice(0,32);
    operation.proof = mac('proof',body.code);
  }
  try {
    const client = createClient(URL,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
    const {data,error} = photo
      ? await saveWithPhoto(client,photo,'pss_student_signup',hash,operation)
      : await client.rpc('pss_student_signup',{p_session_hash:hash,p_operation:operation});
    if (error || !record(data)) {
      console.error('signup-rpc',action,error?.code || 'invalid-response');
      return unavailable();
    }
    if (data.ok !== true) {
      switch (data.reason) {
        case 'forbidden': return fail(403,'Only a signed-in Chairman can manage signup codes.');
        case 'limited': return fail(429,'Too many attempts. Wait a few minutes and try again.');
        case 'code': return fail(400,'Invalid or expired registration code. Ask the Chairman for the current code.');
        case 'branch': return fail(400,'Go back and choose an available Trust branch.');
        case 'duplicate': return fail(409,'These details may already be registered. Please contact your branch.');
        case 'face': return action === 'verify'
          ? fail(503,'The registration database needs an update before signup codes can be verified. Please contact your branch.')
          : fail(400,'Please complete face capture again.');
        default: return unavailable();
      }
    }
    if (action === 'branches' && Array.isArray(data.branches))
      return res.status(200).json({success:true,branches:data.branches});
    if (action === 'verify' && data.verified === true)
      return res.status(200).json({success:true,verified:true});
    if (action === 'register' && (!operation.descriptor || data.faceSaved === true) &&
        (typeof data.trustId==='string' || data.trustId===null))
      return res.status(200).json({success:true,trustId:data.trustId});
    if (admin) {
      if (action==='current' && data.nonce===null) return res.status(200).json({success:true,code:null,expiresAt:null});
      if (typeof data.nonce==='string' && typeof data.expiresAt==='string') {
        const code = digits(data.nonce);
        if (mac('proof',code) !== data.proof) {
          if (action==='current') return res.status(200).json({success:true,code:null,expiresAt:null});
          return unavailable();
        }
        return res.status(200).json({success:true,code,expiresAt:data.expiresAt});
      }
    }
    return unavailable();
  } catch {
    console.error('signup-rpc',action,'unavailable');
    return unavailable();
  }
}
