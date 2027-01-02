const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const ref='lfzaivnvoyvdmvvijnoq',root=JSON.parse(fs.readFileSync('artifacts/admission-release-batch.json')).privateRoot;
const owner=crypto.randomUUID();
const ids=Array.from({length:6},()=>crypto.randomUUID());
const [client,stage,project,doc,other]=ids;
const rpc=(title='Original')=>`perform public.mfh_create_project_agreement(jsonb_build_object('id','${doc}','user_id','${owner}','title','${title}','price',10,'payment_type','none'),'${project}','${client}');`;
const sql=`begin;
set local statement_timeout='20s';
insert into auth.users(id) values('${owner}');
insert into public.profiles(id,is_pro,subscription_id) values('${owner}',true,'sub_SYNTHETIChosted') on conflict(id) do update set is_pro=true,subscription_id='sub_SYNTHETIChosted';
insert into public.mfh_subscription_state(owner_id,subscription_id,status,plan,observation) values('${owner}','sub_SYNTHETIChosted','active','starter',1);
set local role authenticated;
select set_config('request.jwt.claim.sub','${owner}',true);
insert into public.workspace_clients(id,owner_id,name) values('${client}','${owner}','Synthetic');
insert into public.workspace_stages(id,owner_id,name) values('${stage}','${owner}','Synthetic');
insert into public.workspace_projects(id,owner_id,client_id,stage_id,name,status) values('${project}','${owner}','${client}','${stage}','Synthetic','active');
do $$ begin
${rpc()}
${rpc('Changed retry')}
if (select title from public.sow_documents where id='${doc}')<>'Original' then raise exception 'Retry overwrote original'; end if;
if (select count(*) from public.workspace_agreements where agreement_id='${doc}' and project_id='${project}')<>1 then raise exception 'Missing atomic link'; end if;
begin
insert into public.workspace_projects(id,owner_id,client_id,stage_id,name,status) values('${other}','${owner}','${client}','${stage}','Rejected','active');
raise exception 'Second job accepted';
exception when raise_exception then if sqlerrm not like 'Starter%' then raise; end if; end;
update public.workspace_projects set status='completed' where id='${project}';
${rpc()}
insert into public.workspace_projects(id,owner_id,client_id,stage_id,name,status) values('${other}','${owner}','${client}','${stage}','Replacement','active');
end $$;
set constraints all immediate;
rollback;
select not exists(select 1 from auth.users where id='${owner}') as fixture_removed;`;
fs.writeFileSync(root+'/hosted-starter-acceptance.sql',sql);
const x=cp.spawnSync('C:/Users/joshu/AppData/Local/npm-cache/_npx/aa8e5c70f9d8d161/node_modules/@supabase/cli-windows-x64/bin/supabase.exe',['db','query','--remote='+ref,'--file',root+'/hosted-starter-acceptance.sql','--yes','--output','json'],{encoding:'utf8',timeout:90000,windowsHide:true});
fs.writeFileSync(root+'/hosted-starter-acceptance-result.json',JSON.stringify(x));
assert.equal(x.status,0,'Hosted check failed; private diagnostic retained');
assert.equal(JSON.parse(x.stdout).rows[0].fixture_removed,true);
fs.writeFileSync('artifacts/hosted-starter-acceptance.json',JSON.stringify({at:new Date().toISOString(),status:'PASS',project:ref,checks:['authenticated atomic linked save at capacity','retry preserves original and one link','second unfinished project rejected','completion releases capacity','terminal original retry accepted','deferred constraints and rollback cleanup passed'],productionChanges:false,concurrencyVerified:false},null,2));
console.log('PASS hosted Starter atomic save/retry/lifecycle and rollback');


