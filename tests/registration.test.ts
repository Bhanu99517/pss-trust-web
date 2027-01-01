// Run with node --import tsx tests/registration.test.ts. No production requests.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import handler from '../api/registration.ts';

Object.assign(process.env, {
  VERCEL_ENV:'production', SUPABASE_SERVICE_ROLE_KEY:'sb_secret_test_only',
  PSS_AUTH_OTP_SECRET:Buffer.alloc(32,9).toString('base64url'),
});
const token = Buffer.alloc(32,1).toString('base64url');
const hash = createHash('sha256').update(token).digest('hex');
const origin = 'https://pss-trust.vercel.app';
let last: any, calls = 0;
let imageUrl = "";
let current: any = {ok:true,nonce:null};
globalThis.fetch = async (url,init) => {
  calls++;
  if (String(url).includes('/storage/v1/object/')) {
    assert.equal(last.action,'prepare-photo');
    imageUrl=String(url).replace('/object/', '/object/authenticated/');
    return Response.json({Key:'photo'});
  }
  assert.equal(new URL(String(url)).pathname,'/rest/v1/rpc/pss_student_signup');
  const {p_operation: op, p_session_hash} = JSON.parse(String(init?.body));
  last = op;
  const json = (body:unknown) => new Response(JSON.stringify(body),{headers:{'content-type':'application/json'}});
  if (op.action === 'branches') return json({ok:true,branches:['ABC'],private:'omit'});
  if (op.action === 'verify' || op.action === 'register' || op.action === 'prepare-photo') {
    assert.equal(p_session_hash,null);
    if (op.proof !== current.proof) return json({ok:false,reason:'code'});
    if (op.action === 'prepare-photo') return json({ok:true,photoReady:true});
    if (op.descriptor) {
      assert.ok(imageUrl.includes('/student-face-photos/'));
      assert.equal(op.imageUrl,imageUrl);
      assert.equal(op.photo,undefined);
    }
    if (op.action === 'verify') return json({ok:true,verified:true});
    return json({ok:true,trustId:null,faceSaved:Boolean(op.descriptor)});
  }
  assert.equal(p_session_hash,hash);
  if (op.action === 'generate') current = {ok:true,nonce:op.nonce,proof:op.proof,expiresAt:new Date(Date.now()+3600000).toISOString()};
  return json(current);
};

async function request(body:object, status:number, chairman=false) {
  let output:any, actual:number | undefined;
  const headers:Record<string,string> = {};
  const req = {method:'POST',headers:{origin,host:new URL(origin).host,'content-type':'application/json',
    cookie: chairman ? '__Host-pss-session='+token : ''},body};
  const res = {setHeader(k:string,v:string){headers[k]=v;},status(s:number){actual=s;return res;},json(v:unknown){output=v;}};
  await handler(req as any,res as any);
  assert.equal(actual,status);
  assert.match(headers['Cache-Control'],/no-store/);
  return output;
}
await request({action:'generate',role:'chairman'},401);
await request({action:'current'},401);
assert.equal(calls,0);
assert.deepEqual(await request({action:'branches'},200),{success:true,branches:['ABC']});
const generated = await request({action:'generate'},200,true);
assert.match(generated.code,/^[0-9]{6}$/);
assert.deepEqual(Object.keys(generated).sort(),['code','expiresAt','success']);
assert.deepEqual(await request({action:'current'},200,true),generated);
const formData = {
  classStandard:'10th',fullName:'Student Example',fatherName:'Example',motherName:'Example',
  dob:'2010-10-01',cast:'OC',gender:'other',motherMobile:'9876543210',fatherMobile:'9876543210',
  fatherOccupation:'Example',motherOccupation:'Example',address:'Sample',trustBranch:'ABC',
  sscSchool:'Example School',sscBoard:'SSC',status:'Active',trust_id:'forged',dashboard_role:'chairman',
};
await request({action:'register',code:'000000',formData},400);
const valid={action:'register',code:generated.code,formData};
await request({...valid,action:'verify',code:'000000'},400);
assert.deepEqual(await request({...valid,action:'verify'},200),{success:true,verified:true});
assert.equal(last.action,'verify');
assert.equal(last.descriptor,undefined);
const descriptor=Array.from({length:128},(_,i)=>i%2 ? 0.1 : -0.1);
const photo=Buffer.from([255,216,255,224,255,217]).toString('base64');
const enrollment={...valid,descriptor,consent:true,photo};
await request({...enrollment,photo:undefined},400);
await request({...enrollment,photo:'invalid'},400);
await request({...enrollment,consent:false},400);
await request({...enrollment,descriptor:[1]},400);
await request({...enrollment,descriptor:Array(128).fill(0)},400);
await request({...enrollment,code:'000000'},400);
assert.deepEqual(await request(enrollment,200),{success:true,trustId:null});
assert.deepEqual(last.descriptor,descriptor);
assert.equal(last.consent,true);
const diploma = {...formData,classStandard:'diploma',email:'student@example.org',mobileNumber:'9876543210',
  yearOfJoining:'2024',sscYear:'2023',sscPercentage:'85',collegeName:'Example College',branch:'Civil',
  pinNumber:'12345',diplomaPercentage:'82',btechYear:'1st'};
await request({...valid,action:'verify',formData:diploma},200);
assert.equal(last.action,'verify');
assert.equal(last.descriptor,undefined);
const oldForm = await request({...valid,formData:diploma},409);
assert.match(oldForm.message,/Reload the signup page/);
assert.equal(last.action,'verify');
await request({...enrollment,formData:diploma},200);
await request(valid,200);
assert.equal(last.student.email,null);
assert.equal(last.student.mobile_number,null);
assert.equal(last.student.ssc_school,'Example School');
assert.equal(last.code,undefined);
for(const key of ['status','trust_id','dashboard_role','id']) assert.ok(!(key in last.student));
const before=calls;
for (const change of [{dob:'2010-02-29'},{fatherMobile:'1234'},{classStandard:'degree'}]) {
  await request({...valid,formData:{...formData,...change}},400);
}
assert.equal(calls,before);
console.log('PASS registration API, Chairman cookie, registration code and protected fields');
