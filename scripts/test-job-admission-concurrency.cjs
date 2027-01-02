// Isolated restored-schema clone only. No hosted connection or customer data.
const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const container='mfh-recurrence-restore-20261124';
const source=JSON.parse(fs.readFileSync('artifacts/saved-limit-schema-rehearsal.json')).localDatabase;
assert.match(source,/^saved_limit_schema_\d+$/);
const database=`job_races_${Date.now()}`;
function sql(input,db=database){const r=cp.spawnSync('docker',['exec','-i',container,'psql','-U','supabase_admin','-d',db,'-X','-At','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8',timeout:30000});assert.equal(r.status,0,r.stderr);return r.stdout.trim();}
function run(input){return new Promise(resolve=>{const p=cp.spawn('docker',['exec','-i',container,'psql','-U','supabase_admin','-d',database,'-X','-At','-v','ON_ERROR_STOP=1']);let out='',err='';p.stdout.on('data',b=>out+=b);p.stderr.on('data',b=>err+=b);p.on('close',code=>resolve({code,out,err}));p.stdin.end(input);});}
const owner='22222222-2222-4222-8222-222222222222';
const id=n=>`77777777-7777-4777-8777-${String(n).padStart(12,'0')}`;
const transition=(n,status)=>`select public.mfh_transition_project('${owner}','${id(n)}',(select updated_at from public.workspace_projects where id='${id(n)}'),'${status}');`;
const link=(doc,project,version='null')=>`select public.mfh_set_agreement_project('${owner}','${doc}',${project===null?'null':`'${id(project)}'`},${version});`;
const checks=[];
async function race(first,second){
 const name=`race_${checks.length}`;
 // Leader signals via pg_stat_activity while holding the owner lock. Starting
 // the contender only then avoids relying on process launch timing.
 const a=run(`set application_name='${name}'; begin; set local statement_timeout='10s'; ${first} select pg_sleep(2); commit;`);
 let ready=false;
 for(let i=0;i<100;i++){
  if(sql(`select exists(select 1 from pg_stat_activity where datname='${database}' and application_name='${name}' and wait_event='PgSleep')`)==='t'){ready=true;break;}
  await new Promise(r=>setTimeout(r,20));
 }
 assert.ok(ready,'Leader did not reach held-lock overlap');
 const b=run(`begin; set local statement_timeout='10s'; ${second} commit;`);
 const results=await Promise.all([a,b]);
 assert.equal(results[0].code,0,results[0].err);
 assert.notEqual(results[1].code,0,'Both capacity-increasing operations succeeded');
 assert.match(results[1].err,/Starter supports one unfinished job|Reopen this project before linking new work/);
 assert.doesNotMatch(results[1].err,/deadlock|statement timeout/);
 return results;
}
(async()=>{
 sql(`create database ${database} template ${source};`,'postgres');
 try {
  for(const file of ['20261129033000_starter_plan_identity.sql','20261129035000_job_capacity_snapshot.sql','20261129041000_project_lifecycle.sql','20261129043000_agreement_project_admission.sql'])sql(fs.readFileSync('supabase/migrations/'+file,'utf8'));
  sql(`update public.profiles set is_pro=true,subscription_id='sub_SYNTHETICrace' where id='${owner}';
   delete from public.mfh_subscription_state where owner_id='${owner}';
   insert into public.mfh_subscription_state(owner_id,subscription_id,status,plan,observation) values('${owner}','sub_SYNTHETICrace','active','starter',1);
   insert into public.workspace_clients(id,owner_id,name) values('${id(1)}','${owner}','Synthetic race client');
   insert into public.workspace_stages(id,owner_id,name) values('${id(2)}','${owner}','Synthetic race stage');
   insert into public.workspace_projects(id,owner_id,client_id,stage_id,name,status) values
   ('${id(3)}','${owner}','${id(1)}','${id(2)}','Race A','active'),
   ('${id(4)}','${owner}','${id(1)}','${id(2)}','Race B','completed');
   insert into public.workspace_agreements(owner_id,agreement_id,project_id) select '${owner}',id,'${id(3)}' from public.sow_documents where user_id='${owner}';
   ${transition(3,'completed')}`);
  const doc=sql(`select agreement_id from public.workspace_agreements where owner_id='${owner}' limit 1`);
  assert.match(doc,/^[0-9a-f-]{36}$/);
  const original=sql(`select jsonb_agg(to_jsonb(d) order by id)::text from public.sow_documents d`);
  await race(transition(3,'active'),transition(4,'active'));
  assert.equal(sql(`select used_jobs from public.mfh_lock_job_capacity('${owner}')`),'1');
  checks.push('concurrent reopen: one succeeds, waiter recounts committed usage');
  sql(transition(3,'completed'));
  const version=()=>`(select updated_at from public.workspace_agreements where agreement_id='${doc}')`;
  await race(transition(4,'active'),link(doc,null,version()));
  assert.equal(sql(`select count(*) from public.workspace_agreements where agreement_id='${doc}'`),'1');
  checks.push('reopen versus unlink: losing unlink rolls back mapping');
  sql(transition(4,'completed'));
  await race(link(doc,null,version()),transition(4,'active'));
  assert.equal(sql(`select used_jobs from public.mfh_lock_job_capacity('${owner}')`),'1');
  checks.push('unlink versus reopen: losing reopen preserves completed status');
  // Restore grouping without imposing acceptance claims on direct fixture setup.
  sql(`update public.workspace_projects set status='active' where id='${id(3)}'; ${link(doc,3)} ${transition(3,'completed')}
   update public.workspace_projects set status='active' where id='${id(4)}';`);
  await race(transition(4,'completed'),link(doc,4,version()));
  assert.equal(sql(`select project_id from public.workspace_agreements where agreement_id='${doc}'`),id(3));
  checks.push('completion versus relink: waiting new link rejects terminal destination');
  assert.equal(sql(`select jsonb_agg(to_jsonb(d) order by id)::text from public.sow_documents d`),original);
  checks.push('all agreement documents remain byte-equivalent as JSON');
  const result={at:new Date().toISOString(),status:'PASS',scope:'isolated schema clone, independent PostgreSQL backends, real overlapping transactions',checks,hostedWrites:false,publicEnforcementEnabled:false,remaining:'Direct project/agreement/mapping writes and atomic project-bound saves are not integrated; this proves private operation serialization only.'};
  fs.writeFileSync('artifacts/job-admission-concurrency-tests.json',JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result));
 } finally {
  // Only the newly created, regex-constrained synthetic clone is removed.
  assert.match(database,/^job_races_\d+$/);sql(`drop database ${database};`,'postgres');
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
