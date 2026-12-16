const fs=require('fs'),assert=require('assert/strict');
const {chromium}=require('C:/Users/joshu/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core');
const base='http://localhost:3188',host=new URL(require('dotenv').parse(fs.readFileSync('.env.local')).NEXT_PUBLIC_SUPABASE_URL).hostname;
const owner='aaaaaaaa-aaaa-4aaa-8aaa-000000000001',id='aaaaaaaa-aaaa-4aaa-8aaa-000000000002',checks=[];
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
for(const width of [390,1440])for(const mode of ['duplicate','legacy-import','v2-import']){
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
if(q.method()==='POST'){inserts++;const data=q.postDataJSON();assert.equal(data.user_id,owner);assert.equal(rows.some(r=>r.id===data.id),false);rows.push({...data,created_at:original.created_at});return route.abort('failed');}
if(q.method()==='GET'){const filter=u.searchParams.get('id');if(filter){assert.equal(u.searchParams.get('user_id'),'eq.'+owner);if(fail&&inserts)return route.fulfill({status:503,json:{message:'Synthetic unavailable'}});const found=rows.find(r=>'eq.'+r.id===filter);return route.fulfill({json:q.headers().accept?.includes('vnd.pgrst.object')?(found||null):(found?[found]:[])});}return route.fulfill({json:rows});}
}
if(!['GET','HEAD'].includes(q.method())){unexpectedWrites++;return route.abort();}return route.fulfill({json:[]});}
if(u.origin!==base)return route.abort();if(u.pathname.startsWith('/api/'))return route.fulfill({status:401,json:{error:'Fixture only'}});if(!['GET','HEAD'].includes(q.method())){unexpectedWrites++;return route.abort();}return route.continue();});
await page.goto(base+'/dashboard');await page.getByRole('link',{name:'Open Synthetic Alpha',exact:true}).waitFor();
let storage,key;
if(mode==='duplicate'){storage='sessionStorage';key=`mfh:duplicate:${owner}:${id}`;await page.getByText('More actions',{exact:true}).first().click();await page.getByRole('button',{name:'Duplicate',exact:true}).first().click();await page.waitForFunction(()=>document.querySelector('button')&&!Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='Duplicate')?.disabled);assert.equal(alerts.length,1);}
else{storage='localStorage';key='pendingSOW';const draft={title:'Synthetic import',client_name:'QA client',line_items:original.line_items,...(mode==='v2-import'?{version:2,id:'bbbbbbbb-bbbb-4bbb-8bbb-000000000001',price:100}: {})};await page.evaluate(d=>localStorage.setItem('pendingSOW',JSON.stringify(d)),draft);await page.reload();await page.getByRole('alert').filter({hasText:'draft could not be saved'}).waitFor();}
assert.equal(inserts,1);const pending=await page.evaluate(({storage,key})=>JSON.parse(window[storage].getItem(key)),{storage,key});assert.ok(pending);const savedId=pending.import_id||pending.id;assert.equal(rows[2].id,savedId);if(mode==='v2-import')assert.equal(savedId,'bbbbbbbb-bbbb-4bbb-8bbb-000000000001');
fail=false;await page.reload();await page.getByRole('link',{name:'Open Synthetic Alpha',exact:true}).waitFor();
if(mode==='duplicate'){await page.getByText('More actions',{exact:true}).first().click();await page.getByRole('button',{name:'Duplicate',exact:true}).first().click();
}
await page.waitForFunction(({storage,key})=>window[storage].getItem(key)===null,{storage,key});assert.equal(inserts,1);assert.equal(rows.length,3);assert.equal(unexpectedWrites,0);assert.equal(await page.getByRole('link',{name:'Open '+rows[2].title,exact:true}).count(),1);
checks.push({width,mode,lostResponseRecoveryAtQuota:true,stableIdentity:true,insertRequests:inserts,hostedWrites:0});await context.close();
}
}finally{await browser.close();fs.writeFileSync('artifacts/agreement-retry-browser.json',JSON.stringify({at:new Date().toISOString(),scope:'Local production build; isolated synthetic auth/database routes, no hosted requests. Not hosted concurrency or auth proof.',checks},null,2)+'\n');}console.log(JSON.stringify(checks));})().catch(e=>{console.error(e);process.exitCode=1});

