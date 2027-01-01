import { decodePhoto, saveWithPhoto } from '../server/facePhoto.js';
import { originalProject, serviceKey } from '../server/portalKeys.js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createHash, randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const ORIGIN = 'https://pss-trust.vercel.app';
const PROJECT = originalProject;
const URL = `https://${PROJECT}.supabase.co`;
const MUTATIONS = new Set(['student-profile','submit-application','update-student','suspend-student','application-status','add-notice','update-notice','archive-notice','update-branch','application-document','approve-student-login','approve-staff-login','recapture-face']);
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
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production')
    return fail(503,'unavailable','Dashboard is available on the production site.');
  if (typeof req.headers['content-type']!=='string' || !/^application\/json(?:;|$)/i.test(req.headers['content-type'])) return fail(415,'bad-request','JSON required.');
  let body: unknown;
  try { if (typeof req.body==='string') { if(req.body.length>2900000) throw new Error(); body=JSON.parse(req.body); } else body=req.body; }
  catch { return fail(400,'bad-request','Invalid request.'); }
  if (!record(body) || typeof body.action!=='string' || Buffer.byteLength(JSON.stringify(body))>2900000)
    return fail(400,'bad-request','Invalid request.');
  const isRead=['dashboard','student-applications'].includes(body.action);
  const createIncharge = body.action === 'create-incharge';
  if (isRead ? Object.keys(body).length!==1 : (!createIncharge && !MUTATIONS.has(body.action)) || Object.keys(body).length!==2 || !record(body.data))
    return fail(400,'bad-request','Invalid request.');
  const hash=sessionHash(req);
  if (!hash) return fail(401,'not-authenticated','Sign in again to access your account.');
  try {
    const key=serviceKey();
    if (!key) {
      console.error('PSS dashboard: check the original project SUPABASE_SERVICE_ROLE_KEY in Production.');
      return fail(503,'configuration-error','Dashboard database connection is not configured. Contact PSS Trust staff.');
    }
    const db=createClient(URL,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
    let operation = body;
    let uploadedPath: string | null=null;
    if(body.action==='submit-application'){
      const input=body.data as Record<string,unknown>;
      if(!record(input.document)) return fail(400,'bad-request','Attach a PDF, JPEG or PNG document (maximum 2 MB).');
      const {base64,type}=input.document;
      if(typeof base64!=='string'||base64.length>2800000||typeof type!=='string'||!['application/pdf','image/jpeg','image/png'].includes(type)||!/^[A-Za-z0-9+/]+={0,2}$/.test(base64))
        return fail(400,'bad-request','Invalid supporting document.');
      const bytes=Buffer.from(base64,'base64');
      const valid=type==='application/pdf'?bytes.subarray(0,5).toString()==='%PDF-':type==='image/png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
      if(!valid||bytes.length>2*1024*1024) return fail(400,'bad-request','Invalid or oversized supporting document.');
      const {data:profile,error:profileError}=await db.rpc('pss_portal_action',{p_session_hash:hash,p_operation:{action:'student-profile',data:{}}}).abortSignal(AbortSignal.timeout(12000));
      if(profileError||!record(profile)||profile.ok!==true||!record(profile.student)||typeof profile.student.id!=='string')return fail(403,'forbidden','Sign in as a verified student to upload documents.');
      const ext=type==='application/pdf'?'pdf':type==='image/png'?'png':'jpg';
      uploadedPath='applications/'+randomUUID()+'.'+ext;
      const upload=await db.storage.from('documents').upload(uploadedPath,bytes,{contentType:type,upsert:false});
      if(upload.error){console.error('PSS supporting document upload failed');return fail(503,'unavailable','Document upload failed. Please try again.');}
      const {document,document_path,...fields}=input;
      operation={action:body.action,data:{...fields,document_path:'documents/'+uploadedPath}};
    } else if(Buffer.byteLength(JSON.stringify(body))>(body.action === 'recapture-face' ? 720000 : 60000)) return fail(400,'bad-request','Invalid request size.');
    let photo: Buffer | null = null;
    if (body.action === 'recapture-face') {
      const {id, descriptor, consent} = body.data as Record<string,unknown>;
      if (typeof id !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id) ||
          consent !== true || !Array.isArray(descriptor) || descriptor.length !== 128 ||
          !descriptor.every(n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 100) ||
          Math.hypot(...descriptor) <= 1e-6) return fail(400,'bad-request','Check the student and capture a clear face.');
      photo = decodePhoto((body.data as Record<string, unknown>).photo);
      if (!photo) return fail(400,'bad-request','Capture a clear JPEG photo before saving.');
      operation = {action:body.action, data:{id,descriptor,consent}};
    }
    // Resolve role and branch access from the session before any admin operations.
    const {data,error} = photo
      ? await saveWithPhoto(db,photo,'pss_recapture_face',hash,operation)
      : await (isRead || createIncharge
        ? db.rpc('pss_dashboard_recovery',{p_session_hash:hash,p_action:createIncharge ? 'dashboard' : body.action})
        : db.rpc('pss_portal_action',{p_session_hash:hash,p_operation:operation})
      ).abortSignal(AbortSignal.timeout(12000));
    if (error) console.error('PSS dashboard RPC', {action:body.action, code:error.code});
    if (error?.code === 'PGRST202' || error?.code === '42883') return fail(503,'database-setup','Dashboard functions are missing in the connected database. Contact PSS Trust staff.');
    if (error || !record(data)) return fail(503,'unavailable','Database access is temporarily unavailable.');
    if (data.ok!==true) {
      if(uploadedPath) await db.storage.from('documents').remove([uploadedPath]);
      if(data.code==='not-authenticated') return fail(401,'not-authenticated','Sign in again to access your account.');
      if(data.code==='no-branch-grant') return fail(403,'no-branch-grant','Dashboard read access has not been approved for your assigned branches.');
      if(data.code==='forbidden') return fail(403,'forbidden','Your account is not authorized for this information.');
      if(data.code==='rate-limited') return fail(429,'rate-limited','Too many requests. Please wait before retrying.');
      if(data.code==='bad-request') return fail(400,'bad-request','Check the supplied fields and try again.');
      if(data.code==='protected-field') return fail(409,'protected-field','Login email, branch, and account status are protected. Ask the Trust administrator to change them.');
      if(data.code==='staff-binding') return fail(409,'staff-binding','Check that this staff record matches a confirmed Supabase Auth user ID and email. No changes were made.');
      if(data.code==='conflict') return fail(409,'conflict','This record was already changed. Refresh and try again.');
      if(data.code==='too-many-records') return fail(503,'too-many-records','Too many records for the recovery view. Ask staff to enable pagination.');
      return fail(503,'unavailable','Database access is temporarily unavailable.');
    }
    if (createIncharge) {
      if (data.role !== 'chairman' || !Array.isArray(data.branchNames))
        return fail(403,'forbidden','Only the Chairman can add incharges.');
      const {email: address, fullName, password, role, branches} = body.data as Record<string,unknown>;
      const email = typeof address === 'string' ? address.trim().toLowerCase() : '';
      if (typeof fullName !== 'string' || !fullName.trim() || fullName.length > 150 ||
          email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
          (role !== 'branch_incharge' && role !== 'super_incharge'))
        return fail(400,'bad-request','Check the name, email and incharge role.');
      if (typeof password !== 'string' || password.length < 10 || Buffer.byteLength(password) > 72)
        return fail(400,'bad-request','Use at least 10 characters and at most 72 bytes for the password.');
      const allowed = new Set(data.branchNames);
      if (!Array.isArray(branches) || !branches.length || new Set(branches).size !== branches.length ||
          (role === 'branch_incharge' && branches.length !== 1) ||
          branches.some(name => typeof name !== 'string' || !name.trim() || name.includes(',') || !allowed.has(name)))
        return fail(400,'bad-request','Select valid branches for this role.');
      const duplicate = () => fail(409,'conflict','An account already uses this email. Existing accounts were left unchanged.');
      if (Array.isArray(data.incharges) && data.incharges.some(person => person.email?.trim().toLowerCase() === email))
        return duplicate();
      const {data: created, error: authError} = await db.auth.admin.createUser({email,password,email_confirm:true});
      if (authError?.code === 'email_exists' || authError?.code === 'user_already_exists') return duplicate();
      if (authError?.code === 'weak_password') return fail(400,'bad-request','Choose a stronger password.');
      if (authError || !created.user) return fail(503,'unavailable','Could not create the staff login.');
      const id = created.user.id;
      const {error: insertError, status} = await db.from('incharges').insert({
        id, email, full_name: fullName.trim(), role, branch: branches.join(', '),
      });
      if (insertError) {
        // An interrupted response may have committed. Only roll back a definite rejection.
        if (status >= 400 && status < 500 && insertError.code !== '23505') {
          const rollback = await db.auth.admin.deleteUser(id);
          if (!rollback.error) return fail(503,'unavailable','Staff record could not be saved. The new login was removed.');
        }
        return fail(503,'unavailable','Login created but staff record unconfirmed. Refresh and check the account before retrying.');
      }
      // Use the existing identity and branch checks. The staff list retries pending grants.
      const approval = await db.rpc('pss_portal_action', {
        p_session_hash: hash,
        p_operation: {action:'approve-staff-login', data:{id,email,role,branches,verified:true}},
      }).abortSignal(AbortSignal.timeout(12000));
      res.status(201).json({success:true,ok:true,loginApproved:!approval.error && approval.data?.ok === true});
      return;
    }
    if (body.action==='application-document') {
      if(typeof data.document!=='string') return fail(404,'bad-request','No supporting document is attached.');
      let path:string;
      try {
        if(data.document.startsWith('documents/')) path=data.document.slice('documents/'.length);
        else {
          const u=new globalThis.URL(data.document);
          const prefix='/storage/v1/object/public/documents/';
          if(u.origin!==URL||!u.pathname.startsWith(prefix)||u.search||u.hash) throw new Error();
          path=decodeURIComponent(u.pathname.slice(prefix.length));
          if(typeof data.trustId!=='string'||!path.startsWith('applications/'+data.trustId+'_'))throw new Error();
        }
        if(!/^applications\/[A-Za-z0-9_. -]+$/.test(path)||path.includes('..'))throw new Error();
      }catch{return fail(404,'bad-request','This older document needs to be reconciled by Trust staff.');}
      const signed=await db.storage.from('documents').createSignedUrl(path,60,{download:true});
      if(signed.error||!signed.data?.signedUrl)return fail(503,'unavailable','Document is temporarily unavailable.');
      res.status(200).json({success:true,ok:true,url:signed.data.signedUrl});return;
    }
    if (Buffer.byteLength(JSON.stringify(data)) > 3_000_000) return fail(503,'too-many-records','Too many records for the recovery view. Ask staff to enable pagination.');
    res.status(200).json({success:true,...data});
  } catch { return fail(503,'unavailable','Database access is temporarily unavailable.'); }
}
