// Real authenticated SQL on disposable restored-schema clone. No hosted writes.
const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const container='mfh-recurrence-restore-20261124';
const source=JSON.parse(fs.readFileSync('artifacts/saved-limit-schema-rehearsal.json')).localDatabase;
assert.match(source,/^saved_limit_schema_\d+$/);
const database=`atomic_project_${Date.now()}`;
function run(input,db=database){return cp.spawnSync('docker',['exec','-i',container,'psql','-U','supabase_admin','-d',db,'-X','-At','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8',timeout:30000});}
function sql(input,db){const r=run(input,db);assert.equal(r.status,0,r.stderr);return r.stdout.trim();}
const owner='22222222-2222-4222-8222-222222222222';
const id=n=>`88888888-8888-4888-8888-${String(n).padStart(12,'0')}`;
const auth=`set local role authenticated; select set_config('request.jwt.claim.sub','${owner}',true);`;
const rpc=(n,extra={},project=id(3),client=id(1))=>`select (public.mfh_create_project_agreement('${JSON.stringify({id:id(n),user_id:owner,title:'Original synthetic scope',price:10,payment_type:'none',...extra})}'::jsonb,'${project}','${client}')).id;`;
function denied(stmt,pattern){const r=run(`begin; ${auth} ${stmt} commit;`);assert.notEqual(r.status,0);assert.match(r.stderr,pattern);}
function authenticated(stmt){return sql(`begin; ${auth} ${stmt} commit;`);}
const checks=[];
function asyncSql(input){return new Promise(resolve=>{const p=cp.spawn('docker',['exec','-i',container,'psql','-U','supabase_admin','-d',database,'-X','-At','-v','ON_ERROR_STOP=1']);let out='',err='';p.stdout.on('data',b=>out+=b);p.stderr.on('data',b=>err+=b);p.on('close',code=>resolve({code,out,err}));p.stdin.end(input);});}
(async()=>{
sql(`create database ${database} template ${source};`,'postgres');
try {
 for(const name of ['20261129020000_saved_agreement_limit.sql','20261129033000_starter_plan_identity.sql','20261129035000_job_capacity_snapshot.sql','20261129041000_project_lifecycle.sql','20261129043000_agreement_project_admission.sql'])sql(fs.readFileSync('supabase/migrations/'+name,'utf8'));
 sql(`update public.profiles set is_pro=true,subscription_id='sub_SYNTHETICatomic' where id='${owner}';
 delete from public.mfh_subscription_state where owner_id='${owner}';
 insert into public.mfh_subscription_state(owner_id,subscription_id,status,plan,observation) values('${owner}','sub_SYNTHETICatomic','active','starter',1);
 insert into public.workspace_clients(id,owner_id,name) values('${id(1)}','${owner}','Synthetic client');
 insert into public.workspace_stages(id,owner_id,name) values('${id(2)}','${owner}','Synthetic stage');
 insert into public.workspace_projects(id,owner_id,client_id,stage_id,name,status) values('${id(3)}','${owner}','${id(1)}','${id(2)}','Synthetic project','active');
 insert into public.workspace_agreements(owner_id,agreement_id,project_id) select '${owner}',id,'${id(3)}' from public.sow_documents where user_id='${owner}';`);
 const before=sql('select jsonb_agg(to_jsonb(d) order by id)::text from public.sow_documents d');
 for(const name of ['20261129051000_workspace_job_guards.sql','20261129053000_agreement_job_admission.sql','20261129060000_atomic_project_agreement.sql'])sql(fs.readFileSync('supabase/migrations/'+name,'utf8'));
 authenticated(rpc(10));
 assert.equal(sql(`select used_jobs from public.mfh_lock_job_capacity('${owner}')`),'1');
 assert.equal(sql(`select count(*) from public.workspace_agreements where agreement_id='${id(10)}' and project_id='${id(3)}'`),'1');
 authenticated(rpc(10,{title:'Changed retry',price:999}));
 assert.equal(sql(`select title||':'||price::text from public.sow_documents where id='${id(10)}'`),'Original synthetic scope:10');
 checks.push('authenticated project-bound save at capacity creates one document/link; retry retains original payload');
 denied(rpc(11,{},id(3),id(99)),/Project context changed/);
 denied(rpc(11,{user_id:id(99)}),/owner must match/);
 denied(rpc(11,{},id(99)),/Project context changed/);
 assert.equal(sql(`select count(*) from public.sow_documents where id='${id(11)}'`),'0');
 checks.push('wrong client/project/owner rejected with no stranded document');
 authenticated(rpc(12,{status:'Signed',signed_name:'Injected',payment_received_cents:99999,is_pro:true}));
 assert.equal(sql(`select status||':'||coalesce(signed_name,'')||':'||payment_received_cents::text from public.sow_documents where id='${id(12)}'`),'Draft::0');
 checks.push('signature and financial fields excluded from creation allowlist');
 const first=asyncSql(`set application_name='atomic_rpc_leader'; begin; ${auth} ${rpc(14)} select pg_sleep(3); commit;`);
 let ready=false;
 for(let n=0;n<100;n++){if(sql(`select exists(select 1 from pg_stat_activity where datname='${database}' and application_name='atomic_rpc_leader' and wait_event='PgSleep')`)==='t'){ready=true;break;}await new Promise(r=>setTimeout(r,20));}
 assert.ok(ready);
 const second=await asyncSql(`begin; set local statement_timeout='8s'; ${auth} ${rpc(14,{title:'Concurrent changed retry'})} commit;`);
 const leader=await first;assert.equal(leader.code,0,leader.err);assert.equal(second.code,0,second.err);
 assert.equal(sql(`select count(*) from public.sow_documents where id='${id(14)}'`),'1');
 assert.equal(sql(`select count(*) from public.workspace_agreements where agreement_id='${id(14)}'`),'1');
 assert.equal(sql(`select title from public.sow_documents where id='${id(14)}'`),'Original synthetic scope');
 checks.push('overlapping authenticated same-request RPCs commit one original document and link without overwrite');
 sql(`update public.workspace_projects set status='completed' where id='${id(3)}';`);
 authenticated(rpc(10));
 denied(rpc(13),/Reopen this project/);
 assert.equal(sql(`select count(*) from public.sow_documents where id='${id(13)}'`),'0');
 checks.push('terminal project permits original replay, rejects new save atomically');
 sql(`delete from public.workspace_agreements where agreement_id='${id(10)}';`);
 denied(rpc(10),/Saved agreement link changed/);
 checks.push('retry never silently restores a removed or changed link');
 assert.equal(sql("select has_function_privilege('anon','public.mfh_create_project_agreement(jsonb,uuid,uuid)','execute')"),'f');
 assert.equal(sql("select prosecdef from pg_proc where oid='public.mfh_create_project_agreement(jsonb,uuid,uuid)'::regprocedure"),'f');
 checks.push('anonymous denied; security invoker preserves RLS and existing triggers');
 sql(`delete from public.sow_documents where id in ('${id(10)}','${id(12)}','${id(14)}');`);
 assert.equal(sql('select jsonb_agg(to_jsonb(d) order by id)::text from public.sow_documents d'),before);
 const receipt={at:new Date().toISOString(),status:'PASS',checks,hostedWrites:false};
 fs.writeFileSync('artifacts/atomic-project-agreement-tests.json',JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt));
} finally {assert.match(database,/^atomic_project_\d+$/);sql(`drop database ${database};`,'postgres');}

})().catch(error=>{console.error(error);process.exitCode=1;});
