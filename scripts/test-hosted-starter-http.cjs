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
 if(process.argv.includes('--cleanup')){owner=JSON.parse(fs.readFileSync(root+'/ad-starter-http-fixture.json')).owner;return;}
 const args={p_document:{},p_project:crypto.randomUUID(),p_client:crypto.randomUUID()};
 const anon=await client.rpc('mfh_create_project_agreement',args);assert.ok(anon.error);assert.equal(anon.error.code,'42501');report.checks.push('anonymous RPC denied; REST schema cache resolves RPC');
 const email='ad-admission-'+crypto.randomUUID()+'@example.invalid',password=crypto.randomBytes(32).toString('hex');
 const made=await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{qa_fixture:'ad-admission-http'}});assert.ifError(made.error);owner=made.data.user.id;
 fs.writeFileSync(root+'/ad-starter-http-fixture.json',JSON.stringify({owner,project:ref,at:report.at}));
 const login=await client.auth.signInWithPassword({email,password});assert.ifError(login.error);
 const wrong=await client.rpc('mfh_create_project_agreement',args);assert.equal(wrong.error?.code,'42501');report.checks.push('real password JWT accepted; RPC rejects mismatched owner');

 const profile=await admin.from('profiles').update({is_pro:true,subscription_id:'sub_SYNTHETIChttp'}).eq('id',owner);assert.ifError(profile.error);
 const plan=await admin.from('mfh_subscription_state').insert({owner_id:owner,subscription_id:'sub_SYNTHETIChttp',status:'active',plan:'starter',observation:1});assert.ifError(plan.error);
 const cid=crypto.randomUUID(),sid=crypto.randomUUID(),pid=crypto.randomUUID(),did=crypto.randomUUID();
 for(const [table,row] of [
 ['workspace_clients',{id:cid,owner_id:owner,name:'Synthetic'}],
 ['workspace_stages',{id:sid,owner_id:owner,name:'Synthetic'}],
 ['workspace_projects',{id:pid,owner_id:owner,client_id:cid,stage_id:sid,name:'Synthetic',status:'active'}]
 ]){const r=await client.from(table).insert(row);assert.ifError(r.error);}
 const payload={p_document:{id:did,user_id:owner,title:'Original HTTP',price:10,payment_type:'none',status:'Draft'},p_project:pid,p_client:cid};
 const results=await Promise.all(Array.from({length:4},()=>client.rpc('mfh_create_project_agreement',payload)));
 for(const r of results)assert.ifError(r.error);
 const replay=await client.rpc('mfh_create_project_agreement',{...payload,p_document:{...payload.p_document,title:'Changed retry'}});assert.ifError(replay.error);
 const saved=await client.from('sow_documents').select('id,title').eq('user_id',owner);assert.ifError(saved.error);assert.equal(saved.data.length,1);assert.equal(saved.data[0].title,'Original HTTP');
 const links=await client.from('workspace_agreements').select('agreement_id').eq('project_id',pid);assert.ifError(links.error);assert.equal(links.data.length,1);
 report.checks.push('four concurrent atomic HTTP requests and changed replay preserve one original document and one link');
 const other={id:crypto.randomUUID(),owner_id:owner,client_id:cid,stage_id:sid,name:'Replacement',status:'active'};
 const denied=await client.from('workspace_projects').insert(other);assert.ok(denied.error?.message.startsWith('Starter'));
 const completed=await client.from('workspace_projects').update({status:'completed'}).eq('id',pid);assert.ifError(completed.error);
 const replacement=await client.from('workspace_projects').insert(other);assert.ifError(replacement.error);
 const terminal=await client.rpc('mfh_create_project_agreement',payload);assert.ifError(terminal.error);
 report.checks.push('second job denied; completion releases capacity; original terminal replay succeeds');

})().catch(e=>{report.error=e.message;process.exitCode=1;}).finally(async()=>{
 if(process.argv.includes('--cleanup')){owner=JSON.parse(fs.readFileSync(root+'/ad-starter-http-fixture.json')).owner;return;}
 if(owner){try{
 const finish=await admin.from('workspace_projects').update({status:'completed'}).eq('owner_id',owner);assert.ifError(finish.error);
 const documents=await admin.from('sow_documents').delete().eq('user_id',owner);assert.ifError(documents.error);
 for(const table of ['workspace_agreements','workspace_projects','workspace_clients','workspace_stages','mfh_subscription_state']){const r=await admin.from(table).delete().eq('owner_id',owner);assert.ifError(r.error);}
 const del=await admin.from('sow_documents').delete().eq('user_id',owner);assert.ifError(del.error);
 const verify=await admin.from('sow_documents').select('id',{count:'exact',head:true}).eq('user_id',owner);assert.ifError(verify.error);assert.equal(verify.count,0);
 const user=await admin.auth.admin.deleteUser(owner);assert.ifError(user.error);
 const absent=await admin.auth.admin.getUserById(owner);assert.equal(absent.error?.status,404);
 report.cleanup='synthetic documents removed; synthetic auth user deleted and absence verified';
 }catch(e){report.cleanupError=e.message;process.exitCode=1;}}
 report.status=process.exitCode?'FAIL':'PASS';fs.writeFileSync('artifacts/hosted-starter-http.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
});
