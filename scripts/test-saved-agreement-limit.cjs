// Isolated Docker PostgreSQL, synthetic rows only; no hosted credentials.
const {spawn,spawnSync}=require('child_process');
const fs=require('fs'),assert=require('assert/strict');
const container=process.env.MFH_LIMIT_TEST_CONTAINER || 'mfh-saved-limit-20261128';
const database='mfh_saved_limit_'+Date.now();
function sql(text,db=database){
 const r=spawnSync('docker',['exec','-i',container,'psql','-U','postgres','-d',db,'-X','-A','-t','-v','ON_ERROR_STOP=1'],{input:text,encoding:'utf8'});
 if(r.status!==0)throw Error(r.stderr||r.error?.message);return r.stdout.trim();
}
function concurrent(text,onOutput){
 return new Promise((resolve,reject)=>{
  const p=spawn('docker',['exec','-i',container,'psql','-U','postgres','-d',database,'-X','-A','-t','-v','ON_ERROR_STOP=1']);let out='',err='';
  p.stdout.on('data',b=>{out+=b;onOutput?.(out)});p.stderr.on('data',b=>err+=b);
  p.on('error',reject);p.on('close',code=>resolve({code,out,err}));p.stdin.end(text);
 });
}
const free='11111111-1111-4111-8111-111111111111',paid='22222222-2222-4222-8222-222222222222';
const id=n=>`33333333-3333-4333-8333-${String(n).padStart(12,'0')}`;
const insert=(n,owner=free,status='Draft')=>`insert into sow_documents(id,user_id,status) values('${id(n)}','${owner}','${status}');`;
(async()=>{
 sql(`create database ${database};`,'postgres');
 sql(`create schema auth; create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table profiles(id uuid primary key,is_pro boolean);
 create table sow_documents(id uuid primary key,user_id uuid,title text,status text,signed_by text,provider_sign text,document_version bigint default 1);
 insert into profiles values('${free}',false),('${paid}',true);
 alter table sow_documents enable row level security;
 create policy owner_access on sow_documents to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
 grant usage on schema public,auth to authenticated;grant select,insert,update,delete on sow_documents to authenticated;
 `);
 // Reuse actual signed-history guard, not a mock implementation.
 const signed=fs.readFileSync('supabase/migrations/20261128020000_reviewed_agreement_acceptance.sql','utf8');
 sql(signed.slice(signed.indexOf('create function public.agreement_review_terms'),signed.indexOf('create table public.agreement_acceptances')));
 sql(fs.readFileSync('supabase/migrations/20261129020000_saved_agreement_limit.sql','utf8'));
 sql(insert(1)+insert(2,free,'Archived'));
 let unlock,failReady;const ready=new Promise((r,j)=>{unlock=r;failReady=j});
 const first=concurrent(`select pg_backend_pid();begin;${insert(3)}select 'FIRST_INSERTED';select pg_sleep(2);commit;`,out=>{if(out.includes('FIRST_INSERTED'))unlock()});
 first.then(r=>{if(r.code!==0)failReady(Error(r.err));else unlock()}).catch(failReady);
 await ready;
 const second=concurrent(`select pg_backend_pid();${insert(4)}`);
 const [a,b]=await Promise.all([first,second]);
 assert.equal(a.code,0);assert.notEqual(b.code,0);assert.match(b.err,/three currently saved/);
 const pidA=a.out.split('\n')[0],pidB=b.out.split('\n')[0];assert.match(pidA,/^\d+$/);assert.match(pidB,/^\d+$/);assert.notEqual(pidA,pidB);
 assert.equal(sql(`select count(*) from sow_documents where user_id='${free}'`),'3');
 assert.throws(()=>sql(insert(5)),/three currently saved/);
 assert.throws(()=>sql(insert(3)),/duplicate key/); // replay stays PK error, not false quota failure
 sql(`update sow_documents set title='Revision' where id='${id(1)}';`);
 sql(`delete from sow_documents where id='${id(1)}';${insert(5)}`);
 assert.throws(()=>sql(`update sow_documents set user_id='${paid}' where id='${id(5)}'`),/ownership cannot/);
 sql(Array.from({length:5},(_,i)=>insert(10+i,paid)).join(''));
 // Signed deletion remains blocked by the existing trigger, leaving the slot occupied.
 sql(`update sow_documents set signed_by='Synthetic signer' where id='${id(5)}'`);
 assert.throws(()=>sql(`delete from sow_documents where id='${id(5)}'`),/Signed agreements must be retained/);
 assert.throws(()=>sql(`begin isolation level repeatable read;${insert(20,paid)}commit;`),/requires read committed/);
 assert.throws(()=>sql(`set role authenticated;set request.jwt.claim.sub='${free}';${insert(21,paid)}`),/owner must match/);
 assert.throws(()=>sql(`set role authenticated;set request.jwt.claim.sub='${free}';insert into sow_documents(id,user_id) values('${id(22)}',null)`),/owner must match/);
 assert.equal(sql(`set role authenticated;set request.jwt.claim.sub='${free}';select count(*) from sow_documents where user_id='${paid}'`).split('\n').at(-1),'0');
 sql(`delete from sow_documents where id in ('${id(2)}','${id(3)}');`);
 assert.throws(()=>sql(`insert into sow_documents(id,user_id) values('${id(30)}','${free}'),('${id(31)}','${free}'),('${id(32)}','${free}')`),/three currently saved/);
 assert.equal(sql(`select count(*) from sow_documents where user_id='${free}'`),'1');
 const result={status:'PASS',environment:'isolated Docker PostgreSQL synthetic schema; not hosted/deployed proof',independentBackends:[pidA,pidB],checks:['overlapping final-slot inserts: one succeeds, one quota rejection','third allowed/fourth denied','archives count','same ID keeps duplicate-key recovery semantics','edits do not consume slots','eligible delete frees slot','signed delete remains blocked','paid existing entitlement bypass','owner transfer rejected','snapshot isolation rejected','cross-owner RLS read/write denial','over-quota multirow insert rolls back all rows'],migrationInstalledOnHosted:false};
 fs.writeFileSync('artifacts/saved-agreement-limit-sql.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
})().catch(e=>{console.error(e);process.exitCode=1});
