// Run against a locally built app using synthetic environment values, not a real account.
const assert = require('node:assert/strict'), fs=require('node:fs');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const base = process.env.QA_BASE_URL;
if (!base || new URL(base).hostname !== '127.0.0.1') throw new Error('Loopback QA_BASE_URL required');
const id=n=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0');
const projects=Array.from({length:27},(_,i)=>({id:id(100+i),name:'Project '+String(i).padStart(2,'0'),
 client_id:id(1),stage_id:id(i===0?3:2),status:i===1?'archived':'active',version:1}));
const data={clients:[{id:id(1),name:'Sample customer'}],projects,stages:[{id:id(2),name:'Proposal',position:0},{id:id(3),name:'Delivery',position:1}],
 tasks:[{id:id(300),project_id:id(100),title:'Send proof',status:'open',due_date:'2000-01-01'}],agreements:[],'available-agreements':[]};
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
 for(const width of [320,390,1440]){
  const ctx=await browser.newContext({viewport:{width,height:920}}); const page=await ctx.newPage(),errors=[]; let writes=0;
  page.on('pageerror',err=>errors.push(err.message));
  await ctx.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!==base)return route.abort();
    if(u.pathname.startsWith('/api/')){
      if(req.method()!=='GET'){writes++;return route.abort();}
      if(u.pathname==='/api/workspace/session')return route.fulfill({json:{ownerId:id(50)}});
      if(u.pathname.startsWith('/api/workspace/'))return route.fulfill({json:{ownerId:id(50),records:data[u.pathname.split('/').pop()]||[],complete:true,hasMore:false}});
      return route.fulfill({status:401,json:{error:'Local fixture only'}});
    }
    return route.continue();
  });
  await page.goto(base+'/workspace/projects');
  await page.getByRole('button',{name:'View table',exact:true}).click();
  const table=page.getByRole('table',{name:'Projects and their next open task'}),rowCount=()=>table.locator('tbody tr').count();
  await table.waitFor(); assert.equal(await rowCount(),25);
  await page.getByRole('button',{name:'Next projects'}).click(); assert.equal(await rowCount(),2);
  await page.getByRole('combobox',{name:'Project status',exact:true}).selectOption('active'); assert.equal(await rowCount(),25);
  await page.getByRole('combobox',{name:'Next action',exact:true}).selectOption('late');assert.equal(await rowCount(),1);
  assert.equal(await table.getByRole('link',{name:'Send proof'}).getAttribute('href'),'/workspace/tasks?task='+id(300));
  await page.getByRole('combobox',{name:'Project stage',exact:true}).selectOption(id(3));
  await page.reload();await table.waitFor();assert.equal(await rowCount(),1);
  assert.equal(await page.getByRole('combobox',{name:'Project stage',exact:true}).inputValue(),id(3));
  const promise=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export shown CSV'}).click();const dl=await promise;
  const csv=fs.readFileSync(await dl.path(),'utf8');assert.ok(csv.includes('Project 00'));assert.ok(!csv.includes('Project 01'));
  await page.getByRole('button',{name:'Clear table filters'}).click();
  await page.getByRole('combobox',{name:'Sort projects',exact:true}).selectOption('name');assert.equal(await rowCount(),25);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  // The table may scroll within its own labelled focusable region, not the whole page.
  assert.equal(await page.getByRole('region',{name:'Scrollable project table'}).getAttribute('tabindex'),'0');
  await page.getByRole('searchbox',{name:'Search projects'}).fill('missing');await page.getByText('No matching projects.',{exact:true}).waitFor();
  await page.getByRole('searchbox',{name:'Search projects'}).fill('');await table.waitFor();
  await page.getByRole('button',{name:'View pipeline',exact:true}).click();await page.getByRole('region',{name:'Project pipeline',exact:true}).waitFor();
  await page.getByRole('button',{name:'View list',exact:true}).click();await page.locator('.suite-records').waitFor();
  assert.equal(writes,0);assert.deepEqual(errors,[]);await ctx.close(); console.log('PASS '+width+'px: navigation, paging, filters, record link, reload, CSV, reset, sort, empty state, overflow, prior layouts, no writes/errors.');
 }
} finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
