const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const database=JSON.parse(fs.readFileSync('artifacts/saved-limit-schema-rehearsal.json')).localDatabase;
assert.match(database,/^saved_limit_schema_\d+$/);
function sql(input){const r=cp.spawnSync('docker',['exec','-i','mfh-recurrence-restore-20261124','psql','-U','supabase_admin','-d',database,'-X','-At','-v','ON_ERROR_STOP=1'],{input,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim();}
const owner='22222222-2222-4222-8222-222222222222';
const id=n=>`88888888-8888-4888-8888-${String(n).padStart(12,'0')}`;
const files=['20261129033000_starter_plan_identity.sql','20261129035000_job_capacity_snapshot.sql','20261129041000_project_lifecycle.sql','20261129043000_agreement_project_admission.sql'];
const migrations=files.map(f=>fs.readFileSync('supabase/migrations/'+f,'utf8').replace(/^begin;$/m,'').replace(/^commit;$/m,'')).join('\n');
const original=sql("select pg_get_constraintdef(oid) from pg_constraint where conrelid='public.workspace_projects'::regclass and conname='workspace_projects_status_check'");
sql(`begin;
${migrations}
update public.profiles set is_pro=true,subscription_id='sub_SYNTHETIClink' where id='${owner}';
delete from public.mfh_subscription_state where owner_id='${owner}';
insert into public.mfh_subscription_state(owner_id,subscription_id,status,plan,observation) values('${owner}','sub_SYNTHETIClink','active','starter',1);
insert into public.workspace_clients(id,owner_id,name) values('${id(1)}','${owner}','Synthetic link client');
insert into public.workspace_stages(id,owner_id,name) values('${id(2)}','${owner}','Synthetic link stage');
insert into public.workspace_projects(id,owner_id,client_id,stage_id,name) values('${id(3)}','${owner}','${id(1)}','${id(2)}','Synthetic job');
create temp table original_documents as select to_jsonb(d) as value from public.sow_documents d;
do $$ declare d record; m public.workspace_agreements; v timestamptz; a uuid; n bigint; begin
 -- Linking existing excess standalone records reduces usage and is allowed.
 for d in select id from public.sow_documents where user_id='${owner}' loop
  perform public.mfh_set_agreement_project('${owner}',d.id,'${id(3)}',null);
 end loop;
 select used_jobs into n from public.mfh_lock_job_capacity('${owner}');
 if n<>1 then raise exception 'Grouping failed'; end if;
 select * into m from public.workspace_agreements where owner_id='${owner}' limit 1;
 if m.id is null then raise exception 'Fixture missing'; end if;
 a:=m.agreement_id; v:=m.updated_at;
 perform public.mfh_set_agreement_project('${owner}',a,'${id(3)}',v);
 if v is distinct from (select updated_at from public.workspace_agreements where id=m.id) then raise exception 'Replay bumped version'; end if;
 begin
  perform public.mfh_set_agreement_project('${owner}',a,null,v);
  raise exception 'Unlink over limit accepted';
 exception when sqlstate 'P0001' then if sqlerrm not like 'Starter supports%' then raise; end if; end;
 begin
  perform public.mfh_set_agreement_project('${owner}',a,null,v-interval '1 second');
  raise exception 'Stale link accepted';
 exception when serialization_failure then null; end;
 perform public.mfh_transition_project('${owner}','${id(3)}',(select updated_at from public.workspace_projects where id='${id(3)}'),'completed');
 -- No-op existing terminal link allowed; removing one uses the available slot.
 perform public.mfh_set_agreement_project('${owner}',a,'${id(3)}',v);
 perform public.mfh_set_agreement_project('${owner}',a,null,v);
 select used_jobs into n from public.mfh_lock_job_capacity('${owner}');
 if n<>1 then raise exception 'Unlink failed to consume slot'; end if;
 perform public.mfh_set_agreement_project('${owner}',a,null,null);
 begin
  perform public.mfh_set_agreement_project('${owner}',a,'${id(3)}',null);
  raise exception 'Terminal link accepted';
 exception when sqlstate 'P0001' then if sqlerrm not like 'Reopen this project%' then raise; end if; end;
 begin
  perform public.mfh_set_agreement_project('${owner}',a,null,v);
  raise exception 'Deleted mapping version accepted';
 exception when serialization_failure then null; end;
 begin
  perform public.mfh_set_agreement_project('${owner}','${id(99)}',null,null);
  raise exception 'Unknown agreement accepted';
 exception when insufficient_privilege then null; end;
 begin
  perform public.mfh_set_agreement_project('${owner}',a,'${id(99)}',null);
  raise exception 'Unknown project accepted';
 exception when insufficient_privilege then null; end;
 -- Existing FK restriction prevents project deletion from silently unlinking history.
 begin
  delete from public.workspace_projects where id='${id(3)}';
  raise exception 'Linked project deletion accepted';
 exception when foreign_key_violation then null; end;
 -- Relink from terminal history to an active job consumes no extra standalone slot.
 insert into public.workspace_projects(id,owner_id,client_id,stage_id,name)
 values('${id(4)}','${owner}','${id(1)}','${id(2)}','Synthetic destination');
 select * into m from public.workspace_agreements where project_id='${id(3)}' limit 1;
 perform public.mfh_set_agreement_project('${owner}',m.agreement_id,'${id(4)}',m.updated_at);
 select used_jobs into n from public.mfh_lock_job_capacity('${owner}');
 if n<>2 then raise exception 'Relink changed usage'; end if;
 if (select project_id from public.workspace_agreements where id=m.id) <> '${id(4)}'::uuid then raise exception 'Relink failed'; end if;
 begin
  perform public.mfh_set_agreement_project('${owner}',m.agreement_id,'${id(3)}',(select updated_at from public.workspace_agreements where id=m.id));
  raise exception 'Relink to terminal accepted';
 exception when sqlstate 'P0001' then if sqlerrm not like 'Reopen this project%' then raise; end if; end;
 -- Restore fixture without introducing an additional admission assertion.
 update public.workspace_agreements set project_id='${id(3)}' where id=m.id;
 delete from public.workspace_projects where id='${id(4)}';
 -- Legacy state must not acquire a Starter restriction.
 update public.mfh_subscription_state set subscription_id='sub_SYNTHETICstale' where owner_id='${owner}';
 perform public.mfh_transition_project('${owner}','${id(3)}',(select updated_at from public.workspace_projects where id='${id(3)}'),'active');
 perform public.mfh_set_agreement_project('${owner}',a,'${id(3)}',null);
 select * into m from public.workspace_agreements where agreement_id=a;
 perform public.mfh_set_agreement_project('${owner}',a,null,m.updated_at);
 select used_jobs into n from public.mfh_lock_job_capacity('${owner}');
 if n<>2 then raise exception 'Legacy access restricted'; end if;
 if has_function_privilege('authenticated','public.mfh_set_agreement_project(uuid,uuid,uuid,timestamptz)','execute')
 or has_function_privilege('anon','public.mfh_set_agreement_project(uuid,uuid,uuid,timestamptz)','execute')
 or has_function_privilege('service_role','public.mfh_set_agreement_project(uuid,uuid,uuid,timestamptz)','execute') then raise exception 'Private operation exposed'; end if;
 if exists(select value from original_documents except select to_jsonb(doc) from public.sow_documents doc)
 or exists(select to_jsonb(doc) from public.sow_documents doc except select value from original_documents) then raise exception 'Document changed'; end if;
end $$;
grant execute on function public.mfh_set_agreement_project(uuid,uuid,uuid,timestamptz) to authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','${id(98)}',true);
do $$ begin
 begin
  perform public.mfh_set_agreement_project('${owner}','${id(99)}',null,null);
  raise exception 'Foreign owner accepted';
 exception when insufficient_privilege then null; end;
end $$;
rollback;`);
assert.equal(sql("select pg_get_constraintdef(oid) from pg_constraint where conrelid='public.workspace_projects'::regclass and conname='workspace_projects_status_check'"),original);
assert.equal(sql("select to_regprocedure('public.mfh_set_agreement_project(uuid,uuid,uuid,timestamptz)') is null"),'t');
const result={at:new Date().toISOString(),status:'PASS',scope:'isolated restored-schema PostgreSQL; migration and fixtures rolled back',checks:['linked project deletion restricted by FK','cross-project relink preserves capacity','relink into terminal project refused','over-capacity linking reduces usage','grouped usage one','same-link replay preserves version','unlink at capacity refused','stale version refused','terminal existing replay allowed','terminal new link refused','unlink consumes free slot','unlinked replay no-op','deleted mapping stale version refused','unknown agreement/project denied','grandfathered access preserved','private grants','all document rows unchanged','authenticated foreign-owner denied','rollback restored schema'],hostedWrites:false,publicOperationEnabled:false};
fs.writeFileSync('artifacts/agreement-project-admission-tests.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));

