const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const r=JSON.parse(fs.readFileSync('artifacts/time-off-staging-recovery/result.json')),c='mfh-recurrence-restore-20261124',db='ad_history_'+Date.now();
assert.equal(r.project,'lfzaivnvoyvdmvvijnoq');assert.equal(r.restoreVerified,true);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function sql(s,d=db){const x=cp.spawnSync('docker',['exec','-i',c,'psql','-U','supabase_admin','-d',d,'-AtX','-v','ON_ERROR_STOP=1'],{input:s,encoding:'utf8',timeout:90000,maxBuffer:16000000});assert.equal(x.status,0,x.stderr);return x.stdout.trim();}
assert.equal(cp.execFileSync('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',c],{encoding:'utf8'}).trim(),'none');
assert.match(r.localDatabase,/^time_off_recovery_\d+$/);
const files=fs.readdirSync('supabase/migrations').filter(n=>/^20261129.*\.sql$/.test(n)).sort();assert.equal(files.length,8);
const migrations=files.map(file=>{const source=fs.readFileSync('supabase/migrations/'+file,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');const [,version,name]=file.match(/^(\d+)_(.+)\.sql$/);assert.ok(!source.includes('$ad_source$'));assert.equal((source.match(/^begin;$/gmi)||[]).length,1);assert.equal((source.match(/^commit;$/gmi)||[]).length,1);return {file,version,name,source,sha256:hash(source)};});
const versions=migrations.map(m=>`'${m.version}'`).join(',');
const batch="BEGIN;\nSET LOCAL lock_timeout='5s';\nSET LOCAL statement_timeout='30s';\n"+migrations.map(m=>m.source.replace(/^begin;$/gmi,'').replace(/^commit;$/gmi,'')+`\nINSERT INTO supabase_migrations.schema_migrations(version,name,statements) VALUES('${m.version}','${m.name}',ARRAY[$ad_source$${m.source}$ad_source$]);`).join('\n')+"\nNOTIFY pgrst,'reload schema';\nCOMMIT;\n";
sql(`create database ${db} template ${r.localDatabase}`,'postgres');
try {
assert.equal(sql(`select count(*) from supabase_migrations.schema_migrations where version in (${versions})`),'0');
const fingerprint=fs.readFileSync(r.privateRoot+'/fingerprints.sql','utf8').replace('from supabase_migrations.schema_migrations t',`from (select * from supabase_migrations.schema_migrations where version not in (${versions})) t`);
const before=sql(fingerprint);sql(batch);assert.equal(sql(fingerprint),before);
for(const m of migrations){const actual=JSON.parse(sql(`select jsonb_build_object('name',name,'source',statements[1]) from supabase_migrations.schema_migrations where version='${m.version}'`));assert.equal(actual.name,m.name);assert.equal(actual.source,m.source);}
fs.writeFileSync(r.privateRoot+'/admission-release-batch.sql',batch);
const receipt={at:new Date().toISOString(),status:'PASS',project:r.project,privateRoot:r.privateRoot,batchHash:hash(batch),migrations:migrations.map(({source,...m})=>m),historyVerified:true,existingDataUnchanged:true,hostedMutations:false};
fs.writeFileSync('artifacts/admission-release-batch.json',JSON.stringify(receipt,null,2)+'\n');console.log('PASS: exact eight-migration transaction and history; preexisting table fingerprints unchanged. No hosted mutations.');
}finally{sql(`drop database ${db}`,'postgres');}
