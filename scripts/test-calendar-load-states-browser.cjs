// M19-036: isolated actual page + calendar. Every HTTP request is intercepted;
// fixtures are fictional; no accounts, providers, writes, or production browser.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),ts=require('typescript');
const {chromium}=require(process.env.QA_PLAYWRIGHT||'C:/Users/joshu/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core');
const root=path.resolve(__dirname,'..'),out=path.join(root,'artifacts/calendar-load-states');
fs.mkdirSync(out,{recursive:true});
const actor='11111111-1111-4111-8111-111111111111';
const booking={id:'synthetic-booking',attendee:'Synthetic Acorn',starts_at:'2026-12-15T15:00:00Z',ends_at:'2026-12-15T15:30:00Z',status:'confirmed'};
const rule={id:'synthetic-rule',title:'Synthetic hours',timezone:'UTC',weekday:2,start_minute:540,end_minute:1020,active:true};
const fixture={actorId:actor,calendarMonth:'2026-12',truncated:false,bookings:[booking],availability:[rule]};
const snapshot=JSON.stringify(fixture),modules={};
const files=['app/workspace/scheduling/calendar/page.tsx','app/components/SchedulingCalendar.tsx','app/components/TimezoneSelect.tsx','app/lib/calendarDisplayPreference.ts','app/lib/businessTimezone.ts','app/lib/workspaceScheduling.ts'];
for(const file of files)modules[file.replace(/\.tsx?$/,'')]=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
const bundle=`
const modules=${JSON.stringify(modules)},cache={};
const jsx={Fragment:React.Fragment,jsx:(t,p,k)=>React.createElement(t,{...p,key:k}),jsxs:(t,p,k)=>React.createElement(t,{...p,key:k})};
function load(id){
 if(cache[id])return cache[id];
 const exports={};cache[id]=exports;
 const require=name=>{
  if(name==='react')return React;
  if(name==='react/jsx-runtime')return jsx;
  if(name.endsWith('.css'))return {};
  if(/WorkspaceNav|CalendarDueNext|CalendarBookingLink/.test(name))return {default:()=>null};
  const parts=id.split('/');parts.pop();
  for(const part of name.split('/')){if(part==='..')parts.pop();else if(part!=='.')parts.push(part);}
  return load(parts.join('/'));
 };
 if(!modules[id])throw Error('Unexpected dependency '+id);
 new Function('exports','require',modules[id])(exports,require);return exports;
}
ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(load('app/workspace/scheduling/calendar/page').default));`;
const css=['app/components/workspace-editorial.css','app/components/scheduling-calendar.css','app/components/timezone-select.css'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
const html='<!doctype html><html lang="en"><head><title>Synthetic calendar load states</title><style>body{margin:12px;font-family:Arial}*{box-sizing:border-box}button,input{font:inherit}button{min-height:44px}a{color:inherit}.flex{display:flex}.flex-wrap{flex-wrap:wrap}.gap-4{gap:1rem}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}'+css+'</style></head><body><div id="root"></div></body></html>';
const sleep=()=>new Promise(r=>setTimeout(r,30));
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true}),results=[];
 try{
 for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:1000},timezoneId:'UTC'}),page=await context.newPage();
  const errors=[],requests=[],pending=[];let mode='delay',response=fixture,status=200;
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-15T12:00:00Z'));
  await page.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());requests.push({method:req.method(),path:url.pathname});
   assert.equal(req.method(),'GET');assert.equal(url.origin,'http://calendar.fixture.invalid');
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:html});
   assert.equal(url.pathname,'/api/workspace-scheduling');
   if(mode==='delay'){pending.push({route,month:url.searchParams.get('calendarMonth')});return;}
   return route.fulfill({status,json:response});
  });
  async function waitPending(){for(let n=0;n<100&&!pending.length;n++)await sleep();assert.ok(pending.length,'request queued');return pending.shift();}
  async function release(body=fixture,code=200){const next=await waitPending();await next.route.fulfill({status:code,json:body});}
  async function text(value){await (value==='Synthetic Acorn'?page.getByRole('heading',{name:value,exact:true}):page.getByText(value,{exact:true})).waitFor();}
  async function noGrid(){assert.equal(await page.locator('.calendar-grid').count(),0);assert.equal(await page.locator('.calendar-working').count(),0);assert.equal(await page.locator('.calendar-appointment-count').count(),0);assert.equal(await page.getByText('No events in this range',{exact:true}).count(),0);}
  async function refresh(body,code=200){response=body;status=code;mode='reply';await page.getByRole('button',{name:/^(Refresh|Retry) calendar$/}).click();}
  async function axeCheck(state){
   // Wait for the real calendar's 120ms selection transition before measuring contrast.
   await page.evaluate(async()=>{await Promise.all(document.getAnimations().map(animation=>animation.finished.catch(()=>{})));});
   const violations=await page.evaluate(async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})));
   assert.deepEqual(violations,[],state+' accessibility at '+width);
  }
  await page.goto('http://calendar.fixture.invalid/');
  for(const dep of ['react/umd/react.production.min.js','react-dom/umd/react-dom.production.min.js'])await page.addScriptTag({path:path.join(root,'node_modules',dep)});
  await page.addScriptTag({content:bundle});
  await text('Loading calendar');await noGrid();
  await page.addScriptTag({path:process.env.QA_AXE||'C:/Users/joshu/microfreelancehub/node_modules/axe-core/axe.min.js'});
  await axeCheck('loading');
  await release({...fixture,bookings:[],availability:[]});
  await text('No events in this range');assert.equal(await page.locator('.calendar-day').count(),31);
  await axeCheck('empty');
  await page.getByLabel('Find an attendee',{exact:true}).fill('absent');await text('No events in this range');
  await page.getByLabel('Find an attendee',{exact:true}).fill('');
  // UTC envelope rows outside the displayed month do not turn a genuine empty range into filtered empty.
  await refresh({...fixture,bookings:[{...booking,starts_at:'2027-01-01T15:00:00Z',ends_at:'2027-01-01T16:00:00Z'}]});
  await text('No events in this range');
  await refresh(fixture);await page.getByRole('button',{name:'Tuesday, December 15, 2026, 1 appointments',exact:true}).click();
  await text('Synthetic Acorn');
  const zone=page.getByRole('combobox',{name:'Display timezone',exact:true});
  await zone.fill('Katmandu');await zone.press('Enter');await zone.press('Tab');
  assert.match(await zone.inputValue(),/Kathmandu|Katmandu/);
  const search=page.getByLabel('Find an attendee',{exact:true});
  await search.fill('no such attendee');await text('No events match filters');await axeCheck('filtered-empty');
  await page.getByRole('button',{name:'Show all events',exact:true}).focus();await page.keyboard.press('Enter');
  assert.equal(await search.inputValue(),'');assert.equal(await search.evaluate(el=>el===document.activeElement),true,'show-all returns focus to attendee filter');assert.equal(await page.getByLabel('Include canceled').isChecked(),true);
  await text('Synthetic Acorn');
  await page.getByLabel('Include canceled').uncheck();
  await refresh({...fixture,bookings:[{...booking,status:'canceled'}]});await text('No events match filters');
  await page.getByLabel('Include canceled').check();await text('Synthetic Acorn');
  await search.fill('keep my filter');
  // A failed refresh must remove all day/hour signals but retain local controls.
  mode='delay';await page.getByRole('button',{name:'Refresh calendar',exact:true}).click();
  await text('Loading calendar');await noGrid();assert.equal(await search.inputValue(),'keep my filter');
  await release({error:'Synthetic provider failure'},503);
  await text('Could not load calendar');await text('Synthetic provider failure');await noGrid();
  assert.match(await zone.inputValue(),/Kathmandu|Katmandu/);
  assert.equal(await page.getByLabel('Include canceled').isChecked(),true);
  await axeCheck('error');await page.screenshot({path:path.join(out,'error-'+width+'.png'),fullPage:true});
  response=fixture;status=200;mode='reply';
  await page.getByRole('button',{name:'Retry calendar',exact:true}).focus();await page.keyboard.press('Enter');
  await text('No events match filters');assert.equal(await search.inputValue(),'keep my filter');assert.match(await zone.inputValue(),/Kathmandu|Katmandu/);
  // Explicit partial, malformed, wrong-month, and changed-account responses fail closed.
  for(const bad of [
   {...fixture,truncated:true},{...fixture,availability:null},{...fixture,bookings:null},
   {...fixture,truncated:undefined},{...fixture,availability:[{...rule,timezone:'Invalid/Zone'}]},
   {...fixture,availability:[{...rule,recurrence:{weekdays:[]}}]},
   {...fixture,bookings:[{...booking,starts_at:'invalid'}]},{...fixture,bookings:[{...booking,ends_at:booking.starts_at}]},
   {...fixture,bookings:[{...booking,starts_at:0}]},
   {...fixture,calendarMonth:'2027-01'},{...fixture,actorId:'different-actor'}
  ]){await refresh(bad);await text('Could not load calendar');await noGrid();}
  await refresh(fixture);await text('No events match filters');
  // Retry after a network rejection also retains a temporary zone when storage is unavailable.
  await page.evaluate(()=>{Object.defineProperty(window,'localStorage',{configurable:true,get(){throw Error('synthetic denied storage');}});});
  await zone.fill('Asia/Kolkata');await zone.press('Enter');
  assert.match(await zone.inputValue(),/India|Kolkata|Calcutta/);
  mode='delay';await page.getByRole('button',{name:'Refresh calendar',exact:true}).click();
  const failed=await waitPending();await failed.route.abort();
  await text('Could not load calendar');await noGrid();
  await refresh(fixture);await text('No events match filters');assert.match(await zone.inputValue(),/India|Kolkata|Calcutta/);
  // A late old-month response cannot overwrite a newer successful range.
  mode='delay';await page.getByLabel('View month',{exact:true}).fill('2027-01');const old=await waitPending();
  await text('Loading calendar');await noGrid();
  mode='reply';response=fixture;await page.getByLabel('View month',{exact:true}).fill('2026-12');await text('No events match filters');
  await old.route.fulfill({status:503,json:{error:'Stale failure must be ignored'}});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.equal(await page.getByText('Could not load calendar',{exact:true}).count(),0);
  assert.equal(await search.inputValue(),'keep my filter');
  await search.fill('');await page.getByRole('button',{name:'Tuesday, December 15, 2026, 1 appointments',exact:true}).click();await text('Synthetic Acorn');
  await axeCheck('ready');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');
  await page.screenshot({path:path.join(out,'ready-'+width+'.png'),fullPage:true});
  assert.deepEqual(errors,[]);assert.ok(requests.every(r=>r.method==='GET'));assert.equal(JSON.stringify(fixture),snapshot);
  results.push({width,passed:true,states:['loading','empty-range','filtered-empty','error','ready'],partialFailsClosed:true,keyboardRetry:true,filtersAndTemporaryZoneRetained:true,staleRequestIgnored:true,axeViolations:0,requests:requests.length,externalRequests:0,writes:0});
  await context.close();
 }
 fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({scope:'Isolated actual CalendarPage/SchedulingCalendar; synthetic responses; adjacent navigation/tasks/share stubbed; not live or full integration',results},null,2));
 console.log('PASS M19-036 actual page + calendar: loading/empty/filtered/error, partial/malformed/account/month fail-closed, stale response, keyboard retry, filter + zone retention (including denied storage), 390/1440, axe, no network or writes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
