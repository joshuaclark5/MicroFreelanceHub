// Single staging submission with immutable batch and fail-closed recovery marker.
const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const r=JSON.parse(fs.readFileSync('artifacts/admission-release-batch.json')),ref='lfzaivnvoyvdmvvijnoq',cli='C:/Users/joshu/AppData/Local/npm-cache/_npx/aa8e5c70f9d8d161/node_modules/@supabase/cli-windows-x64/bin/supabase.exe';
assert.equal(r.project,ref);assert.equal(r.status,'PASS');assert.equal(r.historyVerified,true);
const root=r.privateRoot,marker=root+'/admission-submission.json',batch=fs.readFileSync(root+'/admission-release-batch.sql');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');assert.equal(hash(batch),r.batchHash);
for(const m of r.migrations)assert.equal(hash(fs.readFileSync('supabase/migrations/'+m.file,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')),m.sha256);
const versions=r.migrations.map(m=>`'${m.version}'`).join(',');
function query(sql,label){const file=root+'/'+label+'.sql';fs.writeFileSync(file,sql);const x=cp.spawnSync(cli,['db','query','--remote='+ref,'--read-only','--file',file,'--output','json'],{encoding:'utf8',timeout:90000,maxBuffer:16000000,windowsHide:true});fs.writeFileSync(root+'/'+label+'.json',x.stdout||'');fs.writeFileSync(root+'/'+label+'.log',x.stderr||'');assert.equal(x.status,0,label+' failed; private log retained');return JSON.parse(x.stdout).rows;}
const historySql=`select version,name,statements from supabase_migrations.schema_migrations where version in (${versions}) order by version`;
const history=query(historySql,'admission-history-before');
if(fs.existsSync(marker)){console.log('Existing submission marker: readback only; never resubmit.');}
else{
 assert.equal(history.length,0,'Unexpected installed history; do not submit');
 const fingerprints=fs.readFileSync(root+'/fingerprints.sql','utf8');
 const before=query(fingerprints,'admission-data-before');
 const backup=JSON.parse(fs.readFileSync(root+'/hosted-fingerprints.json')).rows;
 assert.deepEqual(before,backup,'Staging changed since recovery snapshot; refresh recovery before migration');
 fs.writeFileSync(marker,JSON.stringify({at:new Date().toISOString(),project:ref,batchHash:r.batchHash,status:'SUBMITTING'},null,2),{flag:'wx'});
 const x=cp.spawnSync(cli,['db','query','--remote='+ref,'--file',root+'/admission-release-batch.sql','--yes','--output','json'],{encoding:'utf8',timeout:120000,maxBuffer:16000000,windowsHide:true});
 fs.writeFileSync(root+'/admission-submit-result.json',JSON.stringify({exit:x.status,signal:x.signal,stdout:x.stdout,stderr:x.stderr},null,2));
 console.log('Single staging submission returned; independent readback follows.');
}
const installed=query(historySql,'admission-history-after');assert.equal(installed.length,8,'Installation unconfirmed; do not resubmit');
for(const m of r.migrations){const actual=installed.find(x=>x.version===m.version);assert.equal(actual.name,m.name);assert.equal(hash(actual.statements[0]),m.sha256);}
const fp=fs.readFileSync(root+'/fingerprints.sql','utf8').replace('from supabase_migrations.schema_migrations t',`from (select * from supabase_migrations.schema_migrations where version not in (${versions})) t`);
assert.deepEqual(query(fp,'admission-data-after'),JSON.parse(fs.readFileSync(root+'/admission-data-before.json')).rows,'Existing records changed');
const rpc=query("select p.oid::regprocedure::text signature,p.prosecdef security_definer,has_function_privilege('authenticated',p.oid,'execute') authenticated,has_function_privilege('anon',p.oid,'execute') anonymous from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='mfh_create_project_agreement'",'admission-rpc-after');
assert.equal(rpc.length,1);assert.equal(rpc[0].security_definer,false);assert.equal(rpc[0].authenticated,true);assert.equal(rpc[0].anonymous,false);
const receipt={at:new Date().toISOString(),status:'PASS',project:ref,batchHash:r.batchHash,migrations:8,exactHistoryVerified:true,existingTablesUnchanged:105,rpcPrivilegesVerified:true,hostedStagingMutations:true,productionMutations:false,behavioralAcceptance:false};
fs.writeFileSync('artifacts/admission-staging-install.json',JSON.stringify(receipt,null,2)+'\n');fs.writeFileSync(marker,JSON.stringify({...receipt,status:'VERIFIED'},null,2));console.log('PASS: eight exact migrations installed on staging; 105 existing tables unchanged; RPC privileges verified. Hosted behavioral acceptance remains.');
