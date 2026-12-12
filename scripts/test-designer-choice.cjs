// Local browser component test: no backend, analytics provider, AI or payment requests.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const slug = 'graphic-designer-service-agreement';
const editor = '/create?template=' + slug;
const read = p => fs.readFileSync(p, 'utf8');
const transpile = p => ts.transpileModule(read(p), { compilerOptions: {
  module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, jsxFactory: 'React.createElement',
  jsxFragmentFactory: 'React.Fragment', target: ts.ScriptTarget.ES2020,
}}).outputText;
const modules = Object.fromEntries(['app/components/DesignerAgreementChoice.tsx','app/create/page.tsx',
  'app/lib/agreementEvents.ts','app/lib/templateType.ts','app/lib/agreementDraft.ts'].map(f => [path.parse(f).name,transpile(f)]));
modules.login = transpile('app/login/page.tsx');
modules.authDestination = transpile('app/lib/authDestination.ts');
function loadFixture(file, imports) {
  const exports = {};
  new Function('exports','require',transpile(file))(exports, id => imports[id]);
  return exports;
}
const auth = loadFixture('app/lib/authDestination.ts', {});
for (const next of ['https://other.test/', editor, editor+'&mode=designer-ai&extra=1']) {
  assert.equal(auth.getAuthDestination(new URLSearchParams({next})), null);
}
const callback = loadFixture('app/auth/callback/route.ts', {
  '../../lib/authDestination':auth,
  '@supabase/auth-helpers-nextjs':{createRouteHandlerClient:()=>({auth:{getUser:async()=>({data:{user:{id:'fixture'}}})}})},
  '@supabase/supabase-js':{createClient:()=>({})}, 'next/headers':{cookies:()=>({})},
  'next/server':{NextResponse:{redirect:url=>url}},
  '../../lib/profileAttribution':{requestAttributionOptedOut:()=>true}
});
const vendor = ['react','react-dom'].map(pkg => read(path.join(path.dirname(require.resolve(pkg)), 'umd',pkg+'.production.min.js'))).join('\n');
async function mount(page, paid) {
  await page.addScriptTag({content:vendor});
  await page.evaluate(({modules, paid, editor}) => {
    const params = new URLSearchParams(location.search);
    const empty = () => null;
    const db = {auth:{signInWithPassword:async()=>({error:null}),getUser:async()=>({data:{user:paid?{id:'fixture'}:null}})},
      from(table){return { select(){return this}, eq(){return this}, single:async()=>({data:table==='profiles'?{is_pro:paid}:
        {title:'Graphic Designer',deliverables:'Two revision rounds'}}) }}};
    const require = id => {
      if(id.endsWith('trackingClient')) return {getAuthAttribution:()=>({}),attributionOptedOut:()=>true};
      if(id==='react') return React;
      if(id==='next/link') return {default: props => React.createElement('a',props)};
      if(id==='next/navigation') return {useSearchParams:()=>params,useRouter:()=>({})};
      if(id.includes('auth-helpers')) return {createClientComponentClient:()=>db};
      const name=id.split('/').pop();
      if(modules[name]) {const e={};new Function('exports','require',modules[name])(e,require);return e;}
      return new Proxy({},{get:()=>empty});
    };
    const Component = require(location.pathname==='/create'?'page':location.pathname==='/login'?'login':'DesignerAgreementChoice').default;
    window.gtag=(...args)=>sessionStorage.setItem('event',JSON.stringify(args));
    ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(Component,{editor}));
  },{modules,paid,editor});
}
(async()=>{
  const css=(await require('postcss')([require('tailwindcss')('./tailwind.config.js')]).process(read('app/globals.css'),{from:undefined})).css
    + ['brand','direction04','sitewide-design','public-design'].map(f=>read('app/'+f+'.css')).join('\n');
  const browser=await chromium.launch({channel:'msedge',headless:true});
  try {
    for(const width of [320,390,1440]) for(const [choice,paid] of [['manual',false],['ai',false],['ai',true]]) {
      const page=await browser.newPage({viewport:{width,height:900}});
      const errors=[]; page.on('pageerror',e=>errors.push(String(e)));
      await page.route('**/*',route=>route.request().method()==='GET' && new URL(route.request().url()).origin==='http://pilot.test'
        ? route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width"><style>'+css+'</style><main class="public-design p-5" id="root"></main>'})
        : route.abort());
      await page.goto('http://pilot.test/templates/'+slug); await mount(page,paid);
      await page.getByRole('link',{name:'Use paid AI assistance'}).waitFor();
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').innerText(),'Use paid AI assistance');
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').innerText(),'Edit manually for free');
      const link=page.getByRole('link',{name:choice==='ai'?'Use paid AI assistance':'Edit manually for free'});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await link.click(); assert.equal(new URL(page.url()).search,'?template='+slug+(choice==='ai'?'&mode=designer-ai':''));
      assert.deepEqual(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('event'))),['event','designer_'+choice+'_selected',{event_category:'agreement_workflow'}]);
      await mount(page,paid);
      const draft=page.getByPlaceholder('Start typing your agreement here...');
      await draft.waitFor(); assert.equal(await draft.inputValue(),'Two revision rounds');
      const back=page.getByRole('button',{name:'Continue manually for free'});
      if(choice==='ai' && !paid) {
        const login = await page.getByRole('link',{name:'Already subscribed? Sign in'}).getAttribute('href');
        await back.click(); assert.equal(await draft.inputValue(),'Two revision rounds');
        await page.goto('http://pilot.test'+login); await mount(page,false);
        await page.locator('input[type=email]').fill('subscriber@example.test');
        await page.locator('input[type=password]').fill('fixture-only-password');
        await page.locator('button[type=submit]').click();
        await page.waitForURL('**/auth/callback?**');
        const target = await callback.GET(new Request(page.url()));
        assert.equal(target.href,'http://pilot.test'+editor+'&mode=designer-ai');
        await page.goto(target.href); await mount(page,true);
        await page.getByLabel('AI editing instructions').waitFor();
        assert.equal(await draft.inputValue(),'Two revision rounds');
      }
      else assert.equal(await back.count(),0);
      assert.equal(await page.getByLabel('AI editing instructions').count(),Number(choice==='ai'));
      if(paid) {await page.getByRole('button',{name:'Close AI'}).click();assert.equal(await draft.inputValue(),'Two revision rounds');}
      assert.deepEqual(errors,[]); await page.close();
      console.log('PASS',width,choice,paid?'subscribed':'guest');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
