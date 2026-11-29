const fs=require('fs'), assert=require('assert/strict');
const {chromium}=require('C:/Users/joshu/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core');
const base='http://localhost:3188';
const env=require('dotenv').parse(fs.readFileSync('.env.local'));
const host=new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname;
const owner='aaaaaaaa-aaaa-4aaa-8aaa-000000000001',id='aaaaaaaa-aaaa-4aaa-8aaa-000000000002';
const checks=[];
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true});try{
for(const width of [390,1440])for(const mode of ['ordinary','legacy','signed','billing']){
const context=await browser.newContext({viewport:{width,height:1000}}),page=await context.newPage();let writes=0;
const user={id:owner,email:'fixture@example.test',aud:'authenticated',role:'authenticated'};
const record={id,user_id:owner,title:'Synthetic fee review',client_name:'QA client',status:'Draft',price:mode==='ordinary'?200:207.8,created_at:'2026-11-28T12:00:00Z',deliverables:'Synthetic scope',line_items:[{id:'service',description:'Design service',quantity:1,amount:200},...(mode==='ordinary'?[]:[{id:'fee-auto',description:'Optional client surcharge (3.9%)',quantity:1,amount:7.8}])],client_data:{email:'fixture@example.test'},payment_type:'one_time',payment_schedule_structured:{type:'none',depositAmount:0},signed_by:mode==='signed'?'QA recipient':null};
await context.addCookies([{name:'sb-'+host.split('.')[0]+'-auth-token',value:encodeURIComponent(JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user,token_type:'bearer'})),url:base}]);
await context.route('**/*',async route=>{const q=route.request(),u=new URL(q.url());if(!['GET','HEAD'].includes(q.method())){writes++;return route.abort();}if(u.hostname===host){if(u.pathname==='/auth/v1/user')return route.fulfill({json:user});if(u.pathname==='/rest/v1/sow_documents')return route.fulfill({json:record});if(u.pathname==='/rest/v1/profiles')return route.fulfill({json:{is_pro:false}});return route.fulfill({json:[]});}if(u.origin!==base)return route.abort();if(u.pathname==='/api/stripe/subscription')return route.fulfill({json:{plan:'Professional',status:'active',cycle:'Monthly',nextDate:null,cancelAtPeriodEnd:false,canManage:true,canCancel:true}});if(u.pathname.startsWith('/api/'))return route.fulfill({status:401,json:{error:'Isolated fixture'}});return route.continue();});
await page.goto(mode==='billing'?base+'/settings':base+'/edit/'+id);
if(mode==='billing'){await page.getByRole('button',{name:'Billing',exact:true}).locator('visible=true').click();await page.getByRole('heading',{name:'Seven-day first-purchase refund'}).waitFor();assert.equal(await page.getByRole('link',{name:'Request a refund through support'}).getAttribute('href'),'/support#subscription-refunds');}
else if(mode==='signed'){await page.getByRole('heading',{name:'Keep the signed terms. Describe the addition separately.'}).waitFor();assert.equal(await page.locator('#fee-toggle').count(),0);}
else {const fee=page.locator('#fee-toggle');await fee.waitFor();assert.equal(await fee.isChecked(),mode==='legacy');assert.equal(await fee.isDisabled(),mode==='ordinary');
if(mode==='legacy'){await page.locator('form').evaluate(f=>f.requestSubmit());await page.getByText('This agreement includes an unverified card surcharge.',{exact:false}).waitFor();assert.equal(writes,0);await fee.uncheck();assert.equal(await fee.isChecked(),false);assert.equal(await fee.isDisabled(),true);}
const total=await page.getByText('Total Contract Value',{exact:true}).locator('..').innerText();assert.match(total,/\$200\.00/);}
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.equal(writes,0);checks.push({width,mode,pass:true,writes});await context.close();
}
}finally{await browser.close();fs.writeFileSync('artifacts/surcharge-editor-browser.json',JSON.stringify({scope:'Local production build; synthetic mocked auth/database; all writes blocked; not hosted auth/payment acceptance',checks},null,2));}console.log(JSON.stringify(checks));})().catch(e=>{console.error(e);process.exitCode=1});
