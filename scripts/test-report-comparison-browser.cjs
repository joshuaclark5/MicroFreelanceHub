const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const deps='C:/Users/joshu/mfh-archive-release-20261225/node_modules/',ts=require(deps+'typescript');
const {chromium}=require('C:/Users/joshu/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'report-comparison-evidence');fs.mkdirSync(out,{recursive:true});
const compile=file=>ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2017,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
const source={lib:compile('app/lib/workspaceReports.ts'),comparison:compile('app/lib/reportComparison.ts'),component:compile('app/components/workspace-reports/ReportsWorkspace.tsx')};
let browser;const results=[];
(async()=>{
 browser=await chromium.launch({channel:'msedge',headless:true});
 for(const width of [390,1440]){
 const page=await browser.newPage({viewport:{width,height:1000}});page.setDefaultTimeout(8000);page.on('pageerror',e=>console.error('PAGE ERROR',e.message));await page.route('**/*',r=>r.abort());
 await page.setContent('<!doctype html><html lang="en"><head><title>Report comparison offline test</title></head><body><main id="root"></main></body></html>');
 await page.addStyleTag({content:fs.readFileSync(path.join(root,'app/components/workspace-reports/reports.css'),'utf8')});
 await page.addScriptTag({path:deps+'react/umd/react.development.js'});await page.addScriptTag({path:deps+'react-dom/umd/react-dom.development.js'});
 await page.evaluate(source=>{
 const load=(code,mocks)=>{const exports={};new Function('exports','require',code)(exports,n=>{if(!(n in mocks))throw Error(n);return mocks[n];});return exports;};
 const lib=load(source.lib,{}),cmp=load(source.comparison,{'./workspaceReports':lib});
 const jsx=(type,props)=>React.createElement(type,props);
 const Component=load(source.component,{'react':React,'react/jsx-runtime':{jsx,jsxs:jsx,Fragment:React.Fragment},'next/link':{default:p=>React.createElement('a',p)},'../../lib/workspaceReports':lib,'../../lib/reportComparison':cmp,'./reports.css':{},'../WorkspaceNav':{default:()=>null},'../workspace-editorial.css':{}}).default;
 window.mode='normal';window.calls=[];window.hold=null;
 window.fetch=async(url,opts={})=>{
 const p=new URL(url,'http://offline').searchParams;window.calls.push({url,method:opts.method||'GET'});
 const from=p.get('from'),to=p.get('to'),kind=p.get('kind'),today=new Date().toISOString().slice(0,7)+'-01',prior=from!==today;
 const mode=window.mode;if(mode==='hold'&&prior)await new Promise(resolve=>window.hold=resolve);
 if(mode==='fail-current'&&!prior||mode==='fail-prior'&&prior)return {ok:false,json:async()=>({error:'Synthetic period failure'})};
 const id='10000000-0000-4000-8000-000000000001';
 const rows=[{id,date:from,status:kind==='time'?'self_approved':'issued',currency:'USD',amountMinor:kind==='time'?null:prior?'0':'10000',seconds:kind==='time'?3600:null,billable:kind==='time'?true:null,label:'Synthetic record',projectId:null}];
 const b={actorId:mode==='actor-prior'&&prior?'other':'actor-a',kind,from,to,records:rows,count:mode==='count-prior'&&prior?null:1,proven:true,complete:true,nextCursor:null,readAt:new Date().toISOString(),consistency:'Current records, not a historical or transaction-isolated snapshot.'};
 return {ok:true,status:200,json:async()=>b};
 };
 ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(Component));
 },source);
 await page.getByRole('heading',{name:'USD 100.00',exact:true}).waitFor().catch(async e=>{console.error(await page.locator('body').innerText(),await page.evaluate(()=>window.calls));throw e;});
 const control=page.getByRole('combobox',{name:'Period comparison',exact:true});
 await control.focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('Tab');
 await page.locator('#comparison-title').waitFor();await page.getByText('Change: No baseline',{exact:true}).waitFor();
 assert.ok(await page.getByText('Current period:',{exact:false}).count());
 await page.addScriptTag({path:'C:/Users/joshu/microfreelancehub/node_modules/axe-core/axe.min.js'});
 async function audit(state){
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+state);
 const violations=await page.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
 assert.deepEqual(violations,[],state);await page.screenshot({path:path.join(out,state+'-'+width+'.png'),fullPage:true});results.push({width,state,axe:0});
 }
 await audit('comparison');
 await control.selectOption('calendar');await page.locator('#comparison-title').waitFor();
 await page.getByLabel('From',{exact:true}).fill('2024-03-01');
 assert.equal(await control.inputValue(),'none');await page.waitForFunction(()=>document.querySelector('option[value=calendar]').disabled);
 await page.getByRole('button',{name:'This month',exact:true}).click();await control.selectOption('same-length');await page.locator('#comparison-title').waitFor();
 for(const mode of ['fail-current','fail-prior','count-prior','actor-prior']){
 await page.evaluate(mode=>window.mode=mode,mode);await page.getByRole('button',{name:'Reload report',exact:true}).click();
 await page.getByRole('alert').waitFor();assert.equal(await page.locator('#comparison-title').count(),0);
 await audit(mode);
 await page.evaluate(()=>window.mode='normal');await page.getByRole('button',{name:'Reload report',exact:true}).click();await page.locator('#comparison-title').waitFor();
 }
 await page.evaluate(()=>window.mode='hold');await page.getByRole('button',{name:'Reload report',exact:true}).click();
 await page.waitForFunction(()=>window.hold!==null);await control.selectOption('none');
 await page.evaluate(()=>{window.mode='normal';window.hold();});
 await page.getByRole('heading',{name:'USD 100.00',exact:true}).waitFor();assert.equal(await page.locator('#comparison-title').count(),0);
 await control.selectOption('same-length');await page.locator('#comparison-title').waitFor();
 await page.getByLabel('Report',{exact:true}).selectOption('time');await page.locator('#comparison-title').waitFor();await page.getByText('Current: 1 hrs 0 mins',{exact:true}).waitFor();await audit('time-comparison');
 assert.ok(await page.evaluate(()=>window.calls.every(c=>c.method==='GET')));
 await page.close();
 }
 fs.writeFileSync(path.join(out,'browser-receipt.json'),JSON.stringify({results,limits:'Offline actual component with React, mocked navigation and GET responses. Not Next route integration, production build, live auth or deployed acceptance.'},null,2));
 console.log('PASS '+results.length+' offline desktop/mobile comparison surfaces, keyboard, reset, both-period failures, actor/count failures, stale requests and axe.');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();});
