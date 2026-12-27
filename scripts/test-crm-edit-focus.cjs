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
 await test('Add opportunity is truthful in create mode and preserves a draft',async()=>{const h=await ready(undefined,full);h.edit('Opportunity title','Create draft');h.click('Add opportunity');assert.equal(h.focus,1);assert.equal(h.field('Opportunity title').props.value,'Create draft');assert.equal(h.requests.length,1);h.button('Save opportunity');});
 await test('Editing relabels the focus action and never masquerades as Add opportunity',async()=>{const h=await ready(undefined,full);h.click('Edit details');h.edit('Opportunity title','Preserve edited title');assert.ok(!h.nodes().some(n=>n.type==='button'&&text(n)==='Add opportunity'),'Add opportunity must not focus an existing edit');h.click('Continue editing');assert.equal(h.focus,2);assert.equal(h.field('Opportunity title').props.value,'Preserve edited title');assert.equal(h.requests.length,1);h.button('Save changes');});
 await test('Continue editing retains original identity and edit operation on submit',async()=>{const h=await ready(undefined,full);h.click('Edit details');h.edit('Opportunity title','Edited draft');h.click('Continue editing');h.submit();const payload=JSON.parse(h.requests.at(-1).options.body);assert.equal(payload.action,'edit');assert.equal(payload.id,row.id);assert.equal(payload.expectedVersion,row.version);});
 assert.equal(hash(fs.readFileSync(target)),hash(bytes),'source unchanged');
 const report={startedUTC,finishedUTC:new Date().toISOString(),source:target,sourceSHA256:hash(bytes),cases:results.length,passed:results.filter(x=>x.status==='PASS').length,failed:results.filter(x=>x.status==='FAIL').length,results,limitations:['Actual TSX and actual list/CRM libraries, mocked hooks and transport; no browser, server, database, build or deployment verification.']};
 if(arg('--report'))fs.writeFileSync(arg('--report'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify(report,null,2));process.exitCode=report.failed?1:0;
})().catch(e=>{console.error(e);process.exitCode=2;});
