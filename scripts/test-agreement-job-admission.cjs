// Real isolated PostgreSQL transactions; no hosted writes or customer rows.
const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const container='mfh-recurrence-restore-20261124';
const source=JSON.parse(fs.readFileSync('artifacts/saved-limit-schema-rehearsal.json')).localDatabase;
assert.match(source,/^saved_limit_schema_\d+$/);
const database=`agreement_jobs_${Date.now()}`;
function run(input,db=database){return cp.spawnSync('docker',['exec','-i',container,'psql','-U','supabase_admin','-d',db,'-X','-At','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8',timeout:30000});}
function sql(input,db){const r=run(input,db);assert.equal(r.status,0,r.stderr);return r.stdout.trim();}
function denied(input,pattern){const r=run(input);assert.notEqual(r.status,0);assert.match(r.stderr,pattern);}
const owner='22222222-2222-4222-8222-222222222222';
const id=n=>`77777777-7777-4777-8777-${String(n).padStart(12,'0')}`;
const insert=n=>`insert into public.sow_documents(id,user_id,title,status) values('${id(n)}','${owner}','Synthetic capacity document','Draft');`;
const link=n=>`insert into public.workspace_agreements(owner_id,agreement_id,project_id) values('${owner}','${id(n)}','${id(3)}');`;
function asyncSql(input){return new Promise(resolve=>{const p=cp.spawn('docker',['exec','-i',container,'psql','-U','supabase_admin','-d',database,'-X','-At','-v','ON_ERROR_STOP=1']);let out='',err='';p.stdout.on('data',b=>out+=b);p.stderr.on('data',b=>err+=b);p.on('close',code=>resolve({code,out,err}));p.stdin.end(input);});}
const checks=[];
(async()=>{ 
sql(`create database ${database} template ${source};`,'postgres');
try {
 for(const file of ['20261129020000_saved_agreement_limit.sql','20261129033000_starter_plan_identity.sql','20261129035000_job_capacity_snapshot.sql','20261129041000_project_lifecycle.sql','20261129043000_agreement_project_admission.sql'])sql(fs.readFileSync('supabase/migrations/'+file,'utf8'));
 sql(`update public.profiles set is_pro=true,subscription_id='sub_SYNTHETICadmission' where id='${owner}';
 delete from public.mfh_subscription_state where owner_id='${owner}';
 insert into public.mfh_subscription_state(owner_id,subscription_id,status,plan,observation) values('${owner}','sub_SYNTHETICadmission','active','starter',1);
 insert into public.workspace_clients(id,owner_id,name) values('${id(1)}','${owner}','Synthetic client');
 insert into public.workspace_stages(id,owner_id,name) values('${id(2)}','${owner}','Synthetic stage');
 insert into public.workspace_projects(id,owner_id,client_id,stage_id,name,status) values('${id(3)}','${owner}','${id(1)}','${id(2)}','Synthetic project','active');
 insert into public.workspace_agreements(owner_id,agreement_id,project_id) select '${owner}',id,'${id(3)}' from public.sow_documents where user_id='${owner}';`);
 for(const file of ['20261129051000_workspace_job_guards.sql','20261129053000_agreement_job_admission.sql'])sql(fs.readFileSync('supabase/migrations/'+file,'utf8'));
 const docs=sql('select jsonb_agg(to_jsonb(d) order by id)::text from public.sow_documents d');
 denied(`begin; ${insert(10)} commit;`,/Starter supports/);
 assert.equal(sql(`select count(*) from public.sow_documents where id='${id(10)}'`),'0');
 checks.push('direct standalone save at capacity fails on commit and leaves no document');
 sql(`begin; set local role authenticated; select set_config('request.jwt.claim.sub','${owner}',true); ${insert(11)} ${link(11)} commit;`);
 assert.equal(sql(`select used_jobs from public.mfh_lock_job_capacity('${owner}')`),'1');
 checks.push('authenticated atomic document plus project link succeeds at capacity as one job');
 denied(`begin; ${insert(12)} ${link(12)} ${insert(13)} commit;`,/Starter supports/);
 assert.equal(sql(`select count(*) from public.sow_documents where id in ('${id(12)}','${id(13)}')`),'0');
 assert.equal(sql(`select count(*) from public.workspace_agreements where agreement_id='${id(12)}'`),'0');
 checks.push('mixed linked and standalone batch rejects atomically with no stranded link');
 sql(`begin; ${insert(14)} delete from public.sow_documents where id='${id(14)}'; commit;`);
 checks.push('insert then eligible delete does not consume capacity');
 sql(`update public.workspace_projects set status='completed' where id='${id(3)}';`);
 denied(`begin; ${insert(15)} ${link(15)} commit;`,/Reopen this project/);
 assert.equal(sql(`select count(*) from public.sow_documents where id='${id(15)}'`),'0');
 sql(`begin; ${insert(16)} commit;`);
 denied(`begin; ${insert(17)} commit;`,/Starter supports/);
 checks.push('completion frees one standalone slot; terminal project rejection rolls back document');
 sql(`delete from public.sow_documents where id='${id(16)}';`);
 denied(`begin; ${insert(18)} ${insert(19)} commit;`,/Starter supports/);
 assert.equal(sql(`select count(*) from public.sow_documents where id in ('${id(18)}','${id(19)}')`),'0');
 checks.push('two standalone inserts cannot share the last slot within one transaction');
 const leader=asyncSql(`set application_name='agreement_admission_leader'; begin; ${insert(30)} select pg_sleep(3); commit;`);
 let ready=false;
 for(let i=0;i<100;i++){if(sql(`select exists(select 1 from pg_stat_activity where datname='${database}' and application_name='agreement_admission_leader' and wait_event='PgSleep')`)==='t'){ready=true;break;}await new Promise(r=>setTimeout(r,20));}
 assert.ok(ready);
 const contender=await asyncSql(`begin; set local statement_timeout='8s'; ${insert(31)} commit;`);
 const lead=await leader;assert.equal(lead.code,0,lead.err);assert.notEqual(contender.code,0);assert.match(contender.err,/Starter supports/);assert.doesNotMatch(contender.err,/deadlock|statement timeout/);
 assert.equal(sql(`select count(*) from public.sow_documents where id in ('${id(30)}','${id(31)}')`),'1');
 sql(`delete from public.sow_documents where id='${id(30)}';`);
 checks.push('independent concurrent transactions compete for final standalone slot: one commit, one clean rollback');
 sql(`update public.mfh_subscription_state set subscription_id='sub_SYNTHETICstale' where owner_id='${owner}'; begin; ${insert(20)} ${insert(21)} commit;`);
 checks.push('grandfathered stale-subscription access remains unrestricted');
 sql(`delete from public.sow_documents where id in ('${id(11)}','${id(20)}','${id(21)}');`);
 assert.equal(sql('select jsonb_agg(to_jsonb(d) order by id)::text from public.sow_documents d'),docs);
 assert.equal(sql("select has_function_privilege('authenticated','public.mfh_guard_new_agreement_job()','execute')"),'f');
 checks.push('original agreement records unchanged and trigger function private');
 const result={at:new Date().toISOString(),status:'PASS',checks,hostedWrites:false,remaining:'Atomic save RPC and client adoption, lifecycle UI and hosted release gates.'};
 fs.writeFileSync('artifacts/agreement-job-admission-tests.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}finally{assert.match(database,/^agreement_jobs_\d+$/);sql(`drop database ${database};`,'postgres');}

})().catch(e=>{console.error(e);process.exitCode=1;});

