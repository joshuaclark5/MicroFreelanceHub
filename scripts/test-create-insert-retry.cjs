const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const compile = s => ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const helpers={};vm.runInNewContext(compile(fs.readFileSync('app/lib/agreementInsertRetry.ts','utf8')),{exports:helpers,crypto:require('node:crypto')});
const source=fs.readFileSync('app/create/page.tsx','utf8');
const handler=source.slice(source.indexOf('  const handleSubmit ='),source.indexOf('  const renderHeader ='));
function fixture(){
 const state={rows:[],writes:0,offline:false,lost:true,alerts:[],routes:[],quota:false};const cache=new Map();
 const c={...helpers,crypto:require('node:crypto'),paymentType:'none',includeFee:false,hasUnverifiedCardSurcharge:()=>false,loading:false,saveInFlight:{current:false},trackAgreementEvent:()=>{},setLoading:()=>{},lineItems:[],financials:{subtotal:0,grandTotal:0,depositAmount:0},context:null,mounted:{current:true},setLoadingMessage:()=>{},isPro:false,projectCount:2,sessionStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)},formData:{clientName:'Synthetic',clientEmail:'synthetic@example.invalid',projectTitle:'Original',deliverables:'Original scope'},dunningEnabled:false,isSplit:false,depositType:'fixed',paymentTerms:'On completion',splitCount:2,splitFrequency:'monthly',skipDraftSave:{current:false},clearAgreementDraft:()=>{},router:{push:p=>state.routes.push(p)},setShowPricingModal:()=>{state.quota=true},alert:m=>state.alerts.push(m)};
 c.supabase={auth:{getUser:async()=>({data:{user:{id:'owner'}}})},from(){let filters={},payload;return {select(){return this},eq(k,v){filters[k]=v;return this},async maybeSingle(){if(state.offline)return {error:Error('offline')};return {data:state.rows.find(r=>r.id===filters.id&&r.user_id===filters.user_id)||null}},insert(p){payload=p;return this},async single(){state.writes++;state.rows.push(payload);if(state.lost){state.offline=true;throw Error('response lost')}return {data:payload}}}}};
 vm.createContext(c);vm.runInContext(compile(handler+'\nglobalThis.submit=handleSubmit;'),c);return {c,state,cache};
}
(async()=>{
 const {c,state,cache}=fixture();const event={preventDefault(){}};
 await Promise.all([c.submit(event),c.submit(event)]);assert.equal(state.writes,1);assert.equal(state.alerts.length,1);assert.equal(cache.size,1);assert.equal(c.saveInFlight.current,false);
 state.offline=false;c.projectCount=3;c.formData.projectTitle='Changed after uncertainty';await c.submit(event);
 assert.equal(state.writes,1);assert.equal(state.rows[0].title,'Original');assert.equal(state.quota,false);assert.equal(state.routes[0],'/dashboard');assert.equal(cache.size,0);
 const denied=fixture();denied.c.projectCount=3;await denied.c.submit(event);assert.equal(denied.state.writes,0);assert.equal(denied.state.quota,true);
 const storage=fixture();storage.c.sessionStorage.setItem=()=>{throw Error('storage denied')};await storage.c.submit(event);assert.equal(storage.state.writes,0);assert.equal(storage.c.saveInFlight.current,false);
 const auth=fixture();auth.c.supabase.auth.getUser=async()=>{throw Error('auth transport')};await auth.c.submit(event);assert.equal(auth.state.writes,0);assert.equal(auth.c.saveInFlight.current,false);
 console.log('PASS actual create handler: overlapping submit guarded; uncertain committed save retained; original payload recovered at quota; no duplicate insert; storage/auth failures release lock; new quota blocks insertion. Mocked transport only.');
})().catch(e=>{console.error(e);process.exitCode=1});
