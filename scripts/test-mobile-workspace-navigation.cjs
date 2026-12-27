// Synthetic, isolated component proof; not an authenticated app or production gate.
// Reads existing local dependencies only. No server, API, auth or external network.
// QA_NODE_MODULES and PLAYWRIGHT_MODULE can point to existing local installations.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const modules = process.env.QA_NODE_MODULES || path.join(root, 'node_modules');
const dep = name => require(path.join(modules, name));
const ts = dep('typescript'), React = dep('react'), { renderToStaticMarkup } = dep('react-dom/server');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const out = process.env.QA_OUT || path.join(root, 'artifacts/m26-004');
fs.mkdirSync(out, { recursive: true });
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
function compile(name) {
  const result = ts.transpileModule(read(name), {
    fileName: name, reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  assert.equal((result.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error).length, 0);
  return result.outputText;
}
const Link = ({ children, ...props }) => React.createElement('a', props, children);
const account = () => React.createElement('div', { className: 'mfh-account-control' },
  React.createElement('details', { className: 'mfh-account-menu' },
    React.createElement('summary', null, 'Account'),
    React.createElement('nav', { 'aria-label': 'Account options' },
      React.createElement('a', { href: '/settings/security' }, 'Security'))));
function loadComponent(name, overrides = {}) {
  const exports = {};
  vm.runInNewContext(compile(name), {
    exports, require: id => id.endsWith('.css') ? {} : overrides[id] || dep(id),
  }, { filename: name });
  return exports.default;
}
const Brand = loadComponent('app/components/Brand.tsx');
const Nav = loadComponent('app/components/WorkspaceNav.tsx', {
  'next/link': { default: Link }, './Brand': { default: Brand }, './AccountControl': { default: account },
});
const focusCode = compile('app/components/WorkspaceNavigationFocus.tsx');
const scripts = ['react/umd/react.development.js', 'react-dom/umd/react-dom.development.js']
  .map(name => '<script>' + fs.readFileSync(path.join(modules, name), 'utf8') + '</script>').join('');
const css = ['app/direction04.css', 'app/brand.css', 'app/components/account-menu.css', 'app/components/workspace-navigation.css']
  .map(read).join('\n');
const destinations = [
 ['/workspace','Home overview','home'], ['/workspace/clients','Clients & projects','workspace'],
 ['/workspace/tasks','Tasks','tasks'], ['/workspace/crm','Opportunities','crm'],
 ['/workspace/time','Time & timesheets','time'], ['/workspace/scheduling','Scheduling & intake','scheduling'],
 ['/workspace/invoices','Invoices','invoices'], ['/workspace/reports','Reports','reports'],
 ['/workspace/team','Team & access','team'], ['/workspace/resources','Resource planning','resources'],
 ['/workspace/connections','Connections & delivery','connections'], ['/dashboard','Agreements','agreements'],
 ['/templates','Templates','templates'], ['/settings','Settings & billing','settings'],
 ['mailto:admin@microfreelancehub.com','Help & support','help'],
];
const checks = [], errors = [], requests = [];
let browser;
async function fixture(width, active = 'home') {
 const context = await browser.newContext({ viewport: { width, height: 950 }, serviceWorkers: 'block' });
 await context.route('**/*', route => { requests.push(route.request().url()); return route.abort(); });
 const page = await context.newPage();
 page.on('pageerror', e => errors.push(e.message));
 // An intercepted loopback document gives history/location a real, isolated origin.
 await page.route('http://127.0.0.1:31997/**', route => {
  const request = route.request(), url = new URL(request.url());
  if(request.method() !== 'GET' || !['/workspace','/brand/mark.svg'].includes(url.pathname)) {
   requests.push(request.method() + ' ' + request.url());
   return route.abort();
  }
  if(url.pathname === '/brand/mark.svg') return route.fulfill({contentType:'image/svg+xml',body:read('public/brand/mark.svg')});
  return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en"><title>Navigation fixture</title><body></body></html>' });
 });
 await page.goto('http://127.0.0.1:31997/workspace');
 await page.setContent('<!doctype html><html lang="en"><head><title>Navigation fixture</title><style>*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif}button,a,summary{font-family:inherit}'+css+'</style></head><body>'+
  renderToStaticMarkup(React.createElement(Nav, { active }))+
  '<main class="d4-app-shell"><h1>Fixture home</h1><button id="outside">Outside action</button></main><div id="focus-root"></div>'+scripts+'</body></html>');
 await page.evaluate(code => {
   window.fixturePathname = location.pathname;
   const exports = {};
   new Function('exports','require',code)(exports, id => {
     if(id === 'react') return React;
     if(id === 'next/navigation') return { usePathname: () => window.fixturePathname };
     throw Error('Unexpected focus dependency: '+id);
   });
   const Focus = exports.default, root = ReactDOM.createRoot(document.getElementById('focus-root'));
   window.renderFocus = () => ReactDOM.flushSync(() => root.render(React.createElement(Focus)));
   window.renderFocus();
   window.outsideClicks = 0;
   document.getElementById('outside').onclick = () => window.outsideClicks++;
   document.addEventListener('click', event => {
     const link = event.target.closest('a[href]');
     if(!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
     event.preventDefault();
     if(!link.href.startsWith(location.origin)) return;
     history.pushState({}, '', link.href);
     window.fixturePathname = location.pathname;
     if(!window.delayHeading) document.querySelector('main').innerHTML = '<h1>Fixture destination</h1><button id="after">After heading</button>';
     else document.querySelector('main').innerHTML = '<p>Loading fixture</p>';
     window.renderFocus();
   });
   window.fixtureReady = true;
 }, focusCode);
 await page.waitForFunction(() => window.fixtureReady);
 return { context, page, menu: page.locator('.suite-workspace-menu'), summary: page.locator('.suite-workspace-menu>summary') };
}
async function noOverflow(page) {
 const overflow = await page.evaluate(() => ({
  width: innerWidth, scroll: document.documentElement.scrollWidth,
  elements: Array.from(document.querySelectorAll('body *')).filter(el => el.getBoundingClientRect().right > innerWidth).slice(0,8).map(el => el.className),
 }));
 assert.ok(overflow.scroll <= overflow.width, 'No horizontal overflow: ' + JSON.stringify(overflow));
}
(async () => {
 browser = await chromium.launch({ channel: process.env.QA_BROWSER_CHANNEL || 'msedge', headless: true });
 for (const width of [320, 390, 900, 901, 1440]) {
  const { context, page, menu, summary } = await fixture(width);
  const mobile = width <= 900;
  assert.equal(await summary.isVisible(), mobile);
  const nav = page.getByRole('navigation', { name: mobile ? 'Mobile workspace' : 'Workspace', exact: true });
  const primary = page.locator(mobile ? '.suite-mobile-context .suite-navigation-primary' : '.d4-sidebar>.suite-navigation-primary');
  assert.ok(await primary.isVisible()); assert.equal(await primary.getAttribute('href'), '/create');
  if(mobile) {
   assert.equal(await page.locator('.suite-current-location strong').innerText(), 'Home overview');
   assert.equal(await summary.getAttribute('aria-label'), 'Workspace menu');
   assert.equal(await menu.getAttribute('open'), null);
   await summary.focus(); await page.keyboard.press('Enter');
   const cdp = await context.newCDPSession(page);
   const tree = await cdp.send('Accessibility.getFullAXTree');
   const trigger = tree.nodes.find(node => node.name?.value === 'Workspace menu');
   assert.ok(trigger, 'Named workspace disclosure in browser accessibility tree: ' + JSON.stringify(tree.nodes.filter(node=>node.name?.value?.includes('Menu')).map(node=>({role:node.role,name:node.name,properties:node.properties}))));
   assert.equal(trigger.properties?.find(property => property.name === 'expanded')?.value.value, true);
   await cdp.detach();
   await page.keyboard.press('Tab');
   assert.notEqual(await page.locator(':focus').getAttribute('data-workspace-menu-close'), null);
   await page.keyboard.press('Shift+Tab');
   assert.ok(await summary.evaluate(el => el === document.activeElement));
   await page.keyboard.press('Tab');
   await page.keyboard.press('Enter');
   assert.equal(await menu.getAttribute('open'), null);
   assert.ok(await summary.evaluate(el => el === document.activeElement));
   await summary.press('Space'); await page.keyboard.press('Escape');
   assert.equal(await menu.getAttribute('open'), null);
   assert.ok(await summary.evaluate(el => el === document.activeElement));
   await summary.click();
  }
  const actual = await nav.locator('a').evaluateAll(links => links.map(a => [a.getAttribute('href'), a.textContent]));
  assert.deepEqual(actual, destinations.map(([href,label]) => [href,label]), 'All canonical destinations unchanged');
  assert.equal(await nav.locator('[aria-current="page"]').innerText(), 'Home overview');
  await noOverflow(page);
  if(mobile) {
   const contextBox = await page.locator('.suite-mobile-context').boundingBox();
   const navBox = await nav.boundingBox();
   assert.ok(contextBox.y + contextBox.height <= navBox.y, 'Location and primary action stay above the expanded menu');
   assert.ok(contextBox.y + contextBox.height < 950, 'Primary action remains in the initial viewport');
   // Long menu scroll and keyboard reachability, including the final support link.
   await nav.getByRole('link', { name: 'Home overview', exact: true }).focus();
   for(let n=1;n<destinations.length;n++) await page.keyboard.press('Tab');
   assert.equal(await page.locator(':focus').getAttribute('href'), 'mailto:admin@microfreelancehub.com');
   await page.keyboard.press('Escape');
   assert.ok(await summary.evaluate(el => el === document.activeElement));
   await summary.click();
   await page.locator('#outside').click();
   assert.equal(await menu.getAttribute('open'), null);
   assert.ok(await summary.evaluate(el => el === document.activeElement));
   assert.equal(await page.evaluate(() => window.outsideClicks), 1, 'Outside action not swallowed');
   await summary.click();
   await summary.click();
   assert.equal(await menu.getAttribute('open'), null);
   assert.ok(await summary.evaluate(el => el === document.activeElement));
   await summary.click();
   // Focus can move normally, not trapped as if this were a modal dialog.
   await nav.getByRole('link', { name: 'Help & support', exact: true }).focus();
   await page.keyboard.press('Tab');
   assert.equal(await page.locator(':focus').getAttribute('href'), '/create');
   await page.keyboard.press('Escape');
   await summary.click();
  }
  await page.screenshot({ path: path.join(out, 'navigation-'+width+'.png'), fullPage: true });
  checks.push({ width, canonicalDestinations: true, visiblePrimary: true, noOverflow: true, disclosureKeyboard: mobile });
  await context.close();
 }
 // Every supported active destination must still be named when the menu is closed.
 for(const [href,label,active] of destinations.filter(d => !['templates','help'].includes(d[2]))) {
  const {context,page} = await fixture(390,active);
  assert.equal(await page.locator('.suite-current-location strong').innerText(),label);
  assert.equal(await page.locator('.d4-workspace-label span').textContent(), 'Current location: '+label);
  assert.equal(await page.locator('.suite-workspace-menu [aria-current="page"]').getAttribute('href'),href);
  await context.close();
 }
 checks.push({ all13CurrentLocations: true });
 {
  const {context,page,menu,summary} = await fixture(390,'connections');
  await summary.click();
  await page.evaluate(() => {
   // Double computed sizes once, not multiplicatively through nested spans.
   const sizes = Array.from(document.querySelectorAll('body *'))
    .map(el => [el, parseFloat(getComputedStyle(el).fontSize)]);
   sizes.forEach(([el, size]) => el.style.setProperty('font-size', (size * 2) + 'px', 'important'));
  });
  await noOverflow(page);
  const brandBox = await page.locator('.suite-mobile-header>.d4-brand').boundingBox();
  const menuBox = await summary.boundingBox();
  assert.ok(brandBox.x + brandBox.width <= menuBox.x || brandBox.y + brandBox.height <= menuBox.y, 'Brand and menu do not overlap at 200 percent text size');
  const contextBox = await page.locator('.suite-mobile-context').boundingBox();
  const navBox = await page.getByRole('navigation',{name:'Mobile workspace',exact:true}).boundingBox();
  assert.ok(contextBox.y + contextBox.height <= navBox.y, 'Location and primary remain above menu at 200 percent');
  await page.screenshot({path:path.join(out,'navigation-text-200.png'),fullPage:true});
  await page.getByRole('link',{name:'Help & support',exact:true}).last().focus();
  await page.keyboard.press('Escape');
  assert.ok(await summary.evaluate(el=>el===document.activeElement));
  await context.close();
  checks.push({ enlargedTextNoHorizontalOverflow: true });
 }
 {
  const {context,page,menu,summary} = await fixture(390);
  await summary.click();
  await page.getByRole('navigation',{name:'Mobile workspace',exact:true}).getByRole('link',{name:'Tasks',exact:true}).focus();
  await page.setViewportSize({width:1440,height:950});
  await page.waitForFunction(()=>document.activeElement?.matches('.d4-sidebar nav a[aria-current="page"]'));
  assert.equal(await menu.getAttribute('open'),null);
  await page.setViewportSize({width:390,height:950});
  assert.equal(await menu.getAttribute('open'),null);
  await context.close();
  checks.push({ breakpointClosesAndFocusesVisibleDesktopDestination: true });
 }
 for(const delayed of [false,true]) {
  const {context,page,menu,summary} = await fixture(390);
  await page.evaluate(value=>{window.delayHeading=value},delayed);
  await summary.click();
  await page.getByRole('navigation',{name:'Mobile workspace',exact:true}).getByRole('link',{name:delayed?'Tasks':'Home overview',exact:true}).click();
  assert.equal(await menu.getAttribute('open'),null);
  if(delayed) {
   assert.ok(await summary.evaluate(el=>el===document.activeElement));
   await page.evaluate(()=>{document.querySelector('main').innerHTML='<h1>Delayed fixture destination</h1>'});
  }
  await page.waitForFunction(()=>document.activeElement?.tagName==='H1');
  assert.equal(await page.locator('main h1').getAttribute('tabindex'),'-1');
  await summary.focus();
  assert.equal(await page.locator('main h1').getAttribute('tabindex'),null);
  await context.close();
 }
 checks.push({ sameRouteAndDelayedRouteHeadingHandoffPreserved: true });
 for(const replaceFallback of [true,false]) {
  const {context,page,summary} = await fixture(390);
  await page.evaluate(()=>{window.delayHeading=true});
  await summary.click();
  await page.getByRole('navigation',{name:'Mobile workspace',exact:true}).getByRole('link',{name:'Tasks',exact:true}).click();
  await page.evaluate(()=>{document.querySelector('main').innerHTML='<section aria-busy="true"><h1>Loading destination</h1></section>'});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.ok(await summary.evaluate(el=>el===document.activeElement),'Loading fallback must not consume focus handoff');
  assert.equal(await page.locator('main h1').getAttribute('tabindex'),null);
  await page.evaluate(replace=>{
   if(replace) document.querySelector('main').innerHTML='<h1>Final destination</h1>';
   else {document.querySelector('main h1').textContent='Final destination';document.querySelector('main section').setAttribute('aria-busy','false');}
  },replaceFallback);
  await page.waitForFunction(()=>document.activeElement?.tagName==='H1'&&document.activeElement.textContent==='Final destination');
  await context.close();
 }
 checks.push({ suspenseFallbackDoesNotConsumeFocus: true, busyAttributeReadinessObserved: true });
 for(const userMoved of [false,true]) {
  const {context,page,summary} = await fixture(390);
  await summary.click();
  await page.getByRole('navigation',{name:'Mobile workspace',exact:true}).getByRole('link',{name:'Tasks',exact:true}).click();
  await page.waitForFunction(()=>document.activeElement?.tagName==='H1');
  if(userMoved) await summary.focus();
  await page.evaluate(()=>{document.querySelector('main').innerHTML='<h1>Replacement destination</h1>'});
  if(userMoved) {
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   assert.ok(await summary.evaluate(el=>el===document.activeElement),'User focus movement cancels recovery');
  } else await page.waitForFunction(()=>document.activeElement?.textContent==='Replacement destination');
  await context.close();
 }
 checks.push({ replacedFocusedHeadingRecovered: true, userFocusMovementCancelsRecovery: true });


 {
  const {context,page,summary} = await fixture(390);
  await page.evaluate(()=>{window.delayHeading=true});
  await summary.click();
  await page.getByRole('navigation',{name:'Mobile workspace',exact:true}).getByRole('link',{name:'Tasks',exact:true}).click();
  await page.evaluate(()=>{
   const dialog=document.createElement('dialog');
   dialog.innerHTML='<button>Modal action</button>';document.body.append(dialog);dialog.showModal();
   document.querySelector('main').innerHTML='<h1>Destination under modal</h1>';
  });
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.ok(await page.locator('dialog').evaluate(el=>el.contains(document.activeElement)));
  assert.equal(await page.locator('main h1').getAttribute('tabindex'),null);
  await context.close();
  checks.push({ modalFocusGuardPreserved: true });
 }
 {
  const {context,page,menu,summary} = await fixture(390);
  await summary.click();
  await page.getByRole('navigation',{name:'Mobile workspace',exact:true}).getByRole('link',{name:'Help & support',exact:true}).click();
  assert.equal(await menu.getAttribute('open'),null);
  assert.ok(await summary.evaluate(el=>el===document.activeElement));
  // Account disclosure keeps its own native keyboard behavior and styling.
  const accountSummary = page.locator('.suite-mobile-header .mfh-account-menu>summary');
  await accountSummary.focus(); await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.suite-mobile-header .mfh-account-menu').getAttribute('open'),null);
  assert.ok(await accountSummary.evaluate(el=>el===document.activeElement));
  await summary.click();
  await page.evaluate(()=>{
   const dialog=document.createElement('dialog');
   dialog.innerHTML='<button>Modal action</button>'; document.body.append(dialog); dialog.showModal();
  });
  await page.getByRole('button',{name:'Modal action',exact:true}).click();
  assert.equal(await menu.getAttribute('open'),null);
  assert.ok(await page.locator('dialog').evaluate(el=>el.contains(document.activeElement)));
  await page.evaluate(()=>{document.querySelector('.suite-workspace-menu').open=true});
  await page.keyboard.press('Escape');
  assert.notEqual(await menu.getAttribute('open'),null,'Modal Escape must not dismiss the background menu');
  await context.close();
  checks.push({ supportDismissalFocusReturn: true, accountEscapePreserved: true, modalPointerAndEscapeOwnership: true });
 }
 assert.deepEqual(errors,[], 'No component browser errors');
 assert.deepEqual(requests, [], 'No unexpected requests, API calls or mutations');
 console.log('PASS '+checks.length+' focused synthetic navigation groups');
})().catch(error=>{checks.push({error:String(error),stack:error.stack});console.error(error);process.exitCode=1})
.finally(async()=>{
 if(browser) await browser.close();
 fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({
  scope:'Isolated actual navigation and focus components; synthetic Link/router/account; real React, CSS, Edge keyboard/layout. All network intercepted. Not full app, auth, assistive-technology or production proof.',
  checks,errors,blockedRequests:requests.length
 },null,2));
});
