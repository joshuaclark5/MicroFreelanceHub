'use strict';
// Durable actual-source unit test. No network, browser, database, source writes or credentials.
// Integrated: node scripts/test-crm-recovery.cjs
// Proposal: node test-crm-recovery.cjs --repo ROOT --source CANDIDATE
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createRequire}=require('node:module'),{createHash}=require('node:crypto');
const argv=process.argv.slice(2),arg=k=>argv.includes(k)?argv[argv.indexOf(k)+1]:null;
const root=path.resolve(arg('--repo')||path.join(__dirname,'..'));
const target=arg('--source')||path.join(root,'app/components/workspace-crm/CrmWorkspace.tsx');
const bytes=fs.readFileSync(target),source=bytes.toString('utf8'),hash=b=>createHash('sha256').update(b).digest('hex');
const req=createRequire(path.join(root,'package.json')),ts=req('typescript');
const startedUTC=new Date().toISOString(),results=[];
function evaluate(src,name,deps={},globals={}){
 const compiled=ts.transpileModule(src,{fileName:name,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
 assert.equal((compiled.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,name+' parses');
 const module={exports:{}};
 vm.runInNewContext(compiled.outputText,{module,exports:module.exports,require:n=>{assert.ok(Object.hasOwn(deps,n),'unexpected dependency '+n);return deps[n];},URL,URLSearchParams,console,...globals},{filename:name});
 return module.exports;
}
const list=evaluate(fs.readFileSync(path.join(root,'app/lib/workspaceListState.ts'),'utf8'),'workspaceListState.ts');
const crm=evaluate(fs.readFileSync(path.join(root,'app/lib/workspaceCrm.ts'),'utf8'),'workspaceCrm.ts');
const A='11111111-1111-4111-8111-111111111111',C='22222222-2222-4222-8222-222222222222';
const row={id:C,client_id:C,title:'Synthetic opportunity',stage:'lead',amount_minor:10000,currency:'USD',expected_close:'2027-02-01',follow_up:null,reason:'',version:1};
const empty={actorId:A,records:[],clients:[{id:C,name:'Synthetic client'}],clientsTruncated:false,next:null};
const full={...empty,records:[row]};
const response=(data=empty,status=200)=>({ok:status<400,status,json:async()=>data});
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
function text(n){if(n==null||typeof n==='boolean')return '';if(Array.isArray(n))return n.map(text).join('');if(typeof n!=='object')return String(n);return text(n.props?.children);}
function nodes(n){if(n==null||typeof n!=='object')return [];if(Array.isArray(n))return n.flatMap(nodes);return [n,...nodes(n.props?.children)];}
function harness(url='https://fixture.invalid/workspace/crm'){
 let location=new URL(url),index=0,slots=[],effects=[],tree,focus=0;
 const requests=[],history=[];
 const hooks={
 useState(initial){const i=index++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v;}];},
 useRef(initial){const i=index++;if(!(i in slots))slots[i]={current:initial};return slots[i];},
 useEffect(fn,deps){const i=index++,old=slots[i];if(!old||deps.some((v,j)=>v!==old.deps[j])){old?.cleanup?.();slots[i]={deps};effects.push(()=>{slots[i].cleanup=fn();});}}
 };
 const jsx={jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
 const component=evaluate(source,'CrmWorkspace.tsx',{
 react:hooks,'react/jsx-runtime':jsx,'next/link':{__esModule:true,default:'a'},'next/navigation':{useSearchParams:()=>new URLSearchParams(location.search)},
 '../../lib/workspaceListState':list,'../../lib/workspaceCrm':crm,'../../lib/connectedWorkspace':{validId:v=>/^[0-9a-f-]{36}$/.test(v)},
 '../WorkspaceNav':{__esModule:true,default:'nav'},'./crm.css':{}
 },{
 window:{get location(){return location;},history:{replaceState(_a,_b,u){history.push(u);location=new URL(u,location);}}},
 crypto:{randomUUID:()=> '33333333-3333-4333-8333-333333333333'},
 fetch:(url,options)=>{const d=deferred();requests.push({url,options,...d});return d.promise;}
 });
 function render(){index=0;tree=component.default();for(const n of nodes(tree))if(n.props?.ref)n.props.ref.current={focus(){focus++;}};}
 async function settle(){for(let i=0;i<10;i++){render();for(const f of effects.splice(0))f();await Promise.resolve();}render();}
 function button(label){const b=nodes(tree).find(n=>n.type==='button'&&text(n)===label);assert.ok(b,'button '+label);return b;}
 function field(label){const parent=nodes(tree).find(n=>n.type==='label'&&text(n).startsWith(label));assert.ok(parent,'field '+label);return nodes(parent).find(n=>['input','select','textarea'].includes(n.type));}
 return {requests,history,render,settle,button,field,text:()=>text(tree),nodes:()=>nodes(tree),get focus(){return focus;},get location(){return location;},
 edit(label,value){field(label).props.onChange({target:{value}});render();},
 click(label){const b=button(label);assert.ok(!b.props.disabled,label+' enabled');b.props.onClick();render();},
 navigate(url){location=new URL(url,location);},
 submit(){nodes(tree).find(n=>n.type==='form').props.onSubmit({preventDefault(){}});render();},
 async finish(data=empty,status=200){requests.at(-1).resolve(response(data,status));await settle();},
 async fail(message='Synthetic load failure'){requests.at(-1).reject(Error(message));await settle();}};
}
async function ready(url,data=empty){const h=harness(url);await h.settle();await h.finish(data);return h;}
async function test(name,fn){try{await fn();results.push({name,status:'PASS'});console.log('PASS '+name);}catch(e){results.push({name,status:'FAIL',error:e.stack});console.error('FAIL '+name+' '+e.stack);}}
function noEmpty(h){assert.ok(!h.nodes().some(n=>n.props?.className==='crm-empty'));assert.doesNotMatch(h.text(),/No opportunities yet|No results/);}
(async()=>{
 await test('first-account empty: exact heading and Add opportunity focuses form without POST',async()=>{
  for(const clients of [[],empty.clients]){const h=await ready(undefined,{...empty,clients});assert.match(h.text(),/No opportunities yet/);h.click('Add opportunity');assert.equal(h.focus,1);assert.equal(h.requests.length,1);
   if(!clients.length)assert.match(h.text(),/Add a saved client first/);}
 });
 await test('applied search and stage empty: No results and Clear filters, not first-account empty',async()=>{
  for(const q of ['q=missing','stage=won','q=missing&stage=proposal']){const h=await ready('https://fixture.invalid/workspace/crm?'+q);assert.match(h.text(),/No results/);assert.doesNotMatch(h.text(),/No opportunities yet/);h.button('Clear filters');}
 });
 await test('unapplied filter typing does not misclassify genuine empty',async()=>{const h=await ready();h.edit('Search title','not applied');assert.match(h.text(),/No opportunities yet/);assert.doesNotMatch(h.text(),/No results/);});
 await test('invalid stage ignored for empty classification',async()=>{const h=await ready('https://fixture.invalid/workspace/crm?stage=invalid');assert.match(h.text(),/No opportunities yet/);});
 await test('Clear filters removes applied q/stage/cursor together, preserves unrelated URL and draft',async()=>{
  const h=await ready('https://fixture.invalid/workspace/crm?q=missing&stage=won&after=cursor&keep=1#saved');h.edit('Opportunity title','Keep draft');h.click('Clear filters');await h.settle();
  assert.equal(h.location.pathname+h.location.search+h.location.hash,'/workspace/crm?keep=1#saved');assert.equal(h.field('Opportunity title').props.value,'Keep draft');
  const p=new URL(h.requests.at(-1).url,'https://fixture.invalid').searchParams;for(const k of ['q','stage','after'])assert.equal(p.has(k),false);assert.equal(p.get('expectedActorId'),A);
  await h.finish();assert.match(h.text(),/No opportunities yet/);
 });
 await test('cursor empty has No results and retains first-page recovery with applied filters',async()=>{
  const h=await ready('https://fixture.invalid/workspace/crm?q=missing&stage=won&after=cursor');assert.match(h.text(),/No results/);h.click('Return to first page');await h.settle();assert.equal(h.location.search,'?q=missing&stage=won');await h.finish();h.button('Clear filters');
 });
 await test('initial loading, network failure, HTTP failure and JSON failure never show empty',async()=>{
  for(const mode of ['network','http','json']){const h=harness();await h.settle();noEmpty(h);assert.match(h.text(),/Loading saved opportunities/);
   if(mode==='network')await h.fail();else if(mode==='http')await h.finish({error:'Synthetic HTTP failure'},503);else {h.requests[0].resolve({ok:true,json:async()=>{throw Error('Synthetic JSON failure');}});await h.settle();}
   noEmpty(h);assert.match(h.text(),/Unable to load/);h.button('Retry');
  }
 });
 await test('Retry preserves applied filters/cursor, unsubmitted filters, all form/CSV drafts and URL',async()=>{
  const h=await ready('https://fixture.invalid/workspace/crm?q=applied&stage=won&after=cursor&keep=1#draft',full);
  const fields={'Opportunity title':'Draft','Saved client':C,'Stage':'proposal','Currency':'EUR','Opportunity amount':'125.50','Expected close':'2027-02-04','Next follow-up':'2027-02-09','Outcome reason':'Retain reason','Opportunity CSV':'Keep CSV','Search title':'Unsubmitted','Filter stage':'lead'};
  for(const [k,v] of Object.entries(fields))h.edit(k,v);
  const url=h.location.href;h.click('Reload saved opportunities');await h.fail();noEmpty(h);h.click('Retry');await h.settle();assert.match(h.text(),/Loading saved opportunities/);noEmpty(h);
  const p=new URL(h.requests.at(-1).url,'https://fixture.invalid').searchParams;assert.equal(p.get('q'),'applied');assert.equal(p.get('stage'),'won');assert.equal(p.get('after'),'cursor');assert.equal(p.get('expectedActorId'),A);
  for(const [k,v] of Object.entries(fields))assert.equal(h.field(k).props.value,v,k);
  assert.equal(h.location.href,url);assert.equal(h.history.length,0);await h.finish(full);assert.doesNotMatch(h.text(),/Unable to load/);
  for(const [k,v] of Object.entries(fields))assert.equal(h.field(k).props.value,v,k);
 });
 await test('failed fetch after saved empty data never leaks previous empty state',async()=>{const h=await ready();h.click('Reload saved opportunities');noEmpty(h);await h.fail();noEmpty(h);h.click('Retry');await h.finish();assert.match(h.text(),/No opportunities yet/);});
 await test('failed fetch after populated data does not display old cards as current results',async()=>{const h=await ready(undefined,full);h.click('Reload saved opportunities');await h.fail();noEmpty(h);assert.doesNotMatch(h.text(),/Synthetic opportunity/);});
 await test('save failure stays a mutation error, successful reload does not erase it',async()=>{
  const h=await ready(undefined,full);h.edit('Opportunity title','New draft');h.edit('Saved client',C);h.submit();assert.equal(h.requests.at(-1).options.method,'POST');await h.finish({error:'Synthetic mutation rejection'},400);
  assert.match(h.text(),/Synthetic mutation rejection/);assert.doesNotMatch(h.text(),/Unable to load/);assert.match(h.text(),/Synthetic opportunity/);
  h.click('Reload saved opportunities');await h.finish(full);assert.match(h.text(),/Synthetic mutation rejection/);assert.doesNotMatch(h.text(),/Unable to load/);
 });
 await test('list retry does not clear pending mutation recovery or its error',async()=>{
  const h=await ready(undefined,full);h.edit('Opportunity title','Keep uncertain draft');h.edit('Saved client',C);h.submit();await h.finish({error:'Synthetic uncertain save'},503);
  h.click('Reload saved opportunities');await h.fail();assert.match(h.text(),/Synthetic uncertain save/);h.button('Retry same operation');h.click('Retry');await h.finish(full);
  assert.match(h.text(),/Synthetic uncertain save/);h.button('Retry same operation');assert.equal(h.field('Opportunity title').props.value,'Keep uncertain draft');
 });
 await test('list retry preserves edit mode, selected timeline and unsaved note',async()=>{
  const h=await ready(undefined,full);h.click('Edit details');h.click('Notes & activity →');await h.finish({actorId:A,records:[],authorName:'Synthetic owner',truncated:false});h.edit('Private activity note','Keep note');
  h.click('Reload saved opportunities');await h.fail();h.click('Retry');await h.finish(full);assert.match(h.text(),/Edit opportunity/);assert.equal(h.field('Private activity note').props.value,'Keep note');assert.equal(h.field('Opportunity title').props.value,row.title);
 });
 await test('import preview survives list recovery',async()=>{
  const h=await ready();h.edit('Opportunity CSV','Synthetic CSV');h.click('Preview import');await h.finish({actorId:A,preview:{total:1,records:[{title:'Preview title',amountMinor:null,currency:'USD',stage:'lead'}],errors:[]}});
  assert.match(h.text(),/Review before importing/);h.click('Reload saved opportunities');await h.fail();h.click('Retry');await h.finish();assert.match(h.text(),/Review before importing/);assert.equal(h.field('Opportunity CSV').props.value,'Synthetic CSV');
 });
 for(const mode of ['fetch','json','success'])for(const pending of [false,true]){
  await test('stale '+mode+' cannot overwrite newer '+(pending?'pending':'successful')+' load',async()=>{
   const h=harness();await h.settle();const old=h.requests[0];let json;
   if(mode==='json'){json=deferred();old.resolve({ok:true,json:()=>json.promise});await h.settle();}
   h.navigate('?q=new');await h.settle();assert.equal(h.requests.length,2);
   if(!pending)await h.finish({...full,records:[{...row,title:'Latest record'}]});
   if(mode==='fetch')old.reject(Error('Stale failure'));else if(mode==='json')json.reject(Error('Stale JSON'));else old.resolve(response({...full,records:[{...row,title:'Stale record'}]}));
   await h.settle();assert.doesNotMatch(h.text(),/Stale failure|Stale JSON|Stale record|Unable to load/);
   if(pending){assert.match(h.text(),/Loading saved opportunities/);await h.finish(full);}else assert.match(h.text(),/Latest record/);
  });
 }
 await test('overlapping reload stale failure cannot erase latest successful load',async()=>{const h=harness();await h.settle();h.click('Reload saved opportunities');await h.finish(full);h.requests[0].reject(Error('Old failure'));await h.settle();assert.match(h.text(),/Synthetic opportunity/);assert.doesNotMatch(h.text(),/Unable to load|Old failure/);});
 await test('latest request failure remains visible after stale success',async()=>{const h=harness();await h.settle();h.navigate('?q=new');await h.settle();await h.fail('Latest failure');h.requests[0].resolve(response(full));await h.settle();assert.match(h.text(),/Unable to load/);assert.match(h.text(),/Latest failure/);noEmpty(h);});
 await test('actor mismatch remains blocked with original expected actor on Retry',async()=>{
  const h=await ready(undefined,full);h.edit('Opportunity title','Retained draft');h.click('Reload saved opportunities');await h.finish({...empty,actorId:C});assert.match(h.text(),/Account changed/);noEmpty(h);h.click('Retry');assert.equal(new URL(h.requests.at(-1).url,'https://fixture.invalid').searchParams.get('expectedActorId'),A);await h.finish(full);assert.equal(h.field('Opportunity title').props.value,'Retained draft');
 });
 await test('mutation authorization rejection remains nonempty and offers list recovery',async()=>{
  const h=await ready(undefined,full);h.edit('Opportunity title','Draft');h.edit('Saved client',C);h.submit();await h.finish({error:'Synthetic authorization rejection'},401);assert.match(h.text(),/Synthetic authorization rejection/);assert.match(h.text(),/Unable to load/);noEmpty(h);h.button('Retry');
 });
 await test('successful mutation followed by failed reload exposes Retry rather than empty or save failure',async()=>{
  const h=await ready(undefined,full);h.edit('Opportunity title','Save this');h.edit('Saved client',C);h.submit();await h.finish({actorId:A,record:row});
  assert.equal(h.requests.at(-1).options.method,undefined);await h.fail('Refresh after save failed');assert.match(h.text(),/Saved\. No message was sent/);assert.match(h.text(),/Unable to load/);noEmpty(h);
  h.click('Retry');await h.finish(full);assert.doesNotMatch(h.text(),/Unable to load/);
 });
 await test('activity failure is not a pipeline load failure',async()=>{
  const h=await ready(undefined,full);h.click('Notes & activity →');await h.finish({error:'Synthetic activity failure'},503);
  assert.match(h.text(),/Synthetic activity failure/);assert.doesNotMatch(h.text(),/Unable to load/);assert.ok(h.nodes().some(n=>n.props?.className==='crm-card'));
 });
 await test('preview failure is not a pipeline load failure',async()=>{
  const h=await ready(undefined,full);h.edit('Opportunity CSV','Synthetic invalid CSV');h.click('Preview import');await h.finish({error:'Synthetic preview failure'},400);
  assert.match(h.text(),/Synthetic preview failure/);assert.doesNotMatch(h.text(),/Unable to load/);assert.ok(h.nodes().some(n=>n.props?.className==='crm-card'));assert.equal(h.field('Opportunity CSV').props.value,'Synthetic invalid CSV');
 });
 await test('export failure is not a pipeline load failure',async()=>{
  const h=await ready(undefined,full);h.click('Export filtered opportunities');await h.finish({error:'Synthetic export failure'},503);
  assert.match(h.text(),/Synthetic export failure/);assert.doesNotMatch(h.text(),/Unable to load/);assert.ok(h.nodes().some(n=>n.props?.className==='crm-card'));
 });
 assert.equal(hash(fs.readFileSync(target)),hash(bytes),'source unchanged');
 const report={startedUTC,finishedUTC:new Date().toISOString(),source:target,sourceSHA256:hash(bytes),cases:results.length,passed:results.filter(x=>x.status==='PASS').length,failed:results.filter(x=>x.status==='FAIL').length,results,limitations:['Actual TSX and actual list/CRM libraries, mocked hooks and transport; no browser, server, database, build or deployment verification.']};
 if(arg('--report'))fs.writeFileSync(arg('--report'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));process.exitCode=report.failed?1:0;
})().catch(e=>{console.error(e);process.exitCode=2;});
