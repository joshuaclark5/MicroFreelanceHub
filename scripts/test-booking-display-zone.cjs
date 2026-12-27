// M21-007: synthetic browser execution of the actual standalone document only.
// All requests are intercepted; no server, credentials, customer data, or writes.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require(process.env.TYPESCRIPT_MODULE||'typescript');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/joshu/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core');
const root=path.resolve(__dirname,'..');
const exportsObject={};
vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.join(root,'app/lib/server/bookingDocument.ts'),'utf8'),{
 compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText,{exports:exportsObject});
const html=exportsObject.bookingDocument('synthetic-display-zone');
const slots=['2026-03-08T06:30:00.000Z','2026-03-08T07:30:00.000Z','2026-11-01T05:30:00.000Z','2026-11-01T06:30:00.000Z','2026-12-31T23:30:00.000Z'];
const fixture={title:'Synthetic appointment',timezone:'Europe/London',duration:30,consent:'Synthetic consent',portalVersion:7,
 slots,fields:[{id:'q1',label:'Topic',required:true}],challenge:'synthetic-only',
 windowStart:'2026-03-08',windowEnd:'2026-03-14',minDate:'2026-03-08',maxDate:'2027-01-01',previousStart:null,nextStart:'2026-03-15'};
const checks=[];
async function check(name,run){await run();checks.push(name);console.log('PASS '+name);}
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 for(const width of [320,1440]){
  const context=await browser.newContext({viewport:{width,height:900},locale:'en-US',timezoneId:'America/Los_Angeles'});
  const page=await context.newPage(),requests=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const request=route.request();requests.push({url:request.url(),method:request.method(),body:request.postData()});
   assert.equal(request.method(),'GET','Display preferences must not write');
   if(request.url()==='https://booking.test/book/synthetic')return route.fulfill({contentType:'text/html',headers:{
    'Content-Security-Policy':"default-src 'none'; script-src 'nonce-synthetic-display-zone'; style-src 'nonce-synthetic-display-zone'; connect-src 'self'; base-uri 'none'; form-action 'self'"
   },body:html});
   if(request.url()==='https://booking.test/api/public-booking/synthetic')return route.fulfill({json:fixture});
   throw Error('Unexpected request: '+request.url());
  });
  await page.goto('https://booking.test/book/synthetic');
  await page.locator('#booking').waitFor({state:'visible'});
  const initialRequests=requests.length;
  await check(width+': browser timezone detected, labelled, searchable and not a submitted field',async()=>{
   assert.equal(await page.locator('#display-zone').inputValue(),'America/Los_Angeles');
   assert.match(await page.locator('#display-zone-summary').innerText(),/America\/Los_Angeles \(detected from your browser\)/);
   assert.ok(await page.locator('#display-zone option').count()>300);
   assert.equal(await page.locator('#display-zone').evaluate(e=>e.form),null);
   assert.equal(await page.locator('#zone-search').getAttribute('name'),null);
   assert.equal(await page.getByLabel('Search IANA timezones',{exact:true}).count(),1);
   assert.equal(await page.getByLabel('Display timezone',{exact:true}).count(),1);
  });
  await page.locator('#slot').selectOption(slots[1]);
  await page.locator('#attendee').fill('Synthetic visitor');
  await page.locator('#q1').fill('Synthetic topic');
  await page.locator('#consent').check();
  const preserved=await page.evaluate(()=>({
   values:Array.from(document.querySelector('#slot').options,x=>x.value),
   selected:document.querySelector('#slot').value,
   index:document.querySelector('#slot').selectedIndex,
   attendee:document.querySelector('#attendee').value,answer:document.querySelector('#q1').value,
   consent:document.querySelector('#consent').checked,from:document.querySelector('#from').value,
   range:document.querySelector('#range').textContent
  }));
  const assertPreserved=async()=>{
   assert.deepEqual(await page.evaluate(()=>({
    values:Array.from(document.querySelector('#slot').options,x=>x.value),
    selected:document.querySelector('#slot').value,
    index:document.querySelector('#slot').selectedIndex,
    attendee:document.querySelector('#attendee').value,answer:document.querySelector('#q1').value,
    consent:document.querySelector('#consent').checked,from:document.querySelector('#from').value,
    range:document.querySelector('#range').textContent
   })),preserved);
   assert.equal(requests.length,initialRequests,'Timezone changes must not fetch or submit');
  };
  const choose=async zone=>{
   await page.locator('#zone-search').fill(zone);
   await page.locator('#display-zone').selectOption(zone);
  };
  const expectedLabel=async(instant,zone)=>page.evaluate(({instant,zone})=>new Intl.DateTimeFormat(undefined,{timeZone:zone,dateStyle:'full',timeStyle:'short'}).format(new Date(instant)),{instant,zone});
  await check(width+': keyboard search and native selection preserve slot and answers',async()=>{
   await page.locator('#zone-search').fill('Asia/Kathmandu');
   await page.locator('#zone-search').press('Tab');
   assert.equal(await page.locator('#display-zone').evaluate(e=>e===document.activeElement),true);
   await page.keyboard.press('End');await page.keyboard.press('Enter');
   assert.equal(await page.locator('#display-zone').inputValue(),'Asia/Kathmandu');
   assert.match(await page.locator('#selected-time').innerText(),/1:15 PM.*\(Asia\/Kathmandu\)/);
   assert.match(await page.locator('#selected-time').innerText(),/Host time:.*\(Europe\/London\)/);
   await assertPreserved();
  });
  await check(width+': DST transitions, fractional offsets and date rollover relabel without moving actual slot',async()=>{
   for(const zone of ['America/New_York','Asia/Kolkata','Australia/Eucla','Pacific/Auckland','UTC','Europe/London']){
    await choose(zone);
    const optionLabels=await page.locator('#slot option').allTextContents();
    for(let i=0;i<slots.length;i++)assert.equal(optionLabels[i+1],await expectedLabel(slots[i],zone)+' / Host: '+await expectedLabel(slots[i],fixture.timezone));
    assert.equal(await page.locator('#selected-time').innerText(),'Your time: '+await expectedLabel(slots[1],zone)+' ('+zone+')\nHost time: '+await expectedLabel(slots[1],fixture.timezone)+' ('+fixture.timezone+')');
    if(zone==='America/New_York'){
     assert.match(optionLabels[1],/1:30 AM/);assert.match(optionLabels[2],/3:30 AM/);
     assert.match(optionLabels[3],/1:30 AM/);assert.match(optionLabels[4],/1:30 AM/);
    }
    await assertPreserved();
   }
  });
  await check(width+': each repeated DST hour keeps its distinct UTC selection',async()=>{
   for(const instant of [slots[2],slots[3]]){
    await page.locator('#slot').selectOption(instant);
    for(const zone of ['UTC','America/New_York','Asia/Kathmandu']){
     await choose(zone);
     assert.equal(await page.locator('#slot').inputValue(),instant);
     assert.equal(await page.locator('#slot').evaluate(e=>e.selectedIndex),slots.indexOf(instant)+1);
    }
   }
   await page.locator('#slot').selectOption(slots[1]);await choose('Europe/London');
   await assertPreserved();
   assert.deepEqual(await page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length,cookie:document.cookie})),{local:0,session:0,cookie:''});
  });
  await check(width+': search handles city names, underscores, empty and invalid matches safely',async()=>{
   await page.locator('#zone-search').fill('new york');
   assert.ok((await page.locator('#display-zone option').allTextContents()).includes('America/New_York'));
   await page.locator('#zone-search').fill('Not/A_Timezone');
   assert.match(await page.locator('#zone-results').innerText(),/No matching timezone/);
   assert.equal(await page.locator('#display-zone').inputValue(),'Europe/London');
   await page.locator('#zone-search').fill('<img src=x onerror=alert(1)>');
   assert.equal(await page.locator('#display-zone-controls img').count(),0);
   await page.locator('#zone-search').fill('');
   assert.ok(await page.locator('#display-zone option').count()>300);
   await assertPreserved();
  });
  await check(width+': unselected placeholder, focus, mobile overflow and runtime checks',async()=>{
   await page.locator('#slot').selectOption('');
   await choose('Asia/Kathmandu');
   assert.equal(await page.locator('#slot').inputValue(),'');
   assert.equal(await page.locator('#selected-time').innerText(),'');
   await page.locator('#zone-search').focus();
   assert.equal(await page.locator('#zone-search').evaluate(e=>e===document.activeElement),true);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);
   assert.equal(requests.length,initialRequests);
  });
  await context.close();
 }
 await check('Older Intl fallback: UTC detection failure, exact IANA search and invalid query safety',async()=>{
  const context=await browser.newContext({viewport:{width:320,height:900},locale:'en-US'});
  await context.addInitScript(()=>{
   Intl.supportedValuesOf=undefined;
   Intl.DateTimeFormat.prototype.resolvedOptions=function(){throw Error('Synthetic timezone detection failure');};
  });
  const page=await context.newPage(),requests=[];
  await page.route('**/*',route=>{
   requests.push(route.request().method());
   return route.fulfill(route.request().url().endsWith('/book/synthetic')?{contentType:'text/html',body:html}:{json:fixture});
  });
  await page.goto('https://booking.test/book/synthetic');
  await page.locator('#booking').waitFor({state:'visible'});
  assert.match(await page.locator('#display-zone-summary').innerText(),/browser timezone unavailable; using UTC/);
  await page.locator('#slot').selectOption(slots[0]);
  await page.locator('#zone-search').fill('Pacific/Chatham');
  await page.locator('#display-zone').selectOption('Pacific/Chatham');
  assert.equal(await page.locator('#slot').inputValue(),slots[0]);
  assert.match(await page.locator('#selected-time').innerText(),/Pacific\/Chatham/);
  await page.locator('#zone-search').fill('Invalid/Zone');
  assert.equal(await page.locator('#display-zone').inputValue(),'Pacific/Chatham');
  assert.equal(requests.length,2);assert.deepEqual(requests,['GET','GET']);
  await context.close();
 });
 console.log(JSON.stringify({result:'PASS',scope:'M21-007 synthetic client display only',checks:checks.length,names:checks},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
