// Actual CrmWorkspace TSX + actual workspaceListState/workspaceCrm, proposed in memory.
// No repo edits, browsers, services, credentials, network, or production-test changes.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {createRequire}=require('module'),{spawnSync}=require('child_process'),{createHash}=require('crypto');
const root=process.env.CRM_REPO||path.resolve(__dirname,'..');
const req=createRequire(path.join(root,'package.json')),ts=req('typescript'),jsx=req('react/jsx-runtime');
const target=path.join(root,'app/components/workspace-crm/CrmWorkspace.tsx');
const original=fs.readFileSync(target),hash=b=>createHash('sha256').update(b).digest('hex');
const source=original.toString('utf8');
const results=[];
async function test(name,fn){await fn();results.push(name);console.log('PASS '+name);}
function compile(src,file){
 const result=ts.transpileModule(src,{fileName:file,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
 assert.deepEqual((result.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error),[]);
 return result.outputText;
}
function evaluate(src,file,dependencies={},globals={}){
 const module={exports:{}};
 vm.runInNewContext(compile(src,file),{module,exports:module.exports,require:n=>{
  if(Object.hasOwn(dependencies,n))return dependencies[n];throw Error('Unexpected dependency '+n);
 },URL,URLSearchParams,console,...globals},{filename:file});
 return module.exports;
}
const list=evaluate(fs.readFileSync(path.join(root,'app/lib/workspaceListState.ts'),'utf8'),'workspaceListState.ts');
const crm=evaluate(fs.readFileSync(path.join(root,'app/lib/workspaceCrm.ts'),'utf8'),'workspaceCrm.ts');
const A='11111111-1111-4111-8111-111111111111',C='22222222-2222-4222-8222-222222222222';
const empty={actorId:A,records:[],clients:[],clientsTruncated:false,next:null};
function harness({url='https://fixture.test/workspace/crm',data=empty,error=null}={}){
 let location=new URL(url),index=0,slots=[],effects=[],tree,focused=0;
 const requests=[],history=[],downloads=[];
 const hooks={
  useState(initial){const i=index++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v;}];},
  useRef(initial){const i=index++;if(!(i in slots))slots[i]={current:initial};return slots[i];},
  useEffect(fn,deps){const i=index++,old=slots[i];if(!old||deps.some((d,j)=>d!==old.deps[j])){old?.cleanup?.();slots[i]={deps};effects.push(()=>{slots[i].cleanup=fn();});}}
 };
 const window={get location(){return location;},history:{replaceState(_a,_b,url){history.push(url);location=new URL(url,location);}}};
 const component=evaluate(source,'CrmWorkspace.tsx',{
  react:hooks,'react/jsx-runtime':jsx,
  'next/link':{__esModule:true,default:'a'},
  'next/navigation':{useSearchParams:()=>new URLSearchParams(location.search)},
  '../../lib/workspaceListState':list,
  '../../lib/connectedWorkspace':{validId:v=>/^[0-9a-f-]{36}$/.test(v)},
  '../WorkspaceNav':{__esModule:true,default:'nav'},
  '../../lib/workspaceCrm':crm,'./crm.css':{}
 },{
  window,
  fetch:async(url,options)=>{requests.push({url,options});return {ok:!error,json:async()=>error?{error}:data,text:async()=>'title\r\nFixture\r\n'};},
  Blob,
  URL:class extends URL {static createObjectURL(){return 'blob:fixture';}static revokeObjectURL(){}},
  document:{createElement:()=>({click(){downloads.push(this.download);}})},
 });
 function render(){index=0;tree=component.default();for(const e of nodes(tree))if(e.ref)e.ref.current={focus(){focused++;}};return tree;}
 async function settle(){for(let n=0;n<6;n++){render();const pending=effects.splice(0);for(const fn of pending)fn();await Promise.resolve();await Promise.resolve();}render();}
 function nodes(value){if(value==null||typeof value==='boolean')return [];if(Array.isArray(value))return value.flatMap(nodes);if(typeof value!=='object')return [];return [value,...nodes(value.props?.children)];}
 function text(value){if(arguments.length===0)value=tree;if(value==null||typeof value==='boolean')return '';if(Array.isArray(value))return value.map(text).join('');if(typeof value!=='object')return String(value);return text(value.props?.children);}
 function find(type,label){const found=nodes(tree).find(e=>e.type===type&&text(e)===label);assert.ok(found,type+': '+label);return found;}
 function button(label){return find('button',label);}
 function input(label){const node=nodes(tree).find(e=>e.type==='label'&&text(e).startsWith(label));assert.ok(node,label);return nodes(node).find(e=>e.type==='input'||e.type==='select');}
 function emptyText(){const e=nodes(tree).find(e=>e.props?.className==='crm-empty');return e?text(e):null;}
 return {render,settle,text,button,input,emptyText,requests,history,downloads,nodes:()=>nodes(tree),get location(){return location;},get focused(){return focused;},setData(v){data=v;},setError(v){error=v;}};
}
(async()=>{
 await test('genuinely empty workspace offers saved-client prerequisite',async()=>{
  const h=harness();await h.settle();
  assert.match(h.emptyText(),/Your next chapter starts here/);assert.match(h.emptyText(),/Add a saved client first/);
  assert.ok(h.nodes().some(e=>e.type==='a'&&e.props.href==='/workspace/clients'&&h.text(e)==='Add a saved client →'));
  assert.ok(!h.nodes().some(e=>e.type==='button'&&h.text(e)==='Clear filters'));
 });
 await test('existing saved client offers focus action without creating records',async()=>{
  const h=harness({data:{...empty,clients:[{id:C,name:'Fixture client'}]}});await h.settle();
  h.button('Start an opportunity').props.onClick();assert.equal(h.focused,1);
  assert.ok(h.requests.every(r=>!r.options.method));assert.match(h.emptyText(),/Choose a saved client/);
 });
 for(const query of ['q=missing','stage=won','q=missing&stage=proposal']){
  await test('applied filtered empty: '+query,async()=>{
   const h=harness({url:'https://fixture.test/workspace/crm?'+query});await h.settle();
   assert.match(h.emptyText(),/No opportunities match these filters/);
   assert.doesNotMatch(h.emptyText(),/first opportunity|next chapter/);h.button('Clear filters');
  });
 }
 await test('unapplied typing is not mistaken for an applied empty filter',async()=>{
  const h=harness();await h.settle();h.input('Search title').props.onChange({target:{value:'unsent'}});h.render();
  assert.match(h.emptyText(),/Your next chapter/);h.button('Clear filters').props.onClick();await h.settle();
  assert.equal(h.input('Search title').props.value,'');assert.equal(h.history.length,0);
  assert.equal(h.requests.length,2,'same-URL reset reloads once');assert.ok(!h.requests[1].url.includes('q='));
 });
 await test('clear filters removes q/stage/cursor, keeps unrelated params/hash and draft',async()=>{
  const h=harness({url:'https://fixture.test/workspace/crm?q=missing&stage=won&after=old&keep=yes#saved'});
  await h.settle();h.input('Opportunity title').props.onChange({target:{value:'Keep draft'}});h.render();
  h.button('Clear filters').props.onClick();await h.settle();
  assert.equal(h.location.pathname+h.location.search+h.location.hash,'/workspace/crm?keep=yes#saved');
  assert.equal(h.input('Search title').props.value,'');assert.equal(h.input('Filter stage').props.value,'');
  assert.equal(h.input('Opportunity title').props.value,'Keep draft');
  const last=new URL(h.requests.at(-1).url,'https://fixture.test');
  assert.equal(last.searchParams.get('expectedActorId'),A);
  for(const key of ['q','stage','after'])assert.equal(last.searchParams.has(key),false);
 });
 for(const suffix of ['after=old','q=missing&stage=won&after=old']){
  await test('cursor empty returns to first page, preserves applied filters: '+suffix,async()=>{
   const h=harness({url:'https://fixture.test/workspace/crm?'+suffix+'&keep=1#saved'});await h.settle();
   assert.match(h.emptyText(),/No opportunities on this page/);assert.doesNotMatch(h.emptyText(),/next chapter/);
   h.button('Return to first page').props.onClick();await h.settle();
   assert.equal(h.location.searchParams.has('after'),false);assert.equal(h.location.searchParams.get('keep'),'1');assert.equal(h.location.hash,'#saved');
   assert.equal(h.location.searchParams.get('q'),suffix.includes('q=')?'missing':null);
   assert.equal(h.location.searchParams.get('stage'),suffix.includes('stage=')?'won':null);
  });
 }
 await test('loading and failed load never claim genuine emptiness',async()=>{
  const h=harness({error:'Fixture unavailable'});h.render();assert.equal(h.emptyText(),null);assert.match(h.text(),/Loading saved opportunities/);
  await h.settle();assert.equal(h.emptyText(),null);assert.match(h.text(),/Fixture unavailable/);
 });
 await test('apply filters and pagination retain existing URL behavior',async()=>{
  const h=harness({url:'https://fixture.test/workspace/crm?after=old&keep=1#saved',data:{...empty,next:'next-token'}});await h.settle();
  h.input('Search title').props.onChange({target:{value:'renewal'}});h.input('Filter stage').props.onChange({target:{value:'proposal'}});h.render();
  h.nodes().find(e=>e.props?.className==='crm-filters').props.onSubmit({preventDefault(){}});
  await h.settle();assert.equal(h.location.searchParams.get('q'),'renewal');assert.equal(h.location.searchParams.get('stage'),'proposal');assert.equal(h.location.searchParams.has('after'),false);
  h.button('Next page').props.onClick();await h.settle();assert.equal(h.location.searchParams.get('after'),'next-token');assert.equal(h.location.searchParams.get('q'),'renewal');
 });
 await test('CSV export keeps applied filters, excludes cursor and unsubmitted draft filters',async()=>{
  const h=harness({url:'https://fixture.test/workspace/crm?q=applied&stage=won&after=old'});await h.settle();
  h.input('Search title').props.onChange({target:{value:'unsubmitted'}});h.render();
  h.button('Export filtered opportunities').props.onClick();await h.settle();
  const last=new URL(h.requests.at(-1).url,'https://fixture.test');
  assert.equal(last.searchParams.get('mode'),'export');assert.equal(last.searchParams.get('q'),'applied');assert.equal(last.searchParams.get('stage'),'won');assert.equal(last.searchParams.has('after'),false);
  assert.deepEqual(h.downloads,['opportunities.csv']);
 });
 await test('reset controls are disabled during a reload',async()=>{
  const h=harness({url:'https://fixture.test/workspace/crm?q=missing'});await h.settle();
  h.button('Reload saved opportunities').props.onClick();h.render();
  assert.equal(h.button('Clear filters').props.disabled,true);assert.equal(h.emptyText(),null);await h.settle();
  assert.equal(h.button('Clear filters').props.disabled,false);
 });
 await test('invalid stage is not treated as an applied stage',async()=>{
  const h=harness({url:'https://fixture.test/workspace/crm?stage=not-a-stage'});await h.settle();assert.match(h.emptyText(),/Your next chapter/);assert.equal(h.input('Filter stage').props.value,'');
 });
 await test('populated results keep records and omit all empty-state guidance',async()=>{
  const h=harness({data:{...empty,records:[{id:C,client_id:C,title:'Fixture project',stage:'lead',amount_minor:10000,currency:'USD',follow_up:null,expected_close:null,reason:'',version:1}],clients:[{id:C,name:'Fixture client'}]}});await h.settle();
  assert.equal(h.emptyText(),null);assert.match(h.text(),/Fixture project/);h.button('Edit details');h.button('Notes & activity →');
 });
 assert.equal(hash(fs.readFileSync(target)),hash(original),'repository file unchanged by tests');
 const report={tests:results.length,passed:results,exit:0,sourceSHA256:hash(original),finishedUTC:new Date().toISOString(),limitations:['Mocked hook/URL/API harness, not a real Next browser integration or database test.','No production build or deployment.']};
 console.log(JSON.stringify(report));
 console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
