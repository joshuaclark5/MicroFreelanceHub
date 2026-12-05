const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,deps={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,{exports,require:n=>deps[n],crypto:require('node:crypto')});return exports;}
const helper=load('app/lib/agreementInsertRetry.ts');
const {importPendingAgreement:run}=load('app/lib/importPendingAgreement.ts',{'./agreementInsertRetry':helper});
let raw,rows=[],inserts=0,lookups=0,failRecovery=false,quota=false,newDraft=false;
const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v},removeItem:()=>{raw=null}};
const db={from(){let filters={},payload;return{select(){return this},eq(k,v){filters[k]=v;return this},async maybeSingle(){lookups++;if(failRecovery&&inserts) return {error:{code:'network'}};return{data:rows.find(r=>r.id===filters.id&&r.user_id===filters.user_id)||null}},insert(v){payload=v;return this},async single(){inserts++;if(quota)return{error:{code:'23514'}};rows.push(payload);if(newDraft)raw=JSON.stringify({title:'New draft'});throw Error('response lost')}}}};
const old={title:'Original',client_name:'Synthetic',line_items:[{quantity:2,amount:100}],tax_rate:10,deposit_amount:50};
(async()=>{
raw=JSON.stringify(old);failRecovery=true;
await assert.rejects(()=>run(storage,db,'owner'));
const retained=JSON.parse(raw);assert.ok(retained.import_id);assert.equal(retained.import_owner,'owner');assert.equal(rows[0].price,220);
const before=lookups;await assert.rejects(()=>run(storage,db,'other'));assert.equal(lookups,before);assert.equal(inserts,1);
failRecovery=false;quota=true;
assert.equal((await run(storage,db,'owner')).id,retained.import_id);assert.equal(inserts,1);assert.equal(raw,null);
raw=JSON.stringify(old);await assert.rejects(()=>run({...storage,setItem(){throw Error('storage denied')}},db,'owner'));assert.equal(inserts,1);
rows=[];quota=false;const id=require('node:crypto').randomUUID();raw=JSON.stringify({...old,version:2,id,price:123,client_data:{email:'synthetic@example.invalid'},payment_schedule_structured:{type:'fixed',depositAmount:30}});
const v2=await run(storage,db,'owner');assert.equal(v2.id,id);assert.equal(v2.price,123);assert.equal(v2.client_data.email,'synthetic@example.invalid');assert.equal(v2.payment_schedule_structured.depositAmount,30);assert.equal(raw,null);
newDraft=true;raw=JSON.stringify(old);await run(storage,db,'owner');assert.equal(JSON.parse(raw).title,'New draft');
console.log('PASS: legacy stable ID, persisted owner before requests, lost response/reload recovery at quota, cross-owner denial, fail-closed storage, original v2 identity/fields, newer draft retained. Mocked transport only.');
})().catch(e=>{console.error(e);process.exitCode=1});
