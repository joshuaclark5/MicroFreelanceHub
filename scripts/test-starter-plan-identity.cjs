const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const receipt=JSON.parse(fs.readFileSync('artifacts/saved-limit-schema-rehearsal.json'));
const database=receipt.localDatabase;
assert.match(database,/^saved_limit_schema_\d+$/);
const container='mfh-recurrence-restore-20261124';
const owner='22222222-2222-4222-8222-222222222222';
const migration=fs.readFileSync('supabase/migrations/20261129033000_starter_plan_identity.sql','utf8').replace(/^begin;$/m,'').replace(/^commit;$/m,'');
// Entire rehearsal rolls back, including the candidate function and synthetic changes.
const query=`begin;
${migration}
update public.profiles set is_pro=true,subscription_id='sub_SYNTHETICcurrent' where id='${owner}';
delete from public.mfh_subscription_state where owner_id='${owner}';
do $$ begin
 if public.mfh_has_current_starter_plan('${owner}') then raise exception 'Missing state restricted'; end if;
 insert into public.mfh_subscription_state(owner_id,subscription_id,status,plan,observation)
 values('${owner}','sub_SYNTHETICold','active','starter',1);
 if public.mfh_has_current_starter_plan('${owner}') then raise exception 'Stale subscription restricted'; end if;
 update public.mfh_subscription_state set subscription_id='sub_SYNTHETICcurrent' where owner_id='${owner}';
 if not public.mfh_has_current_starter_plan('${owner}') then raise exception 'Current Starter missed'; end if;
 update public.mfh_subscription_state set status='past_due' where owner_id='${owner}';
 if not public.mfh_has_current_starter_plan('${owner}') then raise exception 'Existing paid grace authority changed'; end if;
 update public.profiles set is_pro=false where id='${owner}';
 if public.mfh_has_current_starter_plan('${owner}') then raise exception 'Free profile misclassified'; end if;
 update public.profiles set is_pro=true where id='${owner}';
 update public.mfh_subscription_state set plan='legacy' where owner_id='${owner}';
 if public.mfh_has_current_starter_plan('${owner}') then raise exception 'Legacy restricted'; end if;
 update public.mfh_subscription_state set plan='pro' where owner_id='${owner}';
 if public.mfh_has_current_starter_plan('${owner}') then raise exception 'Professional restricted'; end if;
 update public.mfh_subscription_state set plan='agency' where owner_id='${owner}';
 if public.mfh_has_current_starter_plan('${owner}') then raise exception 'Agency restricted'; end if;
 if public.mfh_has_current_starter_plan(null) then raise exception 'Null owner matched'; end if;
 if has_function_privilege('authenticated','public.mfh_has_current_starter_plan(uuid)','EXECUTE')
 or has_function_privilege('anon','public.mfh_has_current_starter_plan(uuid)','EXECUTE')
 or has_function_privilege('service_role','public.mfh_has_current_starter_plan(uuid)','EXECUTE') then raise exception 'Private helper exposed'; end if;
end $$;
rollback;
select to_regprocedure('public.mfh_has_current_starter_plan(uuid)') is null;`;
const r=cp.spawnSync('docker',['exec','-i',container,'psql','-U','supabase_admin','-d',database,'-X','-At','-v','ON_ERROR_STOP=1'],{input:query,encoding:'utf8'});
assert.equal(r.status,0,r.stderr);assert.equal(r.stdout.trim().split('\n').at(-1),'t');
const result={status:'PASS',scope:'isolated full staging-schema PostgreSQL; synthetic rows; transaction rolled back',checks:['missing state preserves legacy access','stale subscription does not match','current paid Starter matches','existing paid grace state preserved','Free not Starter','legacy/pro/agency not restricted','null owner false','no browser or service-role execution privilege','candidate removed by rollback'],hostedWrites:false,capacityEnforcementEnabled:false};
fs.writeFileSync('artifacts/starter-plan-identity-tests.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
