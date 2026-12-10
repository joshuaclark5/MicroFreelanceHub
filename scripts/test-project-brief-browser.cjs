const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const base = process.env.QA_BASE_URL, host = process.env.QA_SUPABASE_HOST;
if (!base || !['localhost','127.0.0.1'].includes(new URL(base).hostname) || !host) throw Error('Explicit local origin and synthetic auth host required.');
const id=n=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0'), owner=id(1), user={id:owner,email:'owner@example.test',aud:'authenticated',role:'authenticated'};
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try { for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  const page=await context.newPage();
  const project={id:id(3),name:'Example project',client_id:id(2),stage_id:id(1),status:'active'};
  const tasks=[{id:id(4),project_id:id(3),title:'Check updated proof',status:'open',due_date:'2026-12-12'}];
  const data={projects:[project],clients:[{id:id(2),name:'Demo client'}],stages:[{id:id(1),name:'In progress'}],tasks,
   agreements:[], 'available-agreements':[{id:id(8),title:'Unlinked document'}]};
  let accountChanged=false, writes=0, capped=false;
  await context.addCookies([{name:'sb-'+host.split('.')[0]+'-auth-token',value:encodeURIComponent(JSON.stringify({access_token:'fixture',refresh_token:'fixture',expires_at:Math.floor(Date.now()/1000)+3600,user,token_type:'bearer'})),url:base}]);
  await context.route('**/*',r=>{
   const q=r.request(),u=new URL(q.url());
   if(u.hostname===host)return r.fulfill({json:u.pathname==='/auth/v1/user'?user:[]});
   if(u.origin!==base)return r.abort();
   if(!u.pathname.startsWith('/api/'))return r.continue();
   if(q.method()!=='GET'){writes++;return r.abort();}
   if(u.pathname==='/api/workspace/session')return accountChanged?r.fulfill({status:409,json:{code:'account_changed',error:'Account changed.'}}):r.fulfill({json:{ownerId:owner}});
   if(u.pathname==='/api/workspace/tasks'&&capped){
    const offset=Number((u.searchParams.get('after')||id(200)).slice(-12))+1, record={id:id(offset),project_id:project.id,title:'Loaded task',status:'open'};
    return r.fulfill({json:{ownerId:owner,records:[record],complete:false,hasMore:true,nextCursor:record.id}});
   }
   if(u.pathname.startsWith('/api/workspace/'))return r.fulfill({json:{ownerId:owner,records:data[u.pathname.split('/').pop()]||[],complete:true,hasMore:false}});
   return r.fulfill({status:401,json:{error:'Fixture only'}});
  });
  const brief=page.getByRole('region',{name:'Example project',exact:true});
  await page.goto(base+'/workspace/projects'); await page.getByRole('link',{name:'Open project brief'}).click();
  await brief.waitFor(); assert.equal(await brief.getByText('Unlinked document').count(),0);
  assert.equal(await brief.getByRole('link',{name:'Review project time'}).getAttribute('href'),'/workspace/time?projectId='+id(3));
  await brief.getByRole('link',{name:'Open next task'}).click(); await page.getByRole('heading',{name:'Check updated proof'}).waitFor();
  await page.goBack(); await brief.waitFor(); tasks.length=0; await page.reload(); await brief.getByRole('link',{name:'Set up a project agreement'}).click();
  await page.getByRole('link',{name:'New agreement for this project'}).waitFor();
  assert.equal(await page.getByRole('link',{name:'New agreement for this project'}).getAttribute('href'),'/create?project='+id(3));
  await page.goBack(); await brief.waitFor();
  const signedDraft={id:id(8),title:'Proposal awaiting client',status:'Draft',provider_sign:'fixture'};
  // The real owner list projects only id, title and status for this UI, not provider_sign.
  data['available-agreements']=[{id:signedDraft.id,title:signedDraft.title,status:signedDraft.status}];
  data.agreements=[{id:id(10),project_id:project.id,agreement_id:signedDraft.id}];
  await page.reload(); const review=brief.getByRole('link',{name:'Review linked agreement'});await review.waitFor();
  assert.equal(await review.getAttribute('href'),'/sow/'+id(8));assert.equal(await page.locator('a[href^="/edit/"]').count(),0);
  assert.equal(await page.getByText('Add a task or review your agreements',{exact:false}).count(),0);
  data.agreements.push({id:id(11),project_id:project.id,agreement_id:id(12)});
  await page.reload(); await brief.getByText('Some linked documents are unavailable in this view.').waitFor();
  assert.equal(await brief.getByRole('heading',{name:'Next task',exact:true}).count(),0);
  assert.equal(await brief.getByRole('heading',{name:'Suggested next step'}).count(),0);
  data.agreements.pop(); capped=true; await page.goto(base+'/workspace/projects?project='+id(3)+'&view=pipeline');
  await brief.getByText('Partial workspace: this brief includes only loaded records.').waitFor();
  assert.equal(await page.locator('.suite-next').count(),0); assert.equal(await brief.getByRole('heading',{name:'Next task',exact:true}).count(),0);
  assert.equal(await brief.getByRole('heading',{name:'Suggested next step'}).count(),0);
  assert.equal(await brief.getByRole('link',{name:'Manage project tasks'}).getAttribute('href'),'/workspace/tasks?project='+project.id);
  capped=false;
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(base+'/workspace/projects?project='+id(9));await page.getByRole('alert').filter({hasText:'unavailable'}).waitFor();assert.equal(await brief.count(),0);
  accountChanged=true;await page.goto(base+'/workspace/projects?project='+id(3));await page.getByText('Account changed.',{exact:true}).waitFor();assert.equal(await brief.count(),0);
  assert.equal(writes,0); console.log('PASS '+width+'px project brief, scoped task/agreements, back, unavailable/changed owner, no overflow or writes.');
  await context.close();
 }} finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
