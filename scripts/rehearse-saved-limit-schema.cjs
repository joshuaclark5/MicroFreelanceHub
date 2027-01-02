// Read-only hosted export is restored locally; no hosted mutations or customer rows.
const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict'),crypto=require('crypto');
const container='mfh-recurrence-restore-20261124',database='saved_limit_schema_'+Date.now();
const schemaPath='C:/Users/joshu/mfh-private-backups/saved-limit-staging-schema-20261129.sql';
const privateRoot='C:/Users/joshu/mfh-private-backups/'+database;fs.mkdirSync(privateRoot);
function run(args,input,label){const r=cp.spawnSync('docker',args,{input,encoding:'utf8',maxBuffer:32*1024*1024,timeout:180000,windowsHide:true});fs.writeFileSync(privateRoot+'/'+label+'.log',(r.stdout||'')+(r.stderr||''));assert.equal(r.status,0,label+' failed; inspect private log');return r.stdout.trim();}
assert.equal(run(['inspect','--format','{{.HostConfig.NetworkMode}} {{json .HostConfig.PortBindings}}',container],undefined,'isolation'),'none {}');
run(['exec',container,'createdb','-U','supabase_admin','-O','postgres',database],undefined,'create');
const sql=(s,label)=>run(['exec','-i',container,'psql','-U','supabase_admin','-d',database,'-At','-v','ON_ERROR_STOP=1'],s,label);
sql(fs.readFileSync('C:/Users/joshu/mfh-private-backups/production-restore-prerequisites-20261121.sql','utf8'),'prerequisites');
const schema=fs.readFileSync(schemaPath);sql(schema,'schema');
const snapshot=`select jsonb_agg(x order by x.name)::text from (select tgname name,pg_get_triggerdef(oid) definition,pg_get_functiondef(tgfoid) function from pg_trigger where tgrelid='public.sow_documents'::regclass and not tgisinternal) x;`;
const before=sql(snapshot,'before');
assert.equal(JSON.parse(before).length,2);
sql(fs.readFileSync('supabase/migrations/20261129020000_saved_agreement_limit.sql','utf8'),'migration');
const after=JSON.parse(sql(snapshot,'after'));
assert.deepEqual(after.filter(x=>x.name!=='guard_saved_agreement_limit'),JSON.parse(before));
assert.deepEqual(after.map(x=>x.name),['guard_agreement_verified_fields','guard_saved_agreement_limit','guard_signed_agreement_history']);
sql('begin;drop trigger guard_saved_agreement_limit on public.sow_documents;drop function public.guard_saved_agreement_limit();commit;','rollback');
assert.equal(sql(snapshot,'rolled-back'),before);
const result={at:new Date().toISOString(),status:'PASS',sourceProject:'lfzaivnvoyvdmvvijnoq',schemaSha256:crypto.createHash('sha256').update(schema).digest('hex'),localDatabase:database,scope:'Fresh full public/auth staging schema restored into network-isolated PostgreSQL; schema compatibility and exact trigger rollback only',checks:['schema restore','candidate migration installs','existing verified-field and signed-history definitions unchanged','trigger order verified','rollback restores original triggers/functions'],hostedMutations:false,customerRowsExported:false,dataRestoreVerified:false,hostedConcurrencyVerified:false};
fs.writeFileSync('artifacts/saved-limit-schema-rehearsal.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
