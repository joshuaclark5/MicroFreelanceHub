const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),dotenv=require('dotenv');
const {createClient}=require('@supabase/supabase-js');
const root=JSON.parse(fs.readFileSync('artifacts/admission-release-batch.json')).privateRoot;
const ref='lfzaivnvoyvdmvvijnoq';
const env=dotenv.parse(fs.readFileSync('C:/Users/joshu/mfh-private-backups/time-off-staging-1795561114729/http-app.env'));
assert.equal(env.NEXT_PUBLIC_SUPABASE_URL,'https://'+ref+'.supabase.co');
for(const key of ['NEXT_PUBLIC_SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY'])assert.equal(JSON.parse(Buffer.from(env[key].split('.')[1],'base64url')).ref,ref);
const options={auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(url,init)=>fetch(url,{...init,signal:AbortSignal.timeout(25000)})}};
const admin=createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,options);
const client=createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.NEXT_PUBLIC_SUPABASE_ANON_KEY,options);
const report={at:new Date().toISOString(),project:ref,checks:[],productionChanges:false};let owner;
(async()=>{
 const args={p_document:{},p_project:crypto.randomUUID(),p_client:crypto.randomUUID()};
 const anon=await client.rpc('mfh_create_project_agreement',args);assert.ok(anon.error);assert.equal(anon.error.code,'42501');report.checks.push('anonymous RPC denied; REST schema cache resolves RPC');
 const email='ad-admission-'+crypto.randomUUID()+'@example.invalid',password=crypto.randomBytes(32).toString('hex');
 const made=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{qa_fixture:'ad-admission-http'}});assert.ifError(made.error);owner=made.data.user.id;
 fs.writeFileSync(root+'/ad-http-fixture.json',JSON.stringify({owner,project:ref,at:report.at}));
 const login=await client.auth.signInWithPassword({email,password});assert.ifError(login.error);
 const wrong=await client.rpc('mfh_create_project_agreement',args);assert.equal(wrong.error?.code,'42501');report.checks.push('real password JWT accepted; RPC rejects mismatched owner');
 const doc=()=>({id:crypto.randomUUID(),user_id:owner,title:'Synthetic HTTP admission',price:10,payment_type:'none',status:'Draft'});
 for(let i=0;i<2;i++){const r=await client.from('sow_documents').insert(doc());assert.ifError(r.error);}
 const results=await Promise.all(Array.from({length:4},()=>client.from('sow_documents').insert(doc())));
 assert.equal(results.filter(r=>!r.error).length,1);
 assert.equal(results.filter(r=>r.error?.code==='23514' && r.error.message.startsWith('Free includes three')).length,3);
 const count=await client.from('sow_documents').select('id',{count:'exact',head:true}).eq('user_id',owner);assert.ifError(count.error);assert.equal(count.count,3);
 report.checks.push('four overlapping HTTP final-slot saves: one admitted, three quota rejections; exactly three total drafts');
})().catch(e=>{report.error=e.message;process.exitCode=1;}).finally(async()=>{
 if(owner){try{
 const del=await admin.from('sow_documents').delete().eq('user_id',owner);assert.ifError(del.error);
 const verify=await admin.from('sow_documents').select('id',{count:'exact',head:true}).eq('user_id',owner);assert.ifError(verify.error);assert.equal(verify.count,0);
 const user=await admin.auth.admin.deleteUser(owner);assert.ifError(user.error);
 const absent=await admin.auth.admin.getUserById(owner);assert.equal(absent.error?.status,404);
 report.cleanup='synthetic documents removed; synthetic auth user deleted and absence verified';
 }catch(e){report.cleanupError=e.message;process.exitCode=1;}}
 report.status=process.exitCode?'FAIL':'PASS';fs.writeFileSync('artifacts/hosted-admission-http.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
});
