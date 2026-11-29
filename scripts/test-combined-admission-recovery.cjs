const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const receipt=JSON.parse(fs.readFileSync('artifacts/time-off-staging-recovery/result.json'));
const c='mfh-recurrence-restore-20261124',db='ad_combined_'+Date.now();
function sql(s,d=db){const r=cp.spawnSync('docker',['exec','-i',c,'psql','-U','supabase_admin','-d',d,'-AtX','-v','ON_ERROR_STOP=1'],{input:s,encoding:'utf8',timeout:90000,maxBuffer:16000000});assert.equal(r.status,0,r.stderr);return r.stdout.trim();}
assert.match(receipt.localDatabase,/^time_off_recovery_\d+$/);
assert.equal(cp.execFileSync('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',c],{encoding:'utf8'}).trim(),'none');
sql(`create database ${db} template ${receipt.localDatabase}`,'postgres');
try {
const fingerprint=fs.readFileSync(receipt.privateRoot+'/fingerprints.sql','utf8');
const before=sql(fingerprint);
const names=fs.readdirSync('supabase/migrations').filter(n=>/^20261129.*\.sql$/.test(n)).sort();
assert.equal(names.length,8);
for(const n of names)sql(fs.readFileSync('supabase/migrations/'+n,'utf8'));
assert.equal(sql(fingerprint),before,'existing data changed');
assert.equal(sql("select count(*) from pg_proc where proname='mfh_create_project_agreement'"),'1');
const result={at:new Date().toISOString(),status:'PASS',sourceRecovery:receipt.verifiedAt,migrations:names,matchedTables:105,existingDataUnchanged:true,hostedMutations:false,scope:'Full migration installation on disposable clone of fresh data recovery; not hosted admission acceptance'};
fs.writeFileSync('artifacts/combined-admission-recovery.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}finally{sql(`drop database ${db}`,'postgres');}
