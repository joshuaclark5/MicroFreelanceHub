// Loopback-only browser proof. Runs the real public document/headers and owner component
// with fictional responses. No provider calls, hosted records, or booking requests.
// Supply playwright-core on NODE_PATH and an installed browser (BROWSER_CHANNEL=msedge).
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {randomUUID}=require('node:crypto'),ts=require('typescript'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const compile=f=>ts.transpileModule(fs.readFileSync(path.join(root,f),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}}).outputText;
const consentLib={};Function('exports','require',compile('app/lib/workspaceInquiry.ts'))(consentLib,()=>({}));
const consent='I agree to share my name, reply email and project details with the business that shared this form so it can review and respond to this inquiry.';assert.equal(consentLib.inquiryConsentV1,consent);
const doc={};Function('exports','require',compile('app/lib/server/inquiryDocument.ts'))(doc,()=>consentLib);
const mod={},requireRoute=p=>p==='node:crypto'?require(p):p.endsWith('publicBooking')?{validHandle:s=>/^[a-f0-9]{64}$/.test(s)}:p.endsWith('inquiryDocument')?doc:null;
Function('exports','require',compile('app/inquire/[token]/route.ts'))(mod,requireRoute);
const token='a'.repeat(64),urlPath='/inquire/'+token,api='/api/public-inquiry/'+token;
const actor=randomUUID(),client=randomUUID(),intake=randomUUID(),intakeB=randomUUID(),inquiry=randomUUID(),link=randomUUID(),olderLink=randomUUID(),opp=randomUUID();
const fields=[{id:'q1',label:'Deliverables',required:true},{id:'q2',label:'Notes',required:false}],form={title:'Studio <test> inquiry',consent,consentVersion:1,version:7,fields};
const unrelatedConsent=['I agree to receive promotional emails.','I agree to attend the booked appointment.'];
const inquiryRow={id:inquiry,name:'Synthetic Visitor',email:'case@example.invalid',brief:'Illustrate a menu',answers:{q1:'Menu PDF'},form_snapshot:form,status:'new',opportunity_id:null,created_at:'2026-12-05T12:00:00Z'};
const ownerComponent=compile('app/workspace/inquiries/InquiryInbox.tsx');
const js='const exports={};const require=p=>p==="react"?React:p==="next/link"?({__esModule:true,default:({href,children})=>React.createElement("a",{href},children)}):p.endsWith("WorkspaceNav")?({__esModule:true,default:()=>null}):p.endsWith("workspaceInquiry")?{inquiryConsentV1:'+JSON.stringify(consent)+'}:{};'+ownerComponent+';ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(exports.default))';
const documentForOwner='<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>*{box-sizing:border-box}body{margin:0;font-family:system-ui}'+fs.readFileSync(path.join(root,'app/workspace/inquiries/inquiries.css'),'utf8')+'</style></head><body><div id="root"></div><script src="/react.js"></script><script src="/react-dom.js"></script><script src="/component.js"></script></body></html>';
process.env.PUBLIC_INQUIRY_ENABLED='true';
let browser,server;
(async()=>{server=http.createServer(async(req,res)=>{
  if(req.url===urlPath){const r=mod.GET(new Request('http://localhost'+req.url),{params:{token}});res.writeHead(r.status,Object.fromEntries(r.headers));return res.end(await r.text());}
  if(req.url==='/workspace/inquiries'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(documentForOwner);}
  if(['/react.js','/react-dom.js','/component.js'].includes(req.url)){res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8'});return res.end(req.url==='/component.js'?js:fs.readFileSync(require.resolve(req.url.includes('dom')?'react-dom':'react').replace(/index[.]js$/,'umd/'+(req.url.includes('dom')?'react-dom':'react')+'.development.js')));}
  res.writeHead(404);res.end();
 });await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});
 for(const width of [320,390,1440]){
  const context=await browser.newContext({viewport:{width,height:880}}),page=await context.newPage(),guestPosts=[],ownerPosts=[],other=[],errors=[];page.setDefaultTimeout(8000);
  let switched=false,linkOn=false,olderOn=true,accepted=false,guestConsent=consent,ownerConsent=consent,consentVersion=1;const previews=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());if(u.origin!==base){other.push(req.url());return route.abort();}
   if(u.pathname===api){if(req.method()==='GET')return route.fulfill({json:{...form,consent:guestConsent,consentVersion,challenge:'fixture'}});
    guestPosts.push(req.postDataJSON());return guestPosts.length===1?route.abort():route.fulfill({json:{received:true}});
   }
   if(u.pathname==='/api/workspace-inquiries'){
    if(req.method()==='GET'){const older=u.searchParams.has('before');if(older)assert.equal(u.searchParams.get('actor'),actor);
     if(u.searchParams.has('linksAfter')){assert.equal(u.searchParams.get('linksAfter'),link);assert.equal(u.searchParams.get('actor'),actor);return route.fulfill({json:{actorId:actor,links:[{id:olderLink,title:'Older form',handle:'b'.repeat(64),active:olderOn}],nextLinkId:null}});}
     return route.fulfill({json:{actorId:switched?'another-account':actor,intakes:[{id:intake,title:form.title,version:7},{id:intakeB,title:'Another set',version:7}],clients:[{id:client,name:'Fixture cafe'}],links:linkOn?[{id:link,title:form.title,handle:token,active:true}]:[],nextLinkId:linkOn?link:null,inquiries:older?[]:[{...inquiryRow,status:accepted?'accepted':'new',opportunity_id:accepted?opp:null}],truncated:true,next:older?null:{before:'2026-12-05T12:00:00Z',beforeId:inquiry}}});}
    const p=req.postDataJSON();assert.equal(p.expectedActorId,actor);
    if(p.action==='preview'){previews.push(p);return route.fulfill({json:{actorId:actor,preview:{...form,consent:ownerConsent}}});}
    ownerPosts.push(p);
    if(p.action==='publish'){linkOn=true;return ownerPosts.length===1?route.abort():route.fulfill({json:{actorId:actor,record:{id:link,handle:token,active:true}}});}
    if(p.action==='disable'&&p.linkId===olderLink)olderOn=false;if(p.action==='accept')accepted=true;
    return route.fulfill({json:{actorId:actor,record:p.action==='disable'?{id:p.linkId,active:false}:{opportunity_id:opp,status:'accepted'}}});
   }return route.continue();
  });
  for(const bad of unrelatedConsent){guestConsent=bad;await page.goto(base+urlPath);await page.getByText('Inquiry consent is unavailable.',{exact:false}).waitFor();assert.equal(await page.getByRole('checkbox').count(),0);}
  guestConsent=consent;const r=await page.goto(base+urlPath);assert.match(r.headers()['content-security-policy'],/frame-ancestors 'none'/);assert.equal(r.headers()['referrer-policy'],'no-referrer');assert.match(r.headers()['cache-control'],/no-store/);
  await page.getByRole('heading',{name:form.title}).waitFor();await page.getByRole('button',{name:'Send inquiry'}).click();assert.equal(guestPosts.length,0);
  await page.getByRole('textbox',{name:'Your name (required)',exact:true}).fill(inquiryRow.name);await page.getByRole('textbox',{name:'Reply email (required)',exact:true}).fill(inquiryRow.email);await page.getByRole('textbox',{name:'Project brief (required)',exact:true}).fill(inquiryRow.brief);
  const shownConsent=await page.locator('#consent-text').textContent();assert.equal(shownConsent,consent);
  await page.getByLabel('Deliverables').fill('Menu PDF');await page.getByRole('checkbox',{name:shownConsent,exact:true}).check();await page.getByRole('button',{name:'Send inquiry'}).click();
  await page.getByRole('button',{name:'Retry same inquiry'}).waitFor();await page.evaluate(()=>{const clock=Date.now.bind(Date);Date.now=()=>clock()+16*60000;});
  consentVersion=2;await page.getByRole('button',{name:'Retry same inquiry'}).click();await page.getByText('This form changed or is unavailable.',{exact:false}).waitFor();assert.equal(guestPosts.length,1);
  consentVersion=1;await page.getByRole('button',{name:'Retry same inquiry'}).click();await page.getByText('Inquiry received.',{exact:false}).waitFor();assert.deepEqual(guestPosts[1],guestPosts[0]);assert.equal(guestPosts[0].consentVersion,1);assert.deepEqual(guestPosts[0].answers,{...inquiryRow.answers,q2:''});
  assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
  await page.goto(base+'/workspace/inquiries');await page.getByRole('heading',{name:inquiryRow.name}).waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no overflow '+width);
  await page.getByText('Submitted answers and consent',{exact:true}).click();await page.getByText('Menu PDF',{exact:true}).waitFor();
  assert.equal(await page.locator('dd').filter({hasText:shownConsent}).textContent(),shownConsent);await page.getByText('Consent text at submission · version 1').waitFor();
  await page.getByLabel('Question set').selectOption(intake);const confirm=page.getByRole('button',{name:'Publish reviewed inquiry link'});
  for(const bad of unrelatedConsent){ownerConsent=bad;await page.getByRole('button',{name:'Preview inquiry form'}).click();await page.getByRole('alert').waitFor();assert.equal(await confirm.count(),0);}
  ownerConsent=consent;await page.getByRole('button',{name:'Preview inquiry form'}).click();const review=page.getByRole('region',{name:'Guest form preview'});await review.getByText(shownConsent,{exact:true}).waitFor();
  for(const t of ['Your name (required)','Reply email (required)','Project brief (required)','Deliverables (required)','Notes (optional)'])await review.getByText(t,{exact:true}).waitFor();
  await page.getByLabel('Question set').selectOption(intakeB);assert.equal(await confirm.count(),0);await page.getByLabel('Question set').selectOption(intake);assert.equal(await confirm.count(),0);
  await page.getByRole('button',{name:'Preview inquiry form'}).click();await review.getByText(shownConsent,{exact:true}).waitFor();assert.equal(ownerPosts.length,0);assert.deepEqual(previews.at(-1),{action:'preview',intakeId:intake,expectedActorId:actor});await confirm.click();
  await page.getByRole('button',{name:'Retry same change'}).click();
  await page.getByLabel('Shareable inquiry address').waitFor();assert.equal(await page.getByLabel('Shareable inquiry address').inputValue(),base+urlPath);assert.deepEqual(ownerPosts[0],ownerPosts[1]);assert.equal(ownerPosts[0].expectedVersion,7);assert.equal(ownerPosts[0].consentVersion,1);
  await page.getByRole('button',{name:'Load more inquiry links'}).click();await page.locator('.inq-card').filter({hasText:'Older form'}).getByRole('button',{name:'Disable link'}).click();
  await page.getByText('Link disabled.',{exact:false}).waitFor();assert.equal(olderOn,false);assert.equal(ownerPosts[2].linkId,olderLink);
  await page.getByText('Review and accept',{exact:true}).click();await page.getByRole('button',{name:'Accept as a lead'}).click();assert.equal(ownerPosts.length,3);
  await page.getByLabel('Match to a saved client').selectOption(client);await page.getByLabel('Opportunity title').fill('Menu design');await page.getByRole('button',{name:'Accept as a lead'}).click();await page.getByText('Accepted',{exact:true}).waitFor();
  assert.deepEqual(ownerPosts[3],{action:'accept',inquiryId:inquiry,clientId:client,title:'Menu design',expectedActorId:actor});
  await page.getByRole('button',{name:'Older inquiries'}).click();await page.getByText('No inquiries on this page.').waitFor();await page.getByRole('button',{name:'Newer inquiries'}).click();
  await page.getByText('Accepted',{exact:true}).waitFor();switched=true;await page.getByRole('button',{name:'Refresh inbox'}).click();await page.getByRole('alert').waitFor();
  assert.equal(await page.getByText(inquiryRow.email).count(),0);assert.deepEqual(other,[]);assert.deepEqual(errors,[]);await context.close();console.log('PASS guest and owner inquiry UI, synthetic data, '+width+'px');
 }
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(server){server.close();server.closeAllConnections();}if(browser)await browser.close();});
