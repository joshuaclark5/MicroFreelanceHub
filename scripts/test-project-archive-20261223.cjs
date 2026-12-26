// Fixture-fed real React markup only. No browser, styles, network or writes to app.
const fs=require('fs'),ts=require('typescript'),vm=require('vm'),a=require('assert/strict'),render=require('react-dom/server').renderToStaticMarkup;
const id=n=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0');
const data={clients:[{id:id(1),name:'Studio'},{id:id(2),name:'Other'}],stages:[{id:id(3),name:'Ready',position:1}],projects:[{id:id(4),client_id:id(1),stage_id:id(3),name:'Active test',status:'active'},{id:id(5),client_id:id(2),stage_id:id(3),name:'Archived test',status:'archived'}],tasks:[{id:id(6),project_id:id(4),title:'Task one',status:'open',due_date:'2026-03-08'},{id:id(7),project_id:id(4),title:'Task two',status:'done'}],agreements:[{id:id(8),project_id:id(4),agreement_id:id(9)}],'available-agreements':[{id:id(9),title:'History',status:'Signed'}]};
let state,idx,effects,query,treeNow,blobNow,downloads=0; const results=[];
const hooks={useState:x=>{const i=idx++;if(!(i in state))state[i]=x;return [state[i],v=>state[i]=typeof v==='function'?v(state[i]):v]},useRef:x=>hooks.useState({current:x})[0],useEffect:f=>effects.push(f)};
const FakeURL=class extends URL {}; FakeURL.createObjectURL=b=>{blobNow=b;return 'blob:synthetic'};FakeURL.revokeObjectURL=()=>{}; const document={body:{appendChild:()=>{}},createElement:()=>({click:()=>downloads++,remove:()=>{}})};
const deps={'react/jsx-runtime':require('react/jsx-runtime'),react:hooks,'next/link':{default:'a'},'next/navigation':{useSearchParams:()=>query},'./workspace.css':{},'./project-brief.css':{},'../lib/workspaceExport':{}};
for(const f of ['ClientTimeline','WorkspaceNav','UnsavedSetupGuard'])deps['../components/'+f]={default:()=>null};
async function fetch(url,opts){a.ok(!opts.method);const e=url.split('?')[0].split('/').pop();a.ok(e==='session'||data[e]);return {ok:true,status:200,json:async()=>({ownerId:id(10),complete:true,hasMore:false,records:data[e]})}}
function load(f){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('app/'+f,'utf8'),{fileName:f,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,fetch,URL:FakeURL,Blob,document,setTimeout:f=>f(),require:n=>{a.ok(Object.hasOwn(deps,n),n);return deps[n]}});return exports}
deps['../lib/connectedWorkspace']=deps['./connectedWorkspace']=load('lib/connectedWorkspace.ts');deps['../lib/projectBrief']=load('lib/projectBrief.ts');deps['../components/ProjectBrief']=load('components/ProjectBrief.tsx');deps['./workspaceReports']=load('lib/workspaceReports.ts');deps['../lib/workspaceExport']=load('lib/workspaceExport.ts');
for(const moduleName of ['clientList','projectList','clientDisplayFields','clientDisplay','FilterSelect','DisplayFields','clientSavedView','ClientSavedViewControls','projectSavedView','ProjectSavedViewControls'])deps['./'+moduleName]=load('workspace/'+moduleName+(['FilterSelect','DisplayFields','ClientSavedViewControls','ProjectSavedViewControls'].includes(moduleName)?'.tsx':'.ts'));
deps['./overviewTasks']=load('lib/overviewTasks.ts');
deps['../lib/taskListControls']=load('lib/taskListControls.ts');
const Workspace=load('workspace/Workspace.tsx').default;
async function view(section,q='',add=false){
 state=[];query=new URLSearchParams(q);const draw=()=>{idx=0;effects=[];return Workspace({section})};draw();effects.forEach(f=>f());await new Promise(r=>setImmediate(r));let tree=draw();
 if(add){let found=false;function click(node){if(Array.isArray(node))node.forEach(click);else if(node?.props){if(node.type==='button'&&node.props.className==='suite-primary'){found=true;node.props.onClick()}else click(node.props.children)}}click(tree);a.ok(found);tree=draw()}
 treeNow=tree;const html=render(tree);a.match(html,/Loaded all pages/);return html
}

function nodes(node,pred,out=[]){if(Array.isArray(node))node.forEach(x=>nodes(x,pred,out));else if(node?.props){if(pred(node))out.push(node);nodes(node.props.children,pred,out)}return out}
async function check(label,q,expected,blocked=false){
 const html=await view('projects',q); const cards=nodes(treeNow,n=>['suite-card','project-tile'].includes(n.props.className));
 a.equal(cards.length,expected.length,label+' card count'); for(const name of expected)a.ok(cards.some(n=>render(n).includes(name)),label+' '+name);
 const buttons=nodes(treeNow,n=>n.type==='button'&&n.props.children==='Export shown CSV');
 if(blocked){a.equal(buttons.length,0);a.match(html,/Customer unavailable/)}
 else {a.equal(buttons.length,1);a.equal(buttons[0].props.disabled,!expected.length);if(expected.length){const before=downloads;buttons[0].props.onClick();await new Promise(r=>setImmediate(r));a.equal(downloads,before+1);const csv=await blobNow.text();const lines=csv.trim().split('\r\n');a.equal(lines.length,expected.length+1,label+' CSV row count');a.deepEqual(lines.slice(1).map(line=>line.split(',')[0].replaceAll('"','')).sort(),expected.map(name=>name==='Active test'?id(4):id(5)).sort(),label+' CSV exact IDs');for(const name of ['Active test','Archived test'])a.equal(csv.includes(name),expected.includes(name),label+' CSV '+name)}}
 results.push({label,query:q,visibleProjects:expected,export:blocked?'not offered':expected.length?'exact visible rows':'disabled'});
}
(async()=>{
 const clients=await view('clients','openProject=yes');a.match(clients,/Studio/);a.doesNotMatch(clients,/Other/);
 const inactive=await view('clients','openProject=no');a.match(inactive,/Other/);a.doesNotMatch(inactive,/Studio/);
 const ordered=await view('clients','sort=za');a.ok(ordered.indexOf('Studio')<ordered.indexOf('Other'));
 const addressed=await view('clients','client='+id(1)+'&openProject=no');a.match(addressed,/Studio/);
 const minimal=await view('clients','clientFields=none');a.doesNotMatch(minimal,/data-client-field=/);a.match(minimal,/Open customer/);a.match(minimal,/Projects for this customer/);
 const selectedFields=await view('clients','clientFields=email,updated');a.match(selectedFields,/data-client-field="email"/);a.match(selectedFields,/data-client-field="updated"/);a.doesNotMatch(selectedFields,/data-client-field="phone"/);a.doesNotMatch(selectedFields,/data-client-field="activeProjects"/);
 const directFields=await view('clients','client='+id(1)+'&clientFields=none');a.match(directFields,/data-client-field="email"/);a.match(directFields,/data-client-field="phone"/);a.doesNotMatch(directFields,/suite-display-fields/);
 results.push({label:'client display none/subset and addressed contact invariants',result:'pass'});
 const due=await view('tasks','due=custom&from=2026-03-08&to=2026-03-08');a.match(due,/Task one/);a.doesNotMatch(due,/Task two/);
 for(const suffix of ['', '&view=pipeline']){
  await check('default hides archived'+suffix,suffix,['Active test']);
  await check('archive only'+suffix,'archived=1&projectStatus=archived'+suffix,['Archived test']);
  await check('status cannot opt in'+suffix,'projectStatus=archived'+suffix,['Active test']);
  await check('active only'+suffix,'archived=1&projectStatus=active'+suffix,['Active test']);
  await check('explicit archive opt-in'+suffix,'archived=1'+suffix,['Active test','Archived test']);
  for(const value of ['', '0', 'true', '1&archived=1', '1&archived=0'])await check('strict archive opt-in '+value+suffix,'archived='+value+suffix,['Active test']);
  await check('archived client opt-in'+suffix,'client='+id(2)+'&archived=1'+suffix,['Archived test']);
  await check('archive search intersection'+suffix,'archived=1&q=Archived'+suffix,['Archived test']);
  await check('direct archived project'+suffix,'project='+id(5)+suffix,['Archived test']);
  await check('duplicate project does not bypass archive default'+suffix,'project='+id(5)+'&project='+id(5)+suffix,[]);
  await check('valid client'+suffix,'client='+id(1)+suffix,['Active test']);
  await check('other client'+suffix,'client='+id(2)+suffix,[]);
  await check('client and search'+suffix,'client='+id(1)+'&q=Other'+suffix,[]);
  for(const q of ['client=','client=invalid','client='+id(99),'client='+id(1)+'&client='+id(1),'client='+id(1)+'&client='+id(2),'client=&client='+id(1)]){await check('fail-closed '+q+suffix,q+suffix,[],true);await check('fail-closed with archives '+q+suffix,q+'&archived=1'+suffix,[],true);}
 }
 await check('unsupported table falls back to list','view=table',['Active test']);
 const archived=await view('projects','project='+id(5));a.match(archived,/Archived test/);a.match(archived,/Open client history/);results.push({label:'direct archived brief preserved',result:'pass'});
 const html=await view('projects','project='+id(4));for(const word of ['Task one','History','Review project time','Open client history'])a.ok(html.includes(word));results.push({label:'existing project brief rendering smoke check',result:'pass'});
 const next=deps['../lib/connectedWorkspace'].taskNextAction;const tie=[{id:id(20),title:'First',status:'open',due_date:'2026-12-22'},{id:id(19),title:'Second',status:'open',due_date:'2026-12-22'}];a.equal(next(tie).title,'First');a.equal(next([...tie].reverse()).title,'Second');results.push({label:'equal-deadline choice follows input order',result:'reproduced; no unique secondary key'});
 const crypto=require('crypto');const hashes={};for(const f of ['app/workspace/Workspace.tsx','app/lib/connectedWorkspace.ts','app/lib/workspaceExport.ts','app/lib/projectBrief.ts'])hashes[f]=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
 const report={at:new Date().toISOString(),base:'fa2372321063f128606b3bc2703dbc61be26562b',scope:'Real React markup and CSV event handler; synthetic hooks and GET-only fixtures; no browser, network, hosted identity or customer writes',cases:results.length,results,hashes,newFullyVerifiedRequirements:0,applicationChanges:1};fs.writeFileSync(process.env.RESULT_PATH,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:'PASS',cases:results.length,downloads,newFullyVerifiedRequirements:0}));
})().catch(e=>{console.error(e.stack);process.exitCode=1});
