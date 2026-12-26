// Actual-source mocked stale-load regression. All data synthetic; optional RESULT_PATH output.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {execFileSync}=require('child_process'),{createRequire}=require('module'),{createHash}=require('crypto');
const root=path.resolve(__dirname,'..');
const testStart=new Date().toISOString();
const req=createRequire(path.join(root,'package.json')),ts=req('typescript');
const file='app/components/workspace-crm/CrmWorkspace.tsx';
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'});
const hash=s=>createHash('sha256').update(s).digest('hex');
const head=git('rev-parse','HEAD').trim();

const files=[file,'app/components/workspace/Workspace.tsx','app/lib/workspaceListState.ts','app/lib/workspaceCrm.ts'];
// The task card source path is discovered from tracked names, never credentials.
files[1]=git('ls-files','*Workspace.tsx').split(/\r?\n/).find(p=>p.endsWith('/Workspace.tsx')&&!p.includes('workspace-crm'));
assert.ok(files[1],'task source discovered');
const before=Object.fromEntries(files.map(f=>[f,hash(fs.readFileSync(path.join(root,f)))]));
function evaluate(src,name,deps={},globals={}){
 const out=ts.transpileModule(src,{fileName:name,reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
 assert.equal((out.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error).length,0,'transpile diagnostics');
 const module={exports:{}};
 vm.runInNewContext(out.outputText,{module,exports:module.exports,require:n=>{assert.ok(Object.hasOwn(deps,n),'unexpected dependency '+n);return deps[n];},URL,URLSearchParams,console,...globals},{filename:name});
 return module.exports;
}
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
const actor='11111111-1111-4111-8111-111111111111',id='22222222-2222-4222-8222-222222222222';
const data=title=>({actorId:actor,records:[{id,client_id:id,title,stage:'lead',amount_minor:100,currency:'USD',follow_up:null,expected_close:'2027-01-05',reason:'',version:1}],clients:[{id,name:'Synthetic client'}],clientsTruncated:false,next:null});
const response=title=>({ok:true,json:async()=>data(title)});
const jsx={jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props})};
function harness(source,revision){
 let index=0,slots=[],effects=[],tree,location=new URL('https://fixture.invalid/workspace/crm?q=old');
 const requests=[];
 const hooks={
 useState(initial){const i=index++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v;}];},
 useRef(initial){const i=index++;if(!(i in slots))slots[i]={current:initial};return slots[i];},
 useEffect(fn,deps){const i=index++,old=slots[i];if(!old||deps.some((v,j)=>v!==old.deps[j])){old?.cleanup?.();slots[i]={deps};effects.push(()=>{slots[i].cleanup=fn();});}}
 };
 const lib=f=>evaluate(git('show',revision+':app/lib/'+f+'.ts'),f+'.ts');
 const component=evaluate(source,'CrmWorkspace.tsx',{
 react:hooks,'react/jsx-runtime':jsx,'next/link':{__esModule:true,default:'a'},
 'next/navigation':{useSearchParams:()=>new URLSearchParams(location.search)},
 '../../lib/workspaceListState':lib('workspaceListState'),
 '../../lib/connectedWorkspace':{validId:v=>/^[0-9a-f-]{36}$/.test(v)},
 '../WorkspaceNav':{__esModule:true,default:'nav'},'../../lib/workspaceCrm':lib('workspaceCrm'),'./crm.css':{}
 },{
 window:{get location(){return location;},history:{replaceState(_a,_b,url){location=new URL(url,location);}}},
 fetch:(url,options)=>{assert.equal(options.method,undefined,'GET only');const d=deferred();requests.push({url,options,...d});return d.promise;}
 });
 function render(){index=0;tree=component.default();}
 async function settle(){for(let i=0;i<8;i++){render();for(const f of effects.splice(0))f();await Promise.resolve();}render();}
 function nodes(v){if(v==null||typeof v!=='object')return [];if(Array.isArray(v))return v.flatMap(nodes);return [v,...nodes(v.props?.children)];}
 function text(v){if(v==null||typeof v==='boolean')return '';if(Array.isArray(v))return v.map(text).join('');if(typeof v!=='object')return String(v);return text(v.props?.children);}
 function snapshot(){return {title:slots[0]?.records?.[0]?.title??null,error:slots[3],loading:slots[1],visibleLatest:text(tree).includes('Latest synthetic opportunity'),alert:nodes(tree).some(n=>n.props?.role==='alert')};}
 return {requests,settle,snapshot,navigate(){location=new URL('https://fixture.invalid/workspace/crm?q=latest');},reload(){const b=nodes(tree).find(n=>n.type==='button'&&text(n)==='Reload saved opportunities');assert.ok(b);b.props.onClick();}};
}
const revisions=['HEAD'];
const outcomes=[],sources=[];
(async()=>{
 for(const revision of revisions){
  const source=fs.readFileSync(path.join(root,file),'utf8'),loader=source.split(/\r?\n/).find(l=>l.includes('async function load('));
  sources.push({revision,commit:git('rev-parse',revision).trim(),sha256:hash(source),loaderSha256:hash(loader.trim())});
  for(const scenario of ['fetch-reject-after-success','json-reject-after-success','fetch-reject-while-new-pending','json-reject-while-new-pending','stale-success-control','latest-reject-control']){
   const h=harness(source,revision);await h.settle();assert.equal(h.requests.length,1);
   let json;
   if(scenario.startsWith('json')){json=deferred();h.requests[0].resolve({ok:true,json:()=>json.promise});await h.settle();}
   // URL effect cleanup supersedes the old request; reload control also exercises overlap without cleanup.
   if(scenario==='stale-success-control')h.reload();else h.navigate();
   await h.settle();assert.equal(h.requests.length,2);
   assert.ok(h.requests.every(r=>r.url.startsWith('/api/workspace-crm?')));
   if(scenario!=='stale-success-control')assert.equal(new URL(h.requests[1].url,'https://fixture.invalid').searchParams.get('q'),'latest');
   const pending=scenario.includes('while-new-pending');
   if(scenario==='latest-reject-control'){
    h.requests[0].resolve(response('Old synthetic opportunity'));await h.settle();
    h.requests[1].reject(Error('Current synthetic failure'));await h.settle();
   }else{
    if(!pending){h.requests[1].resolve(response('Latest synthetic opportunity'));await h.settle();
     assert.deepEqual(h.snapshot(),{title:'Latest synthetic opportunity',error:'',loading:false,visibleLatest:true,alert:false},'new success established before old settlement');}
    if(scenario==='stale-success-control')h.requests[0].resolve(response('Old synthetic opportunity'));
    else (json||h.requests[0]).reject(Error('Stale synthetic '+(json?'JSON':'fetch')+' failure'));
    await h.settle();
   }
   const actual=h.snapshot();
   const expected=scenario==='latest-reject-control'?{title:null,error:'Current synthetic failure',loading:false,visibleLatest:false,alert:true}:pending?{title:null,error:'',loading:true,visibleLatest:false,alert:false}:{title:'Latest synthetic opportunity',error:'',loading:false,visibleLatest:true,alert:false};
   let error=null;try{assert.deepEqual(actual,expected,'stale settlement must not replace current request state');}catch(e){error=e.message;}
   outcomes.push({revision,scenario,status:error?'FAIL':'PASS',expected,actual,assertion:error});
   console.log((error?'FAIL':'PASS')+' '+revision+' '+scenario);
   // Settle the newer pending request to avoid leaving asynchronous test work dangling.
   if(pending){h.requests[1].resolve(response('Latest synthetic opportunity'));await h.settle();}
  }
 }
 for(const f of files)assert.equal(hash(fs.readFileSync(path.join(root,f))),before[f],'source unchanged '+f);
 assert.equal(git('rev-parse','HEAD').trim(),head,'revision unchanged during run');
 const end=new Date().toISOString(),failed=outcomes.filter(x=>x.status==='FAIL'),passed=outcomes.length-failed.length;
 const report={testStart,end,cases:outcomes.length,passed,failed:failed.length,sources,outcomes};
 if(process.env.RESULT_PATH)fs.writeFileSync(process.env.RESULT_PATH,JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
 process.exitCode=failed.length?1:0;
})().catch(e=>{console.error(e);process.exitCode=2;});
