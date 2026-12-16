// Read-only production admission preflight. Never submits the prepared batch.
const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const r=JSON.parse(fs.readFileSync('artifacts/admission-production-batch.json')),ref='rjgttmwrbyjqifodjnqm';
const cli='C:/Users/joshu/AppData/Local/npm-cache/_npx/aa8e5c70f9d8d161/node_modules/@supabase/cli-windows-x64/bin/supabase.exe';
assert.equal(r.project,ref);assert.equal(r.status,'PREPARED_NOT_SUBMITTED');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
assert.equal(hash(fs.readFileSync(r.privateRoot+'/admission-release-batch.sql')),r.batchHash);
for(const m of r.migrations)assert.equal(hash(fs.readFileSync('supabase/migrations/'+m.file,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')),m.sha256);
const identity=cp.spawnSync(cli,['projects','list','--output','json'],{encoding:'utf8',timeout:55000,windowsHide:true});
assert.equal(identity.status,0,'Project identity unavailable');
const project=JSON.parse(identity.stdout).find(p=>p.id===ref);assert.equal(project?.name,'MicroFreelanceHub');assert.equal(project?.status,'ACTIVE_HEALTHY');
function query(sql,label){const file=r.privateRoot+'/'+label+'.sql';fs.writeFileSync(file,sql);const x=cp.spawnSync(cli,['db','query','--remote='+ref,'--read-only','--file',file,'--output','json'],{encoding:'utf8',timeout:90000,maxBuffer:16000000,windowsHide:true});fs.writeFileSync(r.privateRoot+'/'+label+'.json',x.stdout||'');fs.writeFileSync(r.privateRoot+'/'+label+'.log',x.stderr||'');assert.equal(x.status,0,label+' failed; private log retained');return JSON.parse(x.stdout).rows;}
const versions=r.migrations.map(m=>`'${m.version}'`).join(',');
const history=query(`select version from supabase_migrations.schema_migrations where version in (${versions}) order by version`,'admission-production-preflight-history');
assert.equal(history.length,0,'Unexpected existing migrations; reconcile without submission');
const current=query(fs.readFileSync(r.privateRoot+'/fingerprints.sql','utf8'),'admission-production-preflight-data');
const backup=JSON.parse(fs.readFileSync(r.privateRoot+'/hosted-fingerprints.json')).rows;
assert.deepEqual(current,backup,'Production changed since recovery; refresh recovery before migration');
const receipt={at:new Date().toISOString(),status:'PASS',project:ref,batchHash:r.batchHash,exactSourceHashesVerified:true,targetIdentityVerified:true,installedCandidateMigrations:history.length,existingTableFingerprintsMatched:current.length,hostedMutations:false,publicationBindingVerified:false,releaseReady:false,note:'Point-in-time read-only preflight; refresh immediately before authorized submission after publication binding is verified.'};
fs.writeFileSync('artifacts/admission-production-preflight.json',JSON.stringify(receipt,null,2)+'\n');
console.log('PASS: production identity/history/source hashes and '+current.length+' recovery table fingerprints verified; no hosted writes. Publication binding remains unresolved.');
