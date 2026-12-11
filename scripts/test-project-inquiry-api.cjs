// Run with node scripts/test-project-inquiry-api.cjs. Only synthetic local request/DB fixtures.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),actor=crypto.randomUUID(),other=crypto.randomUUID(),handle='1'.repeat(64),base='https://fixture.invalid';
function load(file,deps,env={}){
 const src=fs.readFileSync(path.join(root,file),'utf8');
 const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const exports={};vm.runInNewContext(js,{exports,require:n=>{assert.ok(n in deps,n);return deps[n]},URL,URLSearchParams,TextDecoder,Uint8Array,Buffer,Intl,Date,process:{env}});
 return exports;
}
const env={PUBLIC_INQUIRY_ENABLED:'true',NEXT_PUBLIC_SUPABASE_URL:base,SUPABASE_SERVICE_ROLE_KEY:'fixture-only'};
const sched=load('app/lib/workspaceScheduling.ts',{}),booking=load('app/lib/publicBooking.ts',{'./workspaceScheduling':sched}),
 copy=load('app/lib/templatePublicCopy.ts',{'./templateLibrarySummary':load('app/lib/templateLibrarySummary.ts',{})}),
 lib=load('app/lib/workspaceInquiry.ts',{'./workspaceScheduling':sched,'./templatePublicCopy':copy}),
 server=load('app/lib/server/publicBooking.ts',{'node:crypto':crypto,'server-only':{},'@supabase/supabase-js':{}});
const response={'next/server':{NextResponse:{json:(body,options)=>({...options,body:JSON.parse(JSON.stringify(body))})}}};
const formFixture=(extra={})=>({title:'Logo inquiry',version:1,consentVersion:1,consent:lib.inquiryConsentV1,fields:[{id:'q1',label:'Goal?',required:true}],...extra});
function request(method,body,headers={},query=''){
 return new Request(base+'/fixture'+query,{method,headers:{origin:base,'content-type':'application/json',...headers},body:method==='GET'?undefined:JSON.stringify(body)});
}
function ownerFixture(opts={}){
 const queryLog=[],rpcLog=[];
 const db={auth:{getUser:async()=>({data:{user:opts.out?null:{id:actor}}})},from:table=>{
  const steps=[],chain={};queryLog.push([table,steps]);
  for(const name of ['select','eq','gt','order','or','limit'])chain[name]=(...args)=>{steps.push([name,...args]);return chain};
  chain.then=(yes,no)=>{const data=table==='workspace_inquiries'?(opts.rows||[]):[];return Promise.resolve({data,count:data.length}).then(yes,no)};
  return chain;
 },rpc:async(name,args)=>{rpcLog.push([name,args]);return {data:name==='workspace_inquiry_preview'?formFixture({...opts.form,title:opts.unsafe?'Guaranteed payment':'Logo inquiry'}):{status:'accepted'}}}};
 const routes=load('app/api/workspace-inquiries/route.ts',{...response,'../../lib/workspaceInquiry':lib,'../../lib/workspaceScheduling':sched,'../../lib/publicBooking':booking,'next/headers':{cookies:()=>({})},'@supabase/auth-helpers-nextjs':{createRouteHandlerClient:()=>db}},opts.env||env);
 return {call:(method,body,headers={},query='')=>routes[method](request(method,body,headers,query)),queryLog,rpcLog};
}
function guestFixture(opts={}){
 const calls=[];const routes=load('app/api/public-inquiry/[token]/route.ts',{...response,'../../../lib/publicBooking':booking,'../../../lib/workspaceInquiry':lib,
 '../../../lib/server/publicBooking':server,'@supabase/supabase-js':{createClient:()=>({rpc:async(name,args)=>{
 calls.push([name,args]);if(name==='public_inquiry_throttle')return {data:!opts.limited};
 return opts.dbError?{error:{code:opts.dbError,message:'omitted detail'}}:{data:args.payload?{received:true,privateField:'omitted detail'}:formFixture({...opts.form,owner_id:actor})};
 }})}},opts.env||env);
 return {call:(method,body,headers={},query='')=>routes[method](request(method,body,headers,query),{params:{token:handle}}),calls};
}
const submission=()=>({operationId:crypto.randomUUID(),version:1,consentVersion:1,name:'Example Prospect',email:'person@example.invalid',brief:'Website estimate',answers:{q1:'New sign'},consented:true,website:'',challenge:server.bookingChallenge(env.SUPABASE_SERVICE_ROLE_KEY,'inquiry:'+handle,Date.now()-3000)});
(async()=>{
 const command={action:'publish',expectedVersion:1,consentVersion:1,expectedActorId:actor,operationId:crypto.randomUUID(),intakeId:crypto.randomUUID()};
 assert.equal((await ownerFixture({env:{}}).call('GET')).status,404);
 assert.equal((await ownerFixture({out:true}).call('GET')).status,401);
 const o=ownerFixture();assert.equal((await o.call('POST',{...command,expectedActorId:other})).status,409);
 assert.equal((await o.call('POST',command,{origin:'https://other.invalid'})).status,403);
 assert.equal((await o.call('POST',{...command,status:'accepted'})).status,400);
 assert.equal(o.rpcLog.length,0);assert.equal((await o.call('POST',command)).status,200);
 const unsafe=ownerFixture({unsafe:true});assert.equal((await unsafe.call('POST',command)).status,409);assert.equal(unsafe.rpcLog.length,1);assert.equal(unsafe.rpcLog[0][0],'workspace_inquiry_preview');
 const rows=Array.from({length:51},()=>({id:crypto.randomUUID(),created_at:'2026-12-05T21:44:11.221441+00:00'}));
 const page=ownerFixture({rows});const read=await page.call('GET');
 assert.equal(read.body.inquiries.length,50);assert.equal(read.body.next.beforeId,rows[49].id);
 assert.equal(read.headers['Cache-Control'],'private, no-store');assert.equal(page.queryLog.length,4);
 for(const [table,steps] of page.queryLog)assert.ok(steps.some(s=>s[0]==='eq'&&s[1]==='owner_id'&&s[2]===actor),table);
 const q=new URLSearchParams({...read.body.next,actor}).toString();assert.equal((await page.call('GET',null,{},'?'+q)).status,200);
 assert.equal((await page.call('GET',null,{},'?actor='+other)).status,400);
 const linkCursor=crypto.randomUUID(),more=ownerFixture();
 assert.equal((await more.call('GET',null,{},'?linksAfter='+linkCursor+'&actor='+other)).status,400);
 assert.equal((await more.call('GET',null,{},'?linksAfter='+linkCursor+'&actor='+actor)).status,200);
 assert.ok(more.queryLog[0][1].some(x=>x[0]==='gt'&&x[1]==='id'&&x[2]===linkCursor));
 const g=guestFixture();assert.equal((await guestFixture({env:{}}).call('GET')).status,404);
 const form=await g.call('GET');assert.deepEqual(Object.keys(form.body).sort(),['title','consent','consentVersion','fields','version','challenge'].sort());
 const previewInput={action:'preview',intakeId:command.intakeId,expectedActorId:actor};
 const preview=await o.call('POST',previewInput);assert.equal(preview.status,200);
 const {challenge:ignored,...publicForm}=form.body;assert.deepEqual(preview.body.preview,publicForm);
 for(const wrongConsent of ['I agree to receive promotional emails.','I agree to attend the booked appointment.']){
   assert.equal((await ownerFixture({form:{consent:wrongConsent}}).call('POST',previewInput)).status,409);
   assert.equal((await guestFixture({form:{consent:wrongConsent}}).call('GET')).status,404);
 }
 assert.equal((await o.call('POST',{...command,expectedVersion:2})).status,409);
 assert.equal((await o.call('POST',{...command,consentVersion:2})).status,400);
 assert.equal((await o.call('POST',{...previewInput,expectedActorId:other})).status,409);
 for(const change of [{name:' '},{email:'not-an-address'},{operationId:'not-uuid'},{consented:false},{owner_id:other},{version:0},{consentVersion:2},{answers:{nonQuestion:'oops'}},{brief:'x'.repeat(2001)},{website:'nonempty'}]){
  const denied=guestFixture();assert.equal((await denied.call('POST',{...submission(),...change})).status,400);
  assert.equal(denied.calls.length,0);
 }
 const wrong=guestFixture();assert.equal((await wrong.call('POST',{...submission(),challenge:server.bookingChallenge(env.SUPABASE_SERVICE_ROLE_KEY,handle,Date.now()-3000)})).status,400);assert.equal(wrong.calls.length,0);
 assert.equal((await guestFixture({limited:true}).call('POST',submission())).status,429);
 const saved=await g.call('POST',submission());assert.deepEqual(saved.body,{received:true});
 assert.deepEqual(Object.keys(g.calls.at(-1)[1].payload).sort(),['operationId','version','consentVersion','name','email','brief','answers','consented'].sort());
 const unavailable=await guestFixture({dbError:'XX000'}).call('POST',submission());assert.equal(unavailable.status,503);assert.ok(!JSON.stringify(unavailable.body).includes('omitted detail'));
 console.log('PASS inquiry request shapes, feature gate, account/origin checks, scoped reads, pagination, challenge namespace, rate-limit mapping, public response minimization and no-store. Synthetic DB boundary.');
})().catch(e=>{console.error(e);process.exitCode=1});
