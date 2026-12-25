import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import nodemailer from 'nodemailer';
import handler from '../api/otp';
const origin='https://pss-trust.vercel.app';
const dbOrigin='https://cnhdlvvuoebmshnxmyvg.supabase.co';
const uid='65547fa8-687a-4508-999c-ead033d9e4fd';
const principal='11111111-1111-4111-8111-111111111111';
const email='test@example.com';
const secret=Buffer.alloc(32,6).toString('base64url');
for(const v of ['PSS_DEPLOYMENT_TARGET','PSS_FACE_APP_ORIGIN','PSS_AUTH_ENABLED','SUPABASE_URL','VITE_SUPABASE_URL','SMTP_HOST','SMTP_PORT','VITE_SUPABASE_ANON_KEY']) delete process.env[v];
Object.assign(process.env,{VERCEL_ENV:'production',SUPABASE_ANON_KEY:'sb_publishable_mock_key',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_mock_key',SMTP_USER:'sender@example.com',SMTP_PASS:'mock-password',PSS_AUTH_OTP_SECRET:secret});
let otp='', begin:any, sessionHash='', calls:string[]=[];
(nodemailer as any).createTransport=()=>({sendMail:async(m:any)=>{
  assert.equal(m.to.address,email);otp=String(m.text).match(/code is: (\d{6})/)?.[1]||'';
  assert.match(otp,/^\d{6}$/);return {accepted:[email]};
}});
function response(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});}
const user={id:uid,email,email_confirmed_at:new Date().toISOString(),aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},created_at:new Date().toISOString()};
const safeUser={id:principal,principalId:principal,email,role:'chairman',studentId:null};
function receipt(){return {ok:true,authenticated:true,user:safeUser,expiresAt:Date.now()+29*60000};}
globalThis.fetch=async(input:any,init:any)=>{
 const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);assert.equal(url.origin,dbOrigin);
 calls.push(url.pathname);
 if(url.pathname==='/auth/v1/token') return response({access_token:'mock-access',refresh_token:'mock-refresh',expires_in:3600,token_type:'bearer',user});
 if(url.pathname==='/auth/v1/logout') return new Response(null,{status:204});
 assert.equal(url.pathname,'/rest/v1/rpc/pss_auth_action');
 const op=JSON.parse(init.body).p_operation;
 switch(op.action){
  case 'preflight-login':return response({ok:true});
  case 'begin-login':begin=op;assert.equal(op.authSubject,'supabase:'+uid);return response({ok:true,delivery:'email',recipient:email,pendingExpiresAt:Date.now()+9*60000,expiresAt:Date.now()+4*60000,resendAfterSeconds:60});
  case 'verify-login':{
   assert.equal(op.pendingHash,begin.pendingHash);
   assert.equal(op.otpHash,begin.otpHash);sessionHash=op.sessionHash;return response(receipt());
  }
  case 'session':assert.equal(op.sessionHash,sessionHash);return response(receipt());
  default:throw new Error('Unexpected RPC action '+op.action);
 }
};
async function invoke(body:unknown,cookie?:string,requestOrigin=origin,query={}){
 const headers:Record<string,unknown>={};let status=0,output:any;
 const res:any={setHeader:(k:string,v:any)=>{headers[k.toLowerCase()]=v;return res;},status:(v:number)=>{status=v;return res;},json:(v:any)=>{output=v;return res;}};
 await handler({method:'POST',url:'/api/otp',headers:{origin:requestOrigin,host:'pss-trust.vercel.app','content-type':'application/json','sec-fetch-site':'same-origin',...(cookie?{cookie}:{})},body,query} as any,res);
 return {status,output,headers};
}
let r=await invoke({action:'session'});assert.equal(r.status,200);assert.equal(r.output.authenticated,false);
r=await invoke({action:'start-login',email,password:'mock-password'});
assert.equal(r.status,200,JSON.stringify(r.output));assert.equal(r.output.otpRequired,true);assert.ok(!JSON.stringify(r.output).includes(otp));
const pending=String(r.headers['set-cookie']);assert.match(pending,/HttpOnly/);assert.match(pending,/SameSite=Strict/);
const pendingCookie=pending.split(';')[0];assert.equal(begin.pendingHash,createHash('sha256').update(pendingCookie.split('=')[1]).digest('hex'));
r=await invoke({action:'verify-login-otp',otp},pendingCookie);assert.equal(r.status,200,JSON.stringify(r.output));assert.equal(r.output.user.role,'chairman');
const sessionCookie=(r.headers['set-cookie'] as string[])[0].split(';')[0];
r=await invoke({action:'session'},sessionCookie);assert.equal(r.status,200);assert.equal(r.output.authenticated,true);
const before=calls.length;r=await invoke({action:'session'},sessionCookie,'https://not-the-site.example');assert.equal(r.status,403);assert.equal(calls.length,before);
process.env.VERCEL_ENV='preview';r=await invoke({action:'session'},sessionCookie);assert.equal(r.status,503);assert.equal(calls.length,before);
console.log('PASS: mocked staff password -> email OTP -> verified session, no legacy flags; cross-origin and preview rejected.');

// Regression for the production 503. Anonymous pages must load without
// keys, but no valid cookie may be accepted when the RPC is unreachable.
process.env.VERCEL_ENV='production';
for (const key of ['SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY','SUPABASE_SECRET_KEY','SUPABASE_SERVICE_KEY','SUPABASE_PUBLISHABLE_KEY','VITE_SUPABASE_PUBLISHABLE_KEY']) delete process.env[key];
r=await invoke({action:'session'});
assert.equal(r.status,200);assert.equal(r.output.authenticated,false);assert.equal(r.output.staffConfigured,false);
r=await invoke({action:'logout'});assert.equal(r.status,200);assert.equal((r.headers['set-cookie'] as string[]).length,2);
r=await invoke({action:'session'},sessionCookie);assert.equal(r.status,503);assert.equal(r.output.authenticated,undefined);
r=await invoke({action:'logout'},sessionCookie);assert.equal(r.status,503);assert.equal((r.headers['set-cookie'] as string[]).length,2);
assert.equal(calls.length,before);
process.env.SUPABASE_SERVICE_ROLE_KEY='sb_publishable_not_a_server_key';
r=await invoke({action:'session'},sessionCookie);assert.equal(r.status,503);assert.equal(calls.length,before);
process.env.SUPABASE_SECRET_KEY='  "sb_secret_mock_key"  ';
r=await invoke({action:'session'},sessionCookie);assert.equal(r.status,200);assert.equal(r.output.authenticated,true);
r=await invoke({action:'session'});assert.equal(r.output.staffConfigured,false);assert.equal(r.output.studentConfigured,true);
process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_mock_key\n';
r=await invoke({action:'session'});assert.equal(r.output.staffConfigured,true);
assert.ok(!JSON.stringify(r.output).includes('mock_key'));
console.log('PASS: anonymous session, logout, failed revocation, server key isolation and key aliases.');

assert.equal(r.output.setup,undefined);
process.env.PSS_AUTH_OTP_SECRET=Buffer.alloc(32,6).toString('hex');
r=await invoke({action:'session'});assert.equal(r.output.staffConfigured,true);
process.env.PSS_AUTH_OTP_SECRET=Buffer.alloc(32,6).toString('base64');
r=await invoke({action:'session'});assert.equal(r.output.staffConfigured,true);
process.env.PSS_AUTH_OTP_SECRET='too-short';
delete process.env.SMTP_PASS;
delete process.env.SUPABASE_SECRET_KEY;
r=await invoke({action:'session'});assert.deepEqual(r.output.setup,['DB','OTP','MAIL']);
assert.ok(!JSON.stringify(r.output).includes('too-short'));
assert.ok(!JSON.stringify(r.output).includes(process.env.SMTP_USER!));
console.log('PASS: OTP encodings, setup flags and no secrets in the diagnostic.');

const { keyIssues, serviceKey, publicKey } = await import('../server/portalKeys');
process.env.SMTP_PASS = 'mock-password';
process.env.SUPABASE_ANON_KEY = 'SUPABASE_ANON_KEY="sb_publishable_example"\\n';
process.env.SUPABASE_SERVICE_ROLE_KEY = "SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_example'\\r\\n";
const bytes = Buffer.alloc(32, 255);
process.env.PSS_AUTH_OTP_SECRET = 'PSS_AUTH_OTP_SECRET=' + bytes.toString('base64url') + '=';
assert.equal(publicKey(), 'sb_publishable_example');
assert.equal(serviceKey(), 'sb_secret_example');
r = await invoke({action:'session'});
assert.equal(r.output.staffConfigured, true);
assert.equal(r.output.setup, undefined);
process.env.PSS_AUTH_OTP_SECRET = bytes.toString('base64').slice(0, -1);
r = await invoke({action:'session'});
assert.equal(r.output.studentConfigured, true);
delete process.env.SUPABASE_PUBLISHABLE_KEY;
const fakeLegacy = (role: string, ref: string) =>
  'test.' + Buffer.from(JSON.stringify({role, ref})).toString('base64url') + '.mock';
process.env.SUPABASE_SERVICE_ROLE_KEY = fakeLegacy('service_role','different-project');
process.env.SUPABASE_ANON_KEY = 'sb_secret_never_public';
assert.deepEqual(keyIssues(), {database:'project',passwordAuth:'role'});
assert.equal(serviceKey(), undefined);
assert.equal(publicKey(), undefined);
r = await invoke({action:'session'});
assert.equal(r.output.keyPair, undefined);
process.env.SUPABASE_ANON_KEY = fakeLegacy('anon','different-project');
r = await invoke({action:'session'});
assert.equal(r.output.keyPair, 'project');
assert.ok(!JSON.stringify(r.output).includes('different-project'));
process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_secret_example\nSMTP_PASS=other';
assert.equal(serviceKey(), undefined);
process.env.SUPABASE_SERVICE_ROLE_KEY = fakeLegacy('service_role',new URL(dbOrigin).hostname.split('.')[0]);
assert.ok(serviceKey());
assert.equal(calls.length, before + 1);
console.log('PASS: copied settings, padded OTP key, project and role checks, no extra network calls.');

// Only the two unprefixed server variables may recover from being swapped.
delete process.env.SUPABASE_ANON_KEY;
process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_publishable_site';
process.env.VITE_SUPABASE_ANON_KEY = 'sb_secret_ignore_this';
assert.equal(serviceKey(), undefined);
assert.equal(publicKey(), undefined);
process.env.SUPABASE_ANON_KEY = 'sb_secret_server';
assert.equal(serviceKey(), 'sb_secret_server');
assert.equal(publicKey(), 'sb_publishable_site');
r = await invoke({action:'session'});
assert.equal(r.output.staffConfigured, true);
assert.ok(!JSON.stringify(r.output).includes('sb_'));
const ref = new URL(dbOrigin).hostname.split('.')[0];
process.env.SUPABASE_SERVICE_ROLE_KEY = fakeLegacy('anon',ref);
process.env.SUPABASE_ANON_KEY = fakeLegacy('service_role',ref);
assert.equal(serviceKey(),fakeLegacy('service_role',ref));
assert.equal(publicKey(),fakeLegacy('anon',ref));
process.env.SUPABASE_ANON_KEY = fakeLegacy('service_role','different-project');
assert.equal(serviceKey(),undefined);
process.env.SUPABASE_ANON_KEY = 'sb_secret_misplaced';
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
assert.equal(serviceKey(),undefined);
console.log('PASS: reversed server pair, legacy project pinning, and rejection of private browser variables.');

process.env.SUPABASE_SERVICE_ROLE_KEY = 'sb_publishable_publiconly';
process.env.SUPABASE_ANON_KEY = 'sb_secret_privateonly';
let checks = 0;
globalThis.fetch = async (input:any, init:any) => {
  const url = new URL(input.url || input);
  assert.equal(url.origin,dbOrigin);
  const headers = new Headers(init.headers);
  ++checks;
  if (url.pathname === '/auth/v1/health') {
    assert.equal(headers.get('apikey'),'sb_publishable_publiconly');
    return response({});
  }
  assert.equal(headers.get('apikey'),'sb_secret_privateonly');
  const data = JSON.parse(init.body);
  if (url.pathname.endsWith('/pss_auth_action')) {
    assert.deepEqual(data.p_operation,{action:'session',sessionHash:null});
    return response({ok:true,authenticated:false});
  }
  assert.equal(data.p_session_hash,null);
  if (url.pathname.endsWith('/pss_dashboard_recovery')) return response({ok:false,code:'not-authenticated'});
  assert.equal(data.p_operation.action,'list-branches');
  return response({ok:false,errorCode:'unauthenticated'});
};
for (let i=0; i<2; ++i) {
  r = await invoke({action:'session'},undefined,origin,{readiness:'1'});
  assert.equal(r.output.servicesReady,true);
  assert.equal(r.output.authenticated,false);
  assert.ok(!JSON.stringify(r.output).includes('only'));
}
assert.equal(checks,4);
console.log('PASS: one cached service check, public Auth and server RPC credentials stay separate.');
