import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import handler from '../api/dashboard';
const origin='https://pss-trust.vercel.app';
for(const name of ['PSS_DEPLOYMENT_TARGET','PSS_FACE_APP_ORIGIN','PSS_AUTH_ENABLED','PSS_DASHBOARD_READ_ENABLED','SUPABASE_URL']) delete process.env[name];
Object.assign(process.env,{VERCEL_ENV:'production',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_mock_key'});
const mockToken=Buffer.alloc(32,7).toString('base64url');
let expectedAction='dashboard';let called=0; let reply: any={ok:false,code:'no-branch-grant'};
globalThis.fetch=async(input:any,init:any)=>{
 called++;
 assert.match(String(input),expectedAction==='dashboard'?/\/rest\/v1\/rpc\/pss_dashboard_recovery$/:/\/rest\/v1\/rpc\/pss_portal_action$/);
 const p=JSON.parse(init.body);
 assert.equal(p.p_session_hash,createHash('sha256').update(mockToken).digest('hex'));
 assert.equal(p.p_action ?? p.p_operation.action,expectedAction);
 assert.ok(!String(input).includes('jlphusmospcbvjqmxlnp'));
 return new Response(JSON.stringify(reply),{status:200,headers:{'Content-Type':'application/json'}});
};
async function request(overrides:any={}) {
 let status=0;let output:any;const headers:any={};
 const req:any={method:'POST',headers:{origin,host:'pss-trust.vercel.app','content-type':'application/json','sec-fetch-site':'same-origin'},body:{action:'dashboard'},...overrides};
 const res:any={setHeader:(k:string,v:any)=>headers[k]=v,status:(v:number)=>{status=v;return res},json:(v:any)=>{output=v;}};
 await handler(req,res);
 assert.equal(headers['Cache-Control'],'private, no-store, max-age=0');
 return {status,output};
}
let r=await request();assert.equal(r.status,401);assert.equal(called,0);
r=await request({method:'GET'});assert.equal(r.status,405);assert.equal(called,0);
const signed={origin,host:'pss-trust.vercel.app','content-type':'application/json','sec-fetch-site':'same-origin',cookie:'__Host-pss-session='+mockToken};
r=await request({headers:{...signed,origin:'https://example.invalid'}});assert.equal(r.status,403);assert.equal(called,0);
r=await request({headers:signed,body:{action:'dashboard',branch:'all'}});assert.equal(r.status,400);assert.equal(called,0);
r=await request({headers:{...signed,cookie:signed.cookie+'; '+signed.cookie}});assert.equal(r.status,401);assert.equal(called,0);
process.env.VERCEL_ENV='preview';
r=await request({headers:signed});assert.equal(r.status,503);assert.equal(called,0);
process.env.VERCEL_ENV='production';
r=await request({headers:signed});assert.equal(r.status,403);assert.equal(called,1);
reply={ok:true,role:'chairman',branchNames:['BHEL'],todayDate:'2026-12-25',students:[],applications:[],attendance:[],notices:[],branches:[],incharges:[]};
r=await request({headers:signed});assert.equal(r.status,200);assert.equal(r.output.success,true);assert.equal(called,2);
console.log('PASS: origin, method, cookie, body, production pin, denial and success response (mocked database).');

expectedAction='update-student';reply={ok:false,code:'forbidden'};
r=await request({headers:signed,body:{action:'update-student',data:{id:'invalid'}}});assert.equal(r.status,403);
reply={ok:true};
r=await request({headers:signed,body:{action:'update-student',data:{id:'verified-id',full_name:'Example'}}});assert.equal(r.status,200);
r=await request({headers:signed,body:{action:'arbitrary-table',data:{}}});assert.equal(r.status,400);
console.log('PASS: protected mutation routing and forbidden/unknown mutation denial.');
expectedAction='approve-staff-login';
r=await request({headers:signed,body:{action:expectedAction,data:{verified:true}}});assert.equal(r.status,200);
delete process.env.SUPABASE_SERVICE_ROLE_KEY;delete process.env.SUPABASE_SECRET_KEY;delete process.env.SUPABASE_SERVICE_KEY;
const previous=called;
r=await request();assert.equal(r.status,401);
r=await request({headers:signed});assert.equal(r.status,503);assert.equal(called,previous);
process.env.SUPABASE_SECRET_KEY=' sb_secret_mock_key\n';
reply={ok:false,code:'staff-binding'};
r=await request({headers:signed,body:{action:expectedAction,data:{verified:true}}});assert.equal(r.status,409);
console.log('PASS: dashboard requires a server key and honors staff binding conflicts.');

expectedAction='dashboard';
const input={email:'Staff@example.org',fullName:'Test User',password:'Test-Password-123',role:'branch_incharge',branches:['BHEL']};
const createStaff=(fields={})=>request({headers:signed,body:{action:'create-incharge',data:{...input,...fields}}});
reply={ok:true,role:'super_incharge',branchNames:['BHEL']};
assert.equal((await createStaff()).status,403);
reply={...reply,role:'chairman',incharges:[]};
assert.equal((await createStaff({role:'chairman'})).status,400);
assert.equal((await createStaff({branches:['Other']})).status,400);
assert.equal((await createStaff({branches:[]})).status,400);
const rpc=globalThis.fetch;
const id='d754d4c6-77df-4961-965d-84b88c297634';
let saved=false;
globalThis.fetch=async(url:any,init:any)=>{
  if(String(url).endsWith('/rpc/pss_portal_action')){
    assert.equal(saved,true);
    const operation=JSON.parse(init.body);
    assert.equal(operation.p_session_hash,createHash('sha256').update(mockToken).digest('hex'));
    assert.deepEqual(operation.p_operation,{action:'approve-staff-login',data:{
      id,email:'staff@example.org',role:input.role,branches:input.branches,verified:true,
    }});
    return Response.json({ok:true});
  }
  if(String(url).includes('/rpc/')) return rpc(url,init);
  const payload=JSON.parse(init.body);
  if(String(url).endsWith('/auth/v1/admin/users')){
    assert.deepEqual(payload,{email:'staff@example.org',password:input.password,email_confirm:true});
    return Response.json({id,email:payload.email});
  }
  assert.match(String(url),/\/rest\/v1\/incharges$/);
  assert.deepEqual(payload,{id,email:'staff@example.org',full_name:input.fullName,role:input.role,branch:'BHEL'});
  saved=true;
  return new Response(null,{status:201});
};
const result=await createStaff();
assert.equal(result.status,201);
assert.equal(saved,true);
assert.deepEqual(result.output,{success:true,ok:true,loginApproved:true});
console.log('PASS: chairman-only staff creation, role and branch restrictions, staff identity binding.');

const descriptor = Array(128).fill(0.12);
const capture = (data:object) => request({headers:signed,body:{action:'recapture-face',data}});
const photo=Buffer.from([255,216,255,224,255,217]).toString('base64');
let imageUrl = '';
let rejectSave=false;
let removed=false;
let recaptures = 0;
globalThis.fetch = async (url:any,init:any) => {
  if (String(url).includes('/storage/v1/object/')) {
    if (init.method==='DELETE') {
      assert.deepEqual(JSON.parse(init.body).prefixes,[imageUrl.split('/').pop()]);
      removed=true;
      return Response.json([]);
    }
    assert.ok(recaptures>0);
    imageUrl=String(url).replace('/object/', '/object/authenticated/');
    return Response.json({Key:'photo'});
  }
  recaptures++;
  assert.match(String(url), /\/rpc\/pss_recapture_face$/);
  const body = JSON.parse(init.body);
  assert.equal(body.p_session_hash,createHash('sha256').update(mockToken).digest('hex'));
  assert.deepEqual(body.p_operation.data,{id,descriptor,consent:true});
  if(body.p_operation.action==='prepare-photo') {
    return Response.json(recaptures === 1 ? {ok:false,code:'forbidden'} : {ok:true,photoReady:true});
  }
  assert.equal(body.p_operation.action,'recapture-face');
  assert.ok(imageUrl.includes('/student-face-photos/'));
  assert.equal(body.p_operation.imageUrl,imageUrl);
  return Response.json(rejectSave ? {ok:false,code:'forbidden'} : {ok:true,previousImageUrl:null});
};
assert.equal((await capture({id,descriptor,photo,consent:false})).status,400);
assert.equal((await capture({id,descriptor:[1],consent:true})).status,400);
assert.equal(recaptures,0);
assert.equal((await capture({id,descriptor,photo,consent:true,role:'chairman'})).status,403);
assert.deepEqual(await capture({id,descriptor,photo,consent:true}),{status:200,output:{success:true,ok:true}});
rejectSave=true;
assert.equal((await capture({id,descriptor,photo,consent:true})).status,403);
assert.ok(removed);
console.log('PASS: recapture validates consent and template, forwards only allowed fields and honors database denial.');
