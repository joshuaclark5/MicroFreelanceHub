const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/joshu/AppData/Roaming/npm/node_modules/openclaw/node_modules/playwright-core');
const out='artifacts/ad-landing';fs.mkdirSync(out,{recursive:true});
const base=process.env.QA_BASE_URL||'http://127.0.0.1:3191';
const slugs=['graphic-designer-service-agreement','parking-lot-striper-contract-template'];
const titles=['Agree on the scope. Then get creative.','Put the job details in writing before you start.'];
const metadata=html=>({title:html.match(/<title>(.*?)<\/title>/)?.[1],canonical:html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/)?.[1],robots:html.match(/<meta[^>]+name="robots"[^>]+content="([^"]+)"/)?.[1]||null});
(async()=>{
 const baseline={};for(const slug of slugs){const r=await fetch('https://www.microfreelancehub.com/templates/'+slug);assert.equal(r.status,200);baseline[slug]=metadata(await r.text());}
 fs.writeFileSync(out+'/seo-baseline.json',JSON.stringify(baseline,null,2));
 const browser=await chromium.launch({channel:'msedge',headless:true});const checks=[];
 try {for(const width of [320,390,1440])for(const [i,slug]of slugs.entries()){
 const context=await browser.newContext({viewport:{width,height:950}}),page=await context.newPage();
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(!['GET','HEAD'].includes(r.request().method())||/google-analytics|googletagmanager|connect.facebook/.test(u.hostname))return r.abort();return r.continue();});
 await page.goto(base+'/templates/'+slug+'?source=mfh_ten_dollar:design:a&utm_source=facebook&utm_medium=paid_social',{waitUntil:'networkidle',timeout:90000});
 await page.getByRole('heading',{level:1,name:titles[i],exact:true}).waitFor();
 assert.ok(await page.getByText('Free includes up to three saved agreements',{exact:false}).count());
 assert.ok(await page.getByText('FICTIONAL EXAMPLE',{exact:false}).count());
 const cta=page.getByRole('link',{name:'Start my free draft',exact:false}).first();
 const href=await cta.getAttribute('href');assert.ok(href.startsWith('/create?template='+slug));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),baseline[slug].canonical);
 assert.equal(await page.title(),baseline[slug].title.replace(/&amp;/g,'&'));
 await page.screenshot({path:out+'/'+slug+'-'+width+'.png',fullPage:true});
 await cta.click();await page.waitForURL('**/create?**');assert.equal(new URL(page.url()).searchParams.get('template'),slug);
 checks.push({slug,width,cta:href,overflow:false,canonicalPreserved:true,editorReached:true});await context.close();
 }}finally{await browser.close();}
 fs.writeFileSync(out+'/browser.json',JSON.stringify({base,checks,synthetic:true,mutationsBlocked:true},null,2));console.log('PASS '+checks.length+' landing layouts and template-to-editor navigations');
})().catch(e=>{console.error(e);process.exitCode=1;});
