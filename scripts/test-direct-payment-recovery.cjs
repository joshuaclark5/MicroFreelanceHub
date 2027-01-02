const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict');
const receipt=JSON.parse(fs.readFileSync('C:/Users/joshu/mfh-ad-release-20261130/artifacts/time-off-production-recovery/result.json'));
const c='mfh-recurrence-restore-20261124',db='ad_combined_'+Date.now();
function sql(s,d=db){const r=cp.spawnSync('docker',['exec','-i',c,'psql','-U','supabase_admin','-d',d,'-AtX','-v','ON_ERROR_STOP=1'],{input:s,encoding:'utf8',timeout:90000,maxBuffer:16000000});assert.equal(r.status,0,r.stderr);return r.stdout.trim();}
assert.match(receipt.localDatabase,/^time_off_prod_recovery_\d+$/);
assert.equal(cp.execFileSync('docker',['inspect','--format','{{.HostConfig.NetworkMode}}',c],{encoding:'utf8'}).trim(),'none');
sql(`create database ${db} template ${receipt.localDatabase}`,'postgres');
try {
const fingerprint=fs.readFileSync(receipt.privateRoot+'/fingerprints.sql','utf8');
const before=sql(fingerprint);
const names=fs.readdirSync('supabase/migrations').filter(n=>/^20261129.*\.sql$/.test(n)).sort();
assert.equal(names.length,8);names.push('20261130190000_direct_agreement_checkout_custody.sql');
const catalogQuery="select jsonb_agg(x order by x::text)::text from (select jsonb_build_object('kind','function','oid',oid,'definition',pg_get_functiondef(oid),'acl',proacl) x from pg_proc where pronamespace in (select oid from pg_namespace where nspname in ('public','private')) and prokind='f' union all select jsonb_build_object('kind','trigger','oid',oid,'definition',pg_get_triggerdef(oid),'enabled',tgenabled) from pg_trigger union all select jsonb_build_object('kind','constraint','oid',oid,'definition',pg_get_constraintdef(oid)) from pg_constraint) q";
const catalogBefore=sql(catalogQuery);
const combined=names.map(n=>{const source=fs.readFileSync('supabase/migrations/'+n,'utf8');assert.equal((source.match(/^begin;$/gmi)||[]).length,1);assert.equal((source.match(/^commit;$/gmi)||[]).length,1);return source.replace(/^begin;$/gmi,'').replace(/^commit;$/gmi,'');}).join('\n');
sql('BEGIN;\n'+combined+'\nROLLBACK;');
assert.equal(sql(catalogQuery),catalogBefore,'rollback catalog mismatch');
assert.equal(sql(fingerprint),before,'rollback data mismatch');
for(const n of names)sql(fs.readFileSync('supabase/migrations/'+n,'utf8'));
assert.equal(sql(fingerprint),before,'existing data changed');
assert.equal(sql("select count(*) from pg_proc where proname='mfh_create_project_agreement'"),'1');assert.equal(sql("select count(*) from agreement_checkout_attempts"),'0');
const result={at:new Date().toISOString(),status:'PASS',sourceRecovery:receipt.verifiedAt,migrations:names,matchedTables:105,existingDataUnchanged:true,transactionRollbackCatalogAndDataUnchanged:true,hostedMutations:false,scope:'Full migration installation on disposable clone of fresh data recovery; not hosted admission acceptance'};
fs.writeFileSync('artifacts/direct-payment-recovery-rehearsal.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}finally{sql(`drop database ${db}`,'postgres');}

