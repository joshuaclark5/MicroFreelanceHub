const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const exportsObject = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/lib/agreementInsertRetry.ts','utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText, {exports:exportsObject,crypto:require('node:crypto')});
const {pendingAgreementInsert,confirmAgreementInsert}=exportsObject;
const items=new Map();const storage={getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v)};
const p=pendingAgreementInsert(storage,'copy','owner',{title:'Original contents'});
assert.equal(pendingAgreementInsert(storage,'copy','owner',{title:'Changed'}).id,p.id);
assert.equal(pendingAgreementInsert(storage,'copy','owner',{title:'Changed'}).title,'Original contents');
assert.throws(()=>pendingAgreementInsert(storage,'copy','other',{}));
assert.throws(()=>pendingAgreementInsert({getItem:()=>null,setItem:()=>{throw Error('storage denied')}},'copy','owner',{}));
let rows=[],inserts=0,mode='lost';
const db={from(table){assert.equal(table,'sow_documents');let filters={},writing=false,value;return {select(){return this},eq(k,v){filters[k]=v;return this},async maybeSingle(){return {data:rows.find(r=>r.id===filters.id&&r.user_id===filters.user_id)||null,error:null}},insert(v){writing=true;value=v;return this},async single(){assert.ok(writing);inserts++;if(mode==='quota')return {data:null,error:{code:'23514'}};rows.push(value);if(mode==='lost')throw Error('response lost');return {data:value,error:null}}}}};
(async()=>{
 assert.equal((await confirmAgreementInsert(db,p)).id,p.id);assert.equal(inserts,1);
 assert.equal((await confirmAgreementInsert(db,p,false)).id,p.id);assert.equal(inserts,1);
 rows=[{...p,user_id:'other'}];mode='quota';
 await assert.rejects(()=>confirmAgreementInsert(db,p));assert.equal(inserts,2);
 await assert.rejects(()=>confirmAgreementInsert(db,p,false));assert.equal(inserts,2);
 rows=[];mode='ok';assert.equal((await confirmAgreementInsert(db,p)).id,p.id);assert.equal(inserts,3);
 const scoped=pendingAgreementInsert(storage,'project','owner',{title:'Original project',_project_id:'project',_client_id:'client'});
 let rpcCalls=0, rpcSaved;
 const rpcDb={from(){throw Error('Project save must not use separate writes or lookup')},async rpc(name,args){
  assert.equal(name,'mfh_create_project_agreement');assert.equal(args.p_project,'project');assert.equal(args.p_client,'client');
  assert.equal(args.p_document._project_id,undefined);rpcCalls++;
  if(!rpcSaved){rpcSaved=args.p_document;throw Error('lost response after commit')}
  return {data:rpcSaved};
 }};
 await assert.rejects(()=>confirmAgreementInsert(rpcDb,scoped));
 const replay=pendingAgreementInsert(storage,'project','owner',{title:'Changed',_project_id:'project',_client_id:'client'});
 assert.equal((await confirmAgreementInsert(rpcDb,replay,false)).title,'Original project');assert.equal(rpcCalls,2);
 assert.throws(()=>pendingAgreementInsert(storage,'project','owner',{_project_id:'other',_client_id:'client'}));
 pendingAgreementInsert(storage,'legacy-project','owner',{title:'Legacy pending'});
 assert.equal(pendingAgreementInsert(storage,'legacy-project','owner',{_project_id:'project',_client_id:'client'})._project_id,'project');
 console.log('PASS project RPC only, retained scope, lost-response recovery at cached quota, original payload, changed-context refusal and legacy pending adoption');
 console.log('PASS: persisted identity and original payload, owner isolation, storage failure, lost-response recovery, quota replay, no overwrite, quota denial, normal insert');
})().catch(e=>{console.error(e);process.exitCode=1});

