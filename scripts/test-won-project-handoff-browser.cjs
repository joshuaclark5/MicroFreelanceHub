// Run against a loopback Next server built with fixture.invalid Supabase configuration.
// No provider calls: every API request is intercepted. Optional PLAYWRIGHT_CORE points to a local installation.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const base = new URL(process.env.QA_BASE_URL);
assert.equal(base.hostname,'127.0.0.1');
const id = n => 'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0');
const ownerA=id(1), ownerB=id(2), client=id(3), twin=id(4), other=id(5), stage=id(6);
const row=(n, title, client_id, stage)=>({id:id(n),title,client_id,stage,currency:'USD',amount_minor:null,version:1,reason:'Fixture'});
const project=(n,name,client_id)=>({id:id(n),name,client_id,stage_id:stage,status:'active',version:1});
async function exercise(browser,width){
 const context=await browser.newContext({viewport:{width,height:900}});
 try{
 let owner=ownerA, posts=0, lost=false, partial=false;
 const projects=[project(7,'Design one',client),project(8,'Design two',client),project(9,'Namesake project',twin)];
 const clientRows=()=>owner===ownerA?[{id:client,name:'Same name'},{id:twin,name:'Same name'}]:[{id:other,name:'Other account'}];
 const user={id:ownerA,email:'fixture@example.test',aud:'authenticated',role:'authenticated'};
 await context.addCookies([{name:'sb-fixture-auth-token',url:base.origin,value:encodeURIComponent(JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user,token_type:'bearer'}))}]);
 await context.route('**/*',async r=>{
  const req=r.request(), u=new URL(req.url());
  if(u.hostname==='fixture.invalid')return r.fulfill({json:u.pathname==='/auth/v1/user'?{...user,id:owner}:[]});
  if(u.origin!==base.origin)return r.abort();
  if(!u.pathname.startsWith('/api/'))return r.continue();
  if(req.method()!=='GET'){
   posts++;
   if(lost&&u.pathname==='/api/workspace/projects'&&req.method()==='POST'){
    const payload=req.postDataJSON();assert.equal(payload.client_id,client);assert.equal(req.headers()['x-workspace-owner'],ownerA);
    projects.push(project(11,payload.name,client));return r.abort('failed');
   }
   return r.fulfill({status:400,json:{error:'Unexpected mutation'}});
  }
  if(u.pathname==='/api/workspace-crm'){
   if(u.searchParams.has('expectedActorId')&&u.searchParams.get('expectedActorId')!==owner)return r.fulfill({status:409,json:{error:'Account changed.'}});
   return r.fulfill({json:{actorId:owner,records:[row(21,'Won conversation',client,'won'),row(22,'Lost conversation',twin,'lost'),row(23,'Unknown client',id(99),'won')],clients:clientRows(),clientsTruncated:true,next:null}});
  }
  if(u.pathname==='/api/workspace/session')return r.fulfill({json:{ownerId:owner}});
  if(u.pathname.startsWith('/api/workspace/')){
   assert.equal(req.headers()['x-workspace-owner'],owner);
   if(partial&&u.pathname==='/api/workspace/projects'){
    const cursor=u.searchParams.get('after'),n=cursor?Number(cursor.slice(-12))+1:101;
    return r.fulfill({json:{ownerId:owner,records:[project(n,'Unrelated loaded project',twin)],hasMore:true,complete:false,nextCursor:id(n)}});
   }
   const data={clients:clientRows(),stages:[{id:stage,name:'Active',position:1}],projects:owner===ownerA?projects:[project(12,'Other owner project',other)]};
   return r.fulfill({json:{ownerId:owner,records:data[u.pathname.split('/').pop()]||[],complete:true,hasMore:false}});
  }
  return r.fulfill({status:401,json:{error:'Fixture only'}});
 });
 const p=await context.newPage();p.setDefaultTimeout(15000);
 const crm=base.origin+'/workspace/crm', target='/workspace/projects?client='+client;
 const review=p.getByRole('link',{name:"Review this client's projects",exact:true});
 const add=p.getByRole('button',{name:'Add project',exact:true});
 const card=name=>p.locator('.suite-records li.suite-card').filter({has:p.getByRole('heading',{name,exact:true})});
 await p.goto(crm);await review.waitFor();assert.equal(await review.count(),1);assert.equal(await review.getAttribute('href'),target);
 assert.equal(await p.locator('article').filter({has:review}).getByRole('heading').innerText(),'Won conversation');
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await review.focus();await p.keyboard.press('Enter');await card('Design one').waitFor();await card('Design two').waitFor();
 assert.equal(await card('Namesake project').count(),0);assert.equal(await p.locator('.suite-form').count(),0);
 assert.equal(await card('Design two').getByRole('link',{name:'Manage tasks'}).getAttribute('href'),'/workspace/tasks?project='+id(8));
 for(const [title,number] of [['Design one',7],['Design two',8]])assert.equal(await card(title).locator('a[href="/workspace/projects?project='+id(number)+'"]').count(),1);
 await card('Design two').getByRole('link',{name:'Open project brief',exact:true}).click();await p.getByRole('region',{name:'Design two',exact:true}).waitFor();await p.waitForURL(base.origin+'/workspace/projects?project='+id(8));await p.getByRole('button',{name:'Show all projects'}).waitFor();await card('Design two').waitFor();assert.equal(await card('Design one').count(),0);
 await p.goBack();await card('Design one').waitFor();await p.goBack();await review.waitFor();await review.dblclick();await card('Design two').waitFor();await p.reload();await card('Design two').waitFor();
 assert.equal(posts,0);await add.click();assert.equal(await p.getByLabel('Client',{exact:true}).inputValue(),client);assert.equal(posts,0);
 await p.getByLabel('Name',{exact:true}).fill('New explicit project');await p.getByLabel('Pipeline stage',{exact:true}).selectOption(stage);
 lost=true;await p.getByRole('button',{name:'Save',exact:true}).dblclick({timeout:2500}).catch(async e=>{if(!e.message.includes('Timeout'))throw e});
 await p.getByText('No retry has been sent.',{exact:false}).waitFor();assert.equal(posts,1);
 await p.getByRole('button',{name:'Reload saved records',exact:true}).click();await card('New explicit project').waitFor();await p.reload();await card('New explicit project').waitFor();
 assert.equal(posts,1);assert.equal(await card('New explicit project').count(),1);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 partial=true;await p.reload();await p.getByRole('heading',{name:'No matching projects in loaded records'}).waitFor();
 assert.equal(await p.locator('.suite-card').count(),0);partial=false;
 await p.goto(base.origin+'/workspace/projects?client=&project='+id(8));await p.getByRole('heading',{name:'Customer unavailable'}).waitFor();assert.equal(await p.getByRole('region',{name:'Design two',exact:true}).count(),0);assert.equal(await add.count(),0);
 await p.goto(crm);await review.waitFor();owner=ownerB;
 await p.getByRole('button',{name:'Activity for Won conversation'}).click();await p.getByRole('alert').filter({hasText:'Account changed.'}).waitFor();assert.equal(await review.count(),0);
 await p.goto(base.origin+target);await p.getByText('Loaded all pages.',{exact:false}).waitFor();await p.getByRole('heading',{name:'Customer unavailable'}).waitFor();
 assert.equal(await p.locator('.suite-card').count(),0);assert.equal(await add.count(),0);assert.equal(posts,1);
 console.log('PASS',width,'won-only; identical client names; two project choices; keyboard/back/double click/reload (zero writes); explicit creation prefill; lost response, double submit and refresh (one intercepted POST); partial load never claims no projects; switched owner closed; no overflow');
 }finally{await context.close();}
}
(async()=>{const b=await chromium.launch({channel:'msedge',headless:true});try{for(const width of [390,1440])await exercise(b,width)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
