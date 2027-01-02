const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const ref='lfzaivnvoyvdmvvijnoq',root=JSON.parse(fs.readFileSync('artifacts/admission-release-batch.json')).privateRoot;
const owner=crypto.randomUUID();
const sql=`begin;
set local statement_timeout='20s';
insert into auth.users(id) values('${owner}');
insert into public.profiles(id,is_pro) values('${owner}',false) on conflict(id) do update set is_pro=false;
set local role authenticated;
select set_config('request.jwt.claim.sub','${owner}',true);
insert into public.sow_documents(id,user_id,title,price,payment_type,status) select gen_random_uuid(),'${owner}','Synthetic rollback acceptance',10,'none','Draft' from generate_series(1,3);
do $$ begin
begin
insert into public.sow_documents(id,user_id,title,price,payment_type,status) values(gen_random_uuid(),'${owner}','Rejected fourth',10,'none','Draft');
raise exception 'Fourth save unexpectedly accepted';
exception when check_violation then
if sqlerrm not like 'Free includes three%' then raise; end if;
end;
if (select count(*) from public.sow_documents where user_id='${owner}')<>3 then raise exception 'Wrong count'; end if;
end $$;
set constraints all immediate;
rollback;
select not exists(select 1 from auth.users where id='${owner}') as fixture_removed;`;
fs.writeFileSync(root+'/hosted-free-acceptance.sql',sql);
const x=cp.spawnSync('C:/Users/joshu/AppData/Local/npm-cache/_npx/aa8e5c70f9d8d161/node_modules/@supabase/cli-windows-x64/bin/supabase.exe',['db','query','--remote='+ref,'--file',root+'/hosted-free-acceptance.sql','--yes','--output','json'],{encoding:'utf8',timeout:90000,windowsHide:true});
fs.writeFileSync(root+'/hosted-free-acceptance-result.json',JSON.stringify(x));
assert.equal(x.status,0,'Hosted check failed; private diagnostic retained');
assert.equal(JSON.parse(x.stdout).rows[0].fixture_removed,true);
fs.writeFileSync('artifacts/hosted-free-acceptance.json',JSON.stringify({at:new Date().toISOString(),status:'PASS',project:ref,checks:['authenticated three Free saves accepted','fourth Free save rejected with expected quota error','deferred constraints passed','synthetic user and all rows rolled back'],productionChanges:false,concurrencyVerified:false},null,2));
console.log('PASS hosted authenticated Free quota and rollback cleanup');

