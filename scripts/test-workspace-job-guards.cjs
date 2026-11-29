// Isolated restored-schema clone; no network/hosted data or credentials.
const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const container='mfh-recurrence-restore-20261124';
const source=JSON.parse(fs.readFileSync('artifacts/saved-limit-schema-rehearsal.json')).localDatabase;
assert.match(source,/^saved_limit_schema_\d+$/);
const database=`workspace_guards_${Date.now()}`;
function sql(input,db=database){const r=cp.spawnSync('docker',['exec','-i',container,'psql','-U','supabase_admin','-d',db,'-X','-At','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8',timeout:30000});assert.equal(r.status,0,r.stderr);return r.stdout.trim();}
function run(input){return new Promise(resolve=>{const p=cp.spawn('docker',['exec','-i',container,'psql','-U','supabase_admin','-d',database,'-X','-At','-v','ON_ERROR_STOP=1']);let out='',err='';p.stdout.on('data',b=>out+=b);p.stderr.on('data',b=>err+=b);p.on('close',code=>resolve({code,out,err}));p.stdin.end(input);});}
const owner='22222222-2222-4222-8222-222222222222';
const id=n=>`66666666-6666-4666-8666-${String(n).padStart(12,'0')}`;
const project=(n,status)=>`insert into public.workspace_projects(id,owner_id,client_id,stage_id,name,status) values('${id(n)}','${owner}','${id(1)}','${id(2)}','Synthetic direct job','${status}');`;
const status=(n,s)=>`update public.workspace_projects set status='${s}' where id='${id(n)}';`;
const used=()=>sql(`select used_jobs from public.mfh_lock_job_capacity('${owner}')`);
const checks=[];
function denied(stmt,code,pattern){sql(`do $$ begin begin ${stmt} raise exception 'Unexpected acceptance' using errcode='XX000'; exception when sqlstate '${code}' then if sqlerrm not like '${pattern}%' then raise; end if; end; end $$;`);}
(async()=>{
 sql(`create database ${database} template ${source};`,'postgres');
 try {
  for(const file of ['20261129033000_starter_plan_identity.sql','20261129035000_job_capacity_snapshot.sql','20261129041000_project_lifecycle.sql','20261129043000_agreement_project_admission.sql'])sql(fs.readFileSync('supabase/migrations/'+file,'utf8'));
  sql(`update public.profiles set is_pro=true,subscription_id='sub_SYNTHETICdirect' where id='${owner}';
   delete from public.mfh_subscription_state where owner_id='${owner}';
   insert into public.mfh_subscription_state(owner_id,subscription_id,status,plan,observation) values('${owner}','sub_SYNTHETICdirect','active','starter',1);
   insert into public.workspace_clients(id,owner_id,name) values('${id(1)}','${owner}','Synthetic direct client');
   insert into public.workspace_stages(id,owner_id,name) values('${id(2)}','${owner}','Synthetic direct stage');
   ${project(3,'active')} ${project(4,'active')} ${project(5,'completed')}
   insert into public.workspace_agreements(owner_id,agreement_id,project_id) select '${owner}',id,'${id(3)}' from public.sow_documents where user_id='${owner}';`);
  const docs=sql('select jsonb_agg(to_jsonb(d) order by id)::text from public.sow_documents d');
  const doc=sql(`select agreement_id from public.workspace_agreements where owner_id='${owner}' limit 1`);
  assert.match(doc,/^[0-9a-f-]{36}$/);
  sql(fs.readFileSync('supabase/migrations/20261129051000_workspace_job_guards.sql','utf8'));
  assert.equal(used(),'2');
  sql(status(3,'archived'));assert.equal(used(),'2');
  denied(project(6,'active'),'P0001','Starter supports');
  denied(status(5,'active'),'P0001','Starter supports');
  sql(status(4,'completed'));assert.equal(used(),'1');
  checks.push('existing excess permits archive/maintenance/reduction, refuses new project and reopen');
  denied(`delete from public.workspace_agreements where agreement_id='${doc}';`,'P0001','Starter supports');
  denied(`update public.workspace_agreements set project_id='${id(5)}' where agreement_id='${doc}';`,'P0001','Reopen this project');
  denied(`update public.workspace_agreements set agreement_id='${id(99)}' where agreement_id='${doc}';`,'42501','Agreement link identity');
  denied(`delete from public.workspace_projects where id='${id(3)}';`,'23503','update or delete');
  checks.push('direct unlink capacity, terminal relink, identity swap and linked project deletion refused');
  const version=sql(`select version from public.workspace_projects where id='${id(3)}'`);
  sql(`update public.workspace_projects set name='Retained version test' where id='${id(3)}' and version=${version};`);
  assert.equal(sql(`select version from public.workspace_projects where id='${id(3)}'`),String(Number(version)+1));
  assert.equal(sql(`with edited as (update public.workspace_projects set name='Stale write' where id='${id(3)}' and version=${version} returning id) select count(*) from edited`),'0');
  checks.push('existing integer version advancement and stale REST predicate preserved');
  sql(status(3,'completed'));assert.equal(used(),'0');
  sql(`delete from public.workspace_agreements where agreement_id='${doc}';`);assert.equal(used(),'1');
  denied(`insert into public.workspace_agreements(owner_id,project_id,agreement_id) values('${owner}','${id(5)}','${doc}');`,'P0001','Reopen this project');
  // Grandfathered metadata mismatch remains unrestricted, without touching billing.
  sql(`update public.mfh_subscription_state set subscription_id='sub_SYNTHETICstale' where owner_id='${owner}'; ${status(3,'active')}
   insert into public.workspace_agreements(owner_id,project_id,agreement_id) values('${owner}','${id(3)}','${doc}'); ${status(3,'completed')}
   update public.mfh_subscription_state set subscription_id='sub_SYNTHETICdirect' where owner_id='${owner}';`);
  assert.equal(used(),'0');checks.push('available-slot unlink succeeds; terminal insert refused; legacy/stale paid state unrestricted');
  sql(`begin; set local role authenticated; select set_config('request.jwt.claim.sub','${owner}',true); ${status(3,'active')} ${status(3,'completed')} commit;`);
  sql(`begin; set local role authenticated; select set_config('request.jwt.claim.sub','${id(98)}',true);
   do $$ begin begin ${project(7,'active')} raise exception 'Unexpected owner acceptance' using errcode='XX000'; exception when insufficient_privilege then null; end; end $$; rollback;`);
  checks.push('authenticated owner writes succeed; foreign-owner insert denied before capacity lookup');
  const lead=run(`set application_name='direct_guard_leader'; begin; ${status(3,'active')} select pg_sleep(3); commit;`);
  let ready=false;
  for(let i=0;i<100;i++){if(sql(`select exists(select 1 from pg_stat_activity where datname='${database}' and application_name='direct_guard_leader' and wait_event='PgSleep')`)==='t'){ready=true;break;}await new Promise(r=>setTimeout(r,20));}
  assert.ok(ready);
  const contender=await run(`begin; set local statement_timeout='5s'; ${status(4,'active')} commit;`);
  assert.notEqual(contender.code,0);assert.match(contender.err,/Workspace is changing; retry/);assert.doesNotMatch(contender.err,/deadlock|statement timeout/);
  const leader=await lead;assert.equal(leader.code,0,leader.err);
  denied(status(4,'active'),'P0001','Starter supports');assert.equal(used(),'1');
  checks.push('overlapping direct reopens fail fast without owner/tuple lock inversion; retry recounts committed capacity');
  sql(`begin;
   insert into public.sow_documents(id,user_id,title,status) values('${id(80)}','${owner}','Synthetic cascade check','Draft');
   insert into public.workspace_agreements(owner_id,project_id,agreement_id) values('${owner}','${id(3)}','${id(80)}');
   delete from public.sow_documents where id='${id(80)}';
   do $$ begin if exists(select 1 from public.workspace_agreements where agreement_id='${id(80)}') then raise exception 'Cascade left mapping'; end if; end $$;
   rollback;`);
  checks.push('eligible document deletion cascades mapping without false unlink capacity rejection');
  sql(status(3,'completed'));
  denied(`insert into public.workspace_projects(id,owner_id,client_id,stage_id,name,status) values
   ('${id(81)}','${owner}','${id(1)}','${id(2)}','Synthetic bulk one','active'),
   ('${id(82)}','${owner}','${id(1)}','${id(2)}','Synthetic bulk two','active');`,'P0001','Starter supports');
  assert.equal(used(),'0');
  assert.equal(sql(`select count(*) from public.workspace_projects where id in ('${id(81)}','${id(82)}')`),'0');
  checks.push('multirow project insertion rolls back every row when allowance exceeded');
  assert.equal(sql('select jsonb_agg(to_jsonb(d) order by id)::text from public.sow_documents d'),docs);
  assert.equal(sql("select has_function_privilege('authenticated','public.mfh_guard_workspace_job_capacity()','execute')"),'f');
  checks.push('agreement rows unchanged; trigger function not client callable');
  const result={at:new Date().toISOString(),status:'PASS',scope:'isolated full staging-schema clone, direct SQL and authenticated RLS, overlapping backends',checks,hostedWrites:false,remaining:'Atomic agreement insert/project mapping and UI/lifecycle integration before coherent release; no hosted enforcement.'};
  fs.writeFileSync('artifacts/workspace-job-guards-tests.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
 } finally {assert.match(database,/^workspace_guards_\d+$/);sql(`drop database ${database};`,'postgres');}
})().catch(e=>{console.error(e);process.exitCode=1;});
