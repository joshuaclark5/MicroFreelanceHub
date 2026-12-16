const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const receipt=JSON.parse(fs.readFileSync('artifacts/saved-limit-schema-rehearsal.json'));
const container='mfh-recurrence-restore-20261124',database=receipt.localDatabase;
assert.match(database,/^saved_limit_schema_\d+$/);
const args=['exec','-i',container,'psql','-U','supabase_admin','-d',database,'-X','-At','-v','ON_ERROR_STOP=1'];
function sql(input){const r=cp.spawnSync('docker',args,{input,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr);return r.stdout.trim();}
function session(input,onOutput){return new Promise((resolve,reject)=>{const p=cp.spawn('docker',args);let out='',err='';p.stdout.on('data',b=>{out+=b;onOutput?.(out)});p.stderr.on('data',b=>err+=b);p.on('error',reject);p.on('close',code=>resolve({code,out,err}));p.stdin.end(input);});}
const owner='11111111-1111-4111-8111-111111111111',paid='22222222-2222-4222-8222-222222222222';
const id=n=>`33333333-3333-4333-8333-${String(n).padStart(12,'0')}`;
const insert=(n,user=owner)=>`insert into public.sow_documents(id,user_id,title,status) values('${id(n)}','${user}','Synthetic schema rehearsal','Draft');`;
const auth=user=>`set role authenticated;set request.jwt.claim.sub='${user}';`;
(async()=>{
sql(fs.readFileSync('supabase/migrations/20261129020000_saved_agreement_limit.sql','utf8'));
sql(`insert into auth.users(id) values('${owner}'),('${paid}');insert into public.profiles(id,is_pro) values('${owner}',false),('${paid}',true) on conflict(id) do update set is_pro=excluded.is_pro;`);
sql(auth(owner)+insert(1)+insert(2));
let ready,fail;const started=new Promise((r,j)=>{ready=r;fail=j});
const a=session(auth(owner)+`select pg_backend_pid();begin;${insert(3)}select 'INSERT_READY';select pg_sleep(2);commit;`,out=>{if(out.includes('INSERT_READY'))ready()});
a.then(r=>{if(r.code!==0)fail(Error(r.err))}).catch(fail);await started;
const b=session(auth(owner)+`select pg_backend_pid();${insert(4)}`);
const [one,two]=await Promise.all([a,b]);assert.equal(one.code,0);assert.notEqual(two.code,0);assert.match(two.err,/three currently saved/);
assert.equal(sql(`select count(*) from public.sow_documents where user_id='${owner}'`),'3');
assert.throws(()=>sql(auth(owner)+insert(3)),/duplicate key/);
assert.throws(()=>sql(auth(owner)+insert(5,paid)),/owner required/i);
sql(auth(paid)+[10,11,12,13].map(n=>insert(n,paid)).join(''));
sql(auth(owner)+`update public.sow_documents set title='Edited' where id='${id(1)}';delete from public.sow_documents where id='${id(1)}';`+insert(5));
sql(`update public.sow_documents set signed_by='Synthetic retained signature' where id='${id(5)}';`);
assert.throws(()=>sql(auth(owner)+`delete from public.sow_documents where id='${id(5)}'`),/Signed agreements must be retained/);
assert.throws(()=>sql(auth(owner)+`update public.sow_documents set title='Changed signed terms' where id='${id(5)}'`),/Signed terms/);
sql('begin;drop trigger guard_saved_agreement_limit on public.sow_documents;drop function public.guard_saved_agreement_limit();commit;');
const result={at:new Date().toISOString(),status:'PASS',database,scope:'Network-isolated fresh staging public/auth schema with synthetic users only; actual authenticated role, RLS and all existing triggers',checks:['overlapping authenticated final-slot saves: one success','same-ID replay keeps duplicate-key semantics at quota','other-owner write denied','paid four saves permitted','edit/delete/replacement at quota','signed delete and signed edit denied','migration removed after rehearsal'],hostedMutations:false,hostedConcurrencyVerified:false};
fs.writeFileSync('artifacts/saved-limit-full-schema-tests.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1});
