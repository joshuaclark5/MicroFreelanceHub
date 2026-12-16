const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const database=JSON.parse(fs.readFileSync('artifacts/saved-limit-schema-rehearsal.json')).localDatabase;
assert.match(database,/^saved_limit_schema_\d+$/);
const args=['exec','-i','mfh-recurrence-restore-20261124','psql','-U','supabase_admin','-d',database,'-X','-At','-v','ON_ERROR_STOP=1'];
function sql(input){const r=cp.spawnSync('docker',args,{input,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim();}
const owner='22222222-2222-4222-8222-222222222222';
const id=n=>`88888888-8888-4888-8888-${String(n).padStart(12,'0')}`;
const migrationFiles=['20261129033000_starter_plan_identity.sql','20261129035000_job_capacity_snapshot.sql','20261129041000_project_lifecycle.sql'];
const transition=(n,status)=>`select public.mfh_transition_project('${owner}','${id(n)}',(select updated_at from public.workspace_projects where id='${id(n)}'),'${status}');`;
const check=used=>`do $$ declare r record; begin select * into r from public.mfh_lock_job_capacity('${owner}'); if r.used_jobs<>${used} then raise exception 'Unexpected capacity: %',row_to_json(r); end if; end $$;`;
const before=sql("select pg_get_constraintdef(oid) from pg_constraint where conrelid='public.workspace_projects'::regclass and conname='workspace_projects_status_check'");
const migrations=migrationFiles.map(f=>fs.readFileSync('supabase/migrations/'+f,'utf8').replace(/^begin;$/m,'').replace(/^commit;$/m,'')).join('\n');
sql(`begin;
${migrations}
update public.profiles set is_pro=true,subscription_id='sub_SYNTHETIClifecycle' where id='${owner}';
delete from public.mfh_subscription_state where owner_id='${owner}';
insert into public.mfh_subscription_state(owner_id,subscription_id,status,plan,observation) values('${owner}','sub_SYNTHETIClifecycle','active','starter',1);
insert into public.workspace_clients(id,owner_id,name) values('${id(1)}','${owner}','Synthetic lifecycle client');
insert into public.workspace_stages(id,owner_id,name) values('${id(2)}','${owner}','Synthetic lifecycle stage');
insert into public.workspace_projects(id,owner_id,client_id,stage_id,name) values('${id(3)}','${owner}','${id(1)}','${id(2)}','Synthetic job');
insert into public.workspace_agreements(owner_id,project_id,agreement_id) select '${owner}','${id(3)}',id from public.sow_documents where user_id='${owner}';
create temp table original_documents as select to_jsonb(d) as value from public.sow_documents d;
${check(1)}
${transition(3,'archived')}
${check(1)}
${transition(3,'completed')}
${check(0)}
${transition(3,'active')}
${check(1)}
${transition(3,'cancelled')}
${check(0)}
insert into public.workspace_projects(id,owner_id,client_id,stage_id,name) values('${id(4)}','${owner}','${id(1)}','${id(2)}','Other synthetic job');
do $$ begin
 begin
  perform public.mfh_transition_project('${owner}','${id(3)}',(select updated_at from public.workspace_projects where id='${id(3)}'),'active');
  raise exception 'Unexpected reopen success' using errcode='XX000';
 exception when sqlstate 'P0001' then
  if sqlerrm not like 'Starter supports%' then raise; end if;
 end;
end $$;
${check(1)}
-- Simulate existing over-capacity records: reduction and archive stay available.
insert into public.workspace_projects(id,owner_id,client_id,stage_id,name) values('${id(5)}','${owner}','${id(1)}','${id(2)}','Existing excess job');
${check(2)}
${transition(4,'archived')}
${check(2)}
${transition(5,'completed')}
${check(1)}
${transition(4,'cancelled')}
${check(0)}
${transition(3,'active')}
${check(1)}
do $$ declare v timestamptz; begin
 select updated_at into v from public.workspace_projects where id='${id(3)}';
 perform public.mfh_transition_project('${owner}','${id(3)}',v,'active');
 if v is distinct from (select updated_at from public.workspace_projects where id='${id(3)}') then raise exception 'Replay changed version'; end if;
 begin
  perform public.mfh_transition_project('${owner}','${id(3)}',v-interval '1 second','completed');
  raise exception 'Stale version accepted';
 exception when serialization_failure then null; end;
 begin
  perform public.mfh_transition_project('${owner}','${id(99)}',v,'completed');
  raise exception 'Unknown project accepted';
 exception when insufficient_privilege then null; end;
 begin
  perform public.mfh_transition_project('${owner}','${id(3)}',v,'invalid');
  raise exception 'Invalid status accepted';
 exception when invalid_parameter_value then null; end;
 if has_function_privilege('authenticated','public.mfh_transition_project(uuid,uuid,timestamptz,text)','execute')
 or has_function_privilege('service_role','public.mfh_transition_project(uuid,uuid,timestamptz,text)','execute')
 or has_function_privilege('anon','public.mfh_transition_project(uuid,uuid,timestamptz,text)','execute') then raise exception 'Private operation exposed'; end if;
end $$;
-- Stale subscription state preserves grandfathered access, without profile writes.
update public.mfh_subscription_state set subscription_id='sub_SYNTHETICstale' where owner_id='${owner}';
${transition(4,'active')}
${check(2)}
do $$ begin
 if exists(select value from original_documents except select to_jsonb(d) from public.sow_documents d)
 or exists(select to_jsonb(d) from public.sow_documents d except select value from original_documents) then raise exception 'Agreement content changed'; end if;
end $$;
-- Test caller identity with a transaction-local grant, never shipped in migration.
grant execute on function public.mfh_transition_project(uuid,uuid,timestamptz,text) to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','${id(98)}',true);
do $$ begin
 begin
  perform public.mfh_transition_project('${owner}','${id(3)}',now(),'completed');
  raise exception 'Foreign owner accepted';
 exception when insufficient_privilege then null; end;
end $$;
rollback;`);
assert.equal(sql("select pg_get_constraintdef(oid) from pg_constraint where conrelid='public.workspace_projects'::regclass and conname='workspace_projects_status_check'"),before);
assert.equal(sql("select to_regprocedure('public.mfh_transition_project(uuid,uuid,timestamptz,text)') is null"),'t');
const result={at:new Date().toISOString(),status:'PASS',scope:'isolated full-schema PostgreSQL; entire migration and fixtures rolled back',checks:['archive retains usage','completion and cancellation release project slot','reopen at capacity refused','reopen with available slot succeeds','over-capacity maintenance and reduction allowed','same-status replay retains version','stale version refused','unknown project refused','invalid status refused','private grants','stale subscription unrestricted','all agreement rows unchanged','authenticated foreign-owner denied','original constraint restored'],hostedWrites:false,publicOperationEnabled:false};
fs.writeFileSync('artifacts/project-lifecycle-tests.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
