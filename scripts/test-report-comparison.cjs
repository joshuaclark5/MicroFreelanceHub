const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const deps='C:/Users/joshu/mfh-archive-release-20261225/node_modules/';
const ts=require(deps+'typescript'),root=path.resolve(__dirname,'..');
function load(file,mocks={},extra={}){
 const exports={};const result=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2017,jsx:ts.JsxEmit.ReactJSX}});
 assert.equal((result.diagnostics||[]).filter(x=>x.category===1).length,0);
 vm.runInNewContext(result.outputText,{exports,URLSearchParams,Date,Response,require:n=>{assert.ok(n in mocks,n);return mocks[n];},...extra});return exports;
}
const lib=load('app/lib/workspaceReports.ts'),cmp=load('app/lib/reportComparison.ts',{'./workspaceReports':lib});
const range={from:'2024-03-01',to:'2024-03-15'};
const plain=x=>JSON.parse(JSON.stringify(x));
let checks=0;async function test(name,fn){await fn();checks++;console.log('PASS '+name);}
const row=(id,extra={})=>({id:String(id).padStart(8,'0'),date:'2024-03-01',currency:'USD',status:'issued',billable:null,amountMinor:'100',seconds:null,label:'Synthetic',projectId:null,...extra});
function source(patches=[],pageSize=1){
 let calls=[];const all=[row(1),row(2),row(3)];
 const request=async(url,opts)=>{const p=new URL('http://local'+url).searchParams;calls.push({p,opts});const records=all.filter(r=>r.id>(p.get('after')||''));const page=records.slice(0,pageSize),i=calls.length-1;
 const body={actorId:'actor-a',kind:'invoices',...range,records:page,count:records.length,proven:true,complete:records.length===page.length,nextCursor:records.length===page.length?null:page.at(-1).id,readAt:'2024-04-01T00:00:00Z',consistency:'Current state, not a snapshot',...patches[i]};
 return {ok:true,json:async()=>body};};return {calls,request};
}
(async()=>{
await test('UTC inclusive same-length, leap day, calendar year boundary and supported limits',()=>{
 assert.deepEqual(plain(cmp.comparisonRange(range,'same-length','custom')),{from:'2024-02-15',to:'2024-02-29'});
 assert.deepEqual(plain(cmp.comparisonRange(range,'calendar','month')),{from:'2024-02-01',to:'2024-02-29'});
 assert.deepEqual(plain(cmp.comparisonRange({from:'2025-01-01',to:'2025-01-31'},'calendar','previous-month')),{from:'2024-12-01',to:'2024-12-31'});
 assert.equal(cmp.comparisonRange(range,'none','custom'),null);
 for(const period of ['custom','30-days'])assert.throws(()=>cmp.comparisonRange(range,'calendar',period));
 assert.throws(()=>cmp.comparisonRange({from:'2000-01-01',to:'2000-01-02'},'same-length','custom'));
 assert.throws(()=>cmp.comparisonRange({from:'2024-02-30',to:'2024-03-01'},'same-length','custom'));
});
await test('exact currency/status/billability, prior-only, zero baseline, large money, excluded timers',()=>{
 const now=[row(1,{amountMinor:'90071992547409931'}),row(2,{currency:'CAD'}),row(3,{status:'draft'})];
 const prior=[row(4,{amountMinor:'90071992547409931'}),row(5,{currency:'JPY'})];
 const before=JSON.stringify([now,prior]),groups=cmp.compareReports(now,prior,'invoices');
 assert.equal(groups.length,4);assert.equal(groups.find(g=>g.currency==='USD'&&g.status==='issued').change,'0.00%');
 assert.equal(groups.find(g=>g.currency==='CAD').change,'No baseline');assert.equal(groups.find(g=>g.currency==='JPY').change,'-100.00%');
 assert.equal(JSON.stringify([now,prior]),before);
 const times=[row(1,{status:'self_approved',billable:true,amountMinor:null,seconds:3600}),row(2,{status:'self_approved',billable:false,amountMinor:null,seconds:1800}),row(3,{status:'running',billable:true,amountMinor:null,seconds:null})];
 const t=cmp.compareReports(times,[],'time');assert.equal(t.length,2);assert.ok(t.every(g=>g.change==='No baseline'));
 assert.equal(cmp.compareReports([row(1,{amountMinor:'2'})],[row(2,{amountMinor:'3'})],'invoices')[0].change,'-33.33%');
});
await test('complete independent keyset pagination pins actor and uses GET no-store',async()=>{
 const f=source();const result=await cmp.readComparisonPeriod('invoices',range,null,f.request,()=>true);assert.equal(result.total,3);assert.equal(result.rows.length,3);assert.equal(f.calls.length,3);
 assert.ok(f.calls.every(c=>c.opts.method==='GET'&&c.opts.cache==='no-store'));assert.equal(f.calls[1].p.get('expectedActorId'),'actor-a');assert.equal(f.calls[1].p.get('after'),'00000001');
});
await test('unknown/incomplete/drifting counts, duplicates, actors, period drift and cursors fail closed',async()=>{
 const failures=[[{count:null}],[{count:-1}],[{proven:false}],[{count:0}],[{complete:true}],[{nextCursor:null}],[{records:[],count:3}],[{}, {count:3}],[{}, {records:[row(1)]}],[{}, {actorId:'other'}],[{from:'2024-02-01'}],[{kind:'time'}],[{readAt:'bad'}],[{}, {readAt:'2024-03-01T00:00:00Z'}]];
 for(const patches of failures){const f=source(patches);await assert.rejects(()=>cmp.readComparisonPeriod('invoices',range,'actor-a',f.request,()=>true));}
});
await test('failed and superseded loads release no comparison; bounded reads',async()=>{
 await assert.rejects(()=>cmp.readComparisonPeriod('invoices',range,null,async()=>({ok:false,json:async()=>({error:'failure'})}),()=>true),/failure/);
 let active=true;const f=source();await assert.rejects(()=>cmp.readComparisonPeriod('invoices',range,null,async(...args)=>{const r=await f.request(...args);active=false;return r;},()=>active),/Stale/);
 let n=0;await assert.rejects(()=>cmp.readComparisonPeriod('invoices',range,null,async()=>{n++;return {ok:true,json:async()=>({actorId:'actor-a',kind:'invoices',...range,records:[row(n)],count:102-n,proven:true,complete:false,nextCursor:row(n).id,readAt:'2024-04-01T00:00:00Z',consistency:'Current'})};},()=>true),/100-page/);assert.equal(n,100);
});
await test('actual component controls reset calendar on custom/rolling ranges and hide stale results',async()=>{
 const state=[],refs=[],effects=[];let si=0,ri=0,tree;
 const jsx=(type,props)=>({type,props:props||{}});
 const react={useState:init=>{const i=si++;if(!(i in state))state[i]=init;return [state[i],v=>state[i]=typeof v==='function'?v(state[i]):v];},useRef:init=>{const i=ri++;return refs[i]||(refs[i]={current:init});},useEffect:fn=>effects.push(fn)};
 const component=load('app/components/workspace-reports/ReportsWorkspace.tsx',{'react':react,'react/jsx-runtime':{jsx,jsxs:jsx},'next/link':{default:'a'},'../../lib/workspaceReports':lib,'../../lib/reportComparison':cmp,'./reports.css':{},'../WorkspaceNav':{default:'nav'},'../workspace-editorial.css':{}},{fetch:async()=>{throw Error('test fetch not configured');}}).default;
 const render=()=>{si=ri=0;tree=component();return tree;};
 function nodes(n,out=[]){if(!n||typeof n!=='object')return out;if(Array.isArray(n)){n.forEach(x=>nodes(x,out));return out;}out.push(n);nodes(n.props?.children,out);return out;}
 const find=predicate=>nodes(tree).find(predicate),text=n=>typeof n==='string'?n:Array.isArray(n)?n.map(text).join(''):n&&typeof n==='object'?text(n.props?.children):'';
 render();effects[0]();render();
 const select=()=>find(n=>n.type==='select'&&n.props.children.some?.(c=>c.props?.value==='calendar'));
 assert.equal(select().props.value,'none');select().props.onChange({target:{value:'calendar'}});render();
 assert.ok(text(tree).includes('Comparison period:'));
 find(n=>n.type==='input'&&n.props.type==='date').props.onChange({target:{value:'2024-03-02'}});render();
 assert.equal(select().props.value,'none');assert.equal(find(n=>n.type==='option'&&n.props.value==='calendar').props.disabled,true);
 find(n=>n.type==='button'&&text(n)==='This month').props.onClick();render();assert.equal(find(n=>n.type==='option'&&n.props.value==='calendar').props.disabled,false);
 select().props.onChange({target:{value:'calendar'}});render();find(n=>n.type==='button'&&text(n)==='Last 30 days').props.onClick();render();
 assert.equal(select().props.value,'none');assert.equal(find(n=>n.type==='option'&&n.props.value==='calendar').props.disabled,true);
 // Seed a prior result from a different request. It must never display under the new dates.
 state[3]={proven:true,complete:true,readAt:'2024-04-01T00:00:00Z',consistency:'Current',nextCursor:null};state[4]=[row(1)];state[5]=1;state[6]=false;state[10]='old-key';state[12]='same-length';state[13]=[row(1)];render();
 assert.ok(!find(n=>n.type==='section'&&n.props['aria-labelledby']==='comparison-title'));
 state[1]='2026-11-22';state[2]='2026-11-01';for(const mode of ['none','same-length','calendar']){state[12]=mode;render();const alerts=nodes(tree).filter(n=>n.props?.role==='alert');assert.equal(alerts.length,1,'Exactly one invalid-date alert: '+mode);assert.match(text(alerts[0]),/End date/);assert.ok(!find(n=>n.type==='section'&&n.props['aria-labelledby']==='comparison-title'));}
});
assert.match(fs.readFileSync(path.join(root,'app/components/workspace-reports/ReportsWorkspace.tsx'),'utf8'),/comparisonError&&!dateError&&/, 'Date validation must have only one visible error');
console.log('PASS '+checks+' comparison test groups; actual TS/TSX source, synthetic data only.');
})().catch(e=>{console.error(e);process.exitCode=1;});
