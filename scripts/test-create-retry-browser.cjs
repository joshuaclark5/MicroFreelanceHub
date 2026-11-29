const fs=require('fs'),assert=require('assert/strict');
const {chromium}=require('C:/Users/joshu/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core');
const base='http://localhost:3188',host=new URL(require('dotenv').parse(fs.readFileSync('.env.local')).NEXT_PUBLIC_SUPABASE_URL).hostname;
const owner='aaaaaaaa-aaaa-4aaa-8aaa-000000000001',id='aaaaaaaa-aaaa-4aaa-8aaa-000000000002',checks=[];
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
for(const width of [390,1440]){const mode='create';
const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage();page.setDefaultTimeout(12000);
const user={id:owner,email:'fixture@example.invalid',aud:'authenticated',role:'authenticated'};
let inserts=0,fail=true,unexpectedWrites=0,alerts=[];
const original={id,user_id:owner,title:'Synthetic Alpha',client_name:'QA client',status:'Draft',price:100,created_at:'2026-11-28T12:00:00Z',line_items:[{description:'Design',quantity:1,amount:100}],client_data:{email:'fixture@example.invalid'}};
const rows=[original,{...original,id:'aaaaaaaa-aaaa-4aaa-8aaa-000000000003',title:'Synthetic Beta'}];
await context.addCookies([{name:'sb-'+host.split('.')[0]+'-auth-token',value:encodeURIComponent(JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user,token_type:'bearer'})),url:base}]);
page.on('dialog',async d=>{alerts.push(d.message());await d.dismiss()});
await context.route('**/*',async route=>{const q=route.request(),u=new URL(q.url());
if(u.hostname===host){
if(u.pathname==='/auth/v1/user'&&q.method()==='GET')return route.fulfill({json:user});
if(u.pathname==='/rest/v1/profiles'&&q.method()==='GET')return route.fulfill({json:{is_pro:false,has_completed_onboarding:true}});
if(u.pathname==='/rest/v1/sow_documents'){
if(q.method()==='HEAD')return route.fulfill({status:200,headers:{'content-range':`0-${rows.length-1}/${rows.length}`}});
if(q.method()==='POST'){inserts++;const data=q.postDataJSON();assert.equal(data.user_id,owner);assert.equal(rows.some(r=>r.id===data.id),false);rows.push({...data,created_at:original.created_at});return route.abort('failed');}
if(q.method()==='GET'){const filter=u.searchParams.get('id');if(filter){assert.equal(u.searchParams.get('user_id'),'eq.'+owner);if(fail&&inserts)return route.fulfill({status:503,json:{message:'Synthetic unavailable'}});const found=rows.find(r=>'eq.'+r.id===filter);return route.fulfill({json:q.headers().accept?.includes('vnd.pgrst.object')?(found||null):(found?[found]:[])});}return route.fulfill({json:rows});}
}
if(!['GET','HEAD'].includes(q.method())){unexpectedWrites++;return route.abort();}return route.fulfill({json:[]});}
if(u.origin!==base)return route.abort();if(u.pathname.startsWith('/api/'))return route.fulfill({status:401,json:{error:'Fixture only'}});if(!['GET','HEAD'].includes(q.method())){unexpectedWrites++;return route.abort();}return route.continue();});
await page.goto(base+'/create');
await page.getByRole('button',{name:'Prefer writing? Open direct editor',exact:true}).click();
await page.getByLabel('Agreement title',{exact:true}).fill('Synthetic create original');
await page.getByLabel('Agreement text',{exact:true}).fill('Synthetic scope original');
await page.getByLabel('Client Name',{exact:true}).fill('QA client');
await page.getByLabel('Client Email',{exact:true}).fill('fixture@example.invalid');
await page.getByRole('button',{name:'Create Client Link',exact:true}).click();
await page.waitForFunction(()=>Array.from(document.querySelectorAll('button')).some(b=>b.textContent==='Create Client Link'&&!b.disabled));
assert.equal(alerts.length,1);assert.equal(inserts,1);
const storage='sessionStorage',key=`mfh:create:${owner}:standalone`;
const pending=await page.evaluate(key=>JSON.parse(sessionStorage.getItem(key)),key);assert.ok(pending);assert.equal(rows[2].id,pending.id);
await page.waitForFunction(()=>Object.values(sessionStorage).some(v=>v.includes('savedAt')&&v.includes('Synthetic create original')));
fail=false;await page.reload();
await page.getByLabel('Agreement title',{exact:true}).fill('Changed after uncertain save');
await page.getByRole('button',{name:'Create Client Link',exact:true}).click();
await page.waitForURL('**/dashboard');
await page.getByRole('link',{name:'Open Synthetic create original',exact:true}).waitFor();
assert.equal(inserts,1);assert.equal(rows.length,3);assert.equal(rows[2].title,'Synthetic create original');assert.equal(rows[2].deliverables,'Synthetic scope original');assert.equal(unexpectedWrites,0);
assert.equal(await page.evaluate(key=>sessionStorage.getItem(key),key),null);
checks.push({width,mode,lostResponseRecoveryAtQuota:true,stableIdentity:true,insertRequests:inserts,hostedWrites:0});await context.close();
}
}finally{await browser.close();fs.writeFileSync('artifacts/create-retry-browser.json',JSON.stringify({at:new Date().toISOString(),scope:'Local production build; isolated synthetic auth/database routes, no hosted requests. Not hosted concurrency or auth proof.',checks},null,2)+'\n');}console.log(JSON.stringify(checks));})().catch(e=>{console.error(e);process.exitCode=1});

