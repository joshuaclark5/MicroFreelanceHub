const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const database=JSON.parse(fs.readFileSync('artifacts/saved-limit-schema-rehearsal.json')).localDatabase;
assert.match(database,/^saved_limit_schema_\d+$/);
const args=['exec','-i','mfh-recurrence-restore-20261124','psql','-U','supabase_admin','-d',database,'-X','-At','-v','ON_ERROR_STOP=1'];
function sql(input){const r=cp.spawnSync('docker',args,{input,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim();}
const owner='22222222-2222-4222-8222-222222222222';
const id=n=>`77777777-7777-4777-8777-${String(n).padStart(12,'0')}`;
const migrations=['20261129033000_starter_plan_identity.sql','20261129035000_job_capacity_snapshot.sql'];
const check=(used,limit='1')=>`do $$ declare r record; begin select * into r from public.mfh_lock_job_capacity('${owner}'); if r.used_jobs<>${used} or r.job_limit is distinct from ${limit}::bigint then raise exception 'Unexpected capacity: %',row_to_json(r); end if; end $$;`;
(async()=>{
 assert.equal(sql("select to_regprocedure('public.mfh_lock_job_capacity(uuid)') is null and to_regprocedure('public.mfh_has_current_starter_plan(uuid)') is null"),'t');
 try {
  for(const file of migrations) sql(fs.readFileSync('supabase/migrations/'+file,'utf8'));
  sql(`begin;
update public.profiles set is_pro=true,subscription_id='sub_SYNTHETICcapacity' where id='${owner}';
delete from public.mfh_subscription_state where owner_id='${owner}';
insert into public.mfh_subscription_state(owner_id,subscription_id,status,plan,observation) values('${owner}','sub_SYNTHETICcapacity','active','starter',1);
${check(4)}
insert into public.workspace_clients(id,owner_id,name) values('${id(1)}','${owner}','Synthetic capacity client');
insert into public.workspace_stages(id,owner_id,name) values('${id(2)}','${owner}','Synthetic capacity stage');
insert into public.workspace_projects(id,owner_id,client_id,stage_id,name) values('${id(3)}','${owner}','${id(1)}','${id(2)}','Synthetic job');
${check(5)}
insert into public.workspace_agreements(owner_id,project_id,agreement_id) select '${owner}','${id(3)}',id from public.sow_documents where user_id='${owner}';
${check(1)}
update public.workspace_projects set status='archived' where id='${id(3)}';
${check(1)}
delete from public.workspace_agreements where agreement_id=(select id from public.sow_documents where user_id='${owner}' order by id limit 1);
${check(2)}
update public.mfh_subscription_state set subscription_id='sub_SYNTHETICstale' where owner_id='${owner}';
${check(2,'null')}
do $$ begin
 if has_function_privilege('authenticated','public.mfh_lock_job_capacity(uuid)','execute') or has_function_privilege('anon','public.mfh_lock_job_capacity(uuid)','execute') or has_function_privilege('service_role','public.mfh_lock_job_capacity(uuid)','execute') then raise exception 'Helper exposed'; end if;
end $$;
rollback;`);
  assert.throws(()=>sql(`begin isolation level repeatable read;select * from public.mfh_lock_job_capacity('${owner}');rollback;`),/read committed/);
  assert.throws(()=>sql('select * from public.mfh_lock_job_capacity(null)'),/Job owner required/);
  assert.throws(()=>sql(`select * from public.mfh_lock_job_capacity('${id(99)}')`),/Job owner unavailable/);
  let ready,rejectReady;
  const started=new Promise((r,j)=>{ready=r;rejectReady=j});
  const p=cp.spawn('docker',args);let out='',err='';
  p.stdout.on('data',b=>{out+=b;if(out.includes('CAPACITY_LOCKED'))ready()});p.stderr.on('data',b=>err+=b);
  const done=new Promise((r,j)=>{p.on('error',j);p.on('close',code=>{if(code)rejectReady(Error(err));r(code)})});
  p.stdin.write(`begin;select * from public.mfh_lock_job_capacity('${owner}');select 'CAPACITY_LOCKED';\n`);
  await started;
  try {assert.equal(sql(`select pg_try_advisory_xact_lock(hashtextextended('saved-agreements:'||'${owner}',0))`),'f');}
  finally {p.stdin.end('rollback;\n');assert.equal(await done,0,err);}
  assert.equal(sql(`select pg_try_advisory_xact_lock(hashtextextended('saved-agreements:'||'${owner}',0))`),'t');
 } finally {
  sql('drop function if exists public.mfh_lock_job_capacity(uuid);drop function if exists public.mfh_has_current_starter_plan(uuid);');
 }
 const result={at:new Date().toISOString(),status:'PASS',scope:'isolated restored staging schema; synthetic fixtures rolled back; helpers removed',checks:['standalone agreements each count','empty unfinished project counts','four linked agreements share one slot','archive does not release slot','unlink consumes standalone slot','stale subscription has no Starter limit','private execution privileges','snapshot isolation refused','null/missing owner refused','shared agreement lock held until transaction end'],hostedWrites:false,enforcementEnabled:false};
 fs.writeFileSync('artifacts/job-capacity-snapshot-tests.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1});
