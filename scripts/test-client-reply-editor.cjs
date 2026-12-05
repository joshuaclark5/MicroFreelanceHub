// After npm run build, run with playwright-core installed or PLAYWRIGHT_CORE_PATH set.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const next = require('next');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');

const routes = ['client-message-generator', 'late-payment-reply-generator', 'scope-creep-reply-generator',
  'final-file-handoff-reply-generator', 'revision-request-reply-generator'];

(async () => {
  const app = next({ dev: false, hostname: '127.0.0.1' });
  await app.prepare();
  const server = createServer(app.getRequestHandler());
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ channel: 'msedge' });
    for (const width of [320, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 },
        permissions: ['clipboard-read', 'clipboard-write'] });
      try {
        let status = 200;
        const generated = 'Generated reply with an example fee.';
        await context.route('**/*', route => {
          const req = route.request();
          const url = new URL(req.url());
          if (url.origin !== base) return route.abort();
          if (url.pathname === '/api/tools/client-message' && req.method() === 'POST') {
            return route.fulfill({ status, json: status === 200 ? { message: generated } : {} });
          }
          return req.method() === 'GET' ? route.continue() : route.abort();
        });
        const page = await context.newPage();
        for (const slug of routes) {
          status = 200;
          assert.equal((await page.goto(base + '/tools/' + slug)).status(), 200);
          const draft = page.getByRole('textbox', { name: 'Your draft reply', exact: true });
          const copy = page.getByRole('button', { name: 'Copy', exact: true });
          const generate = page.getByRole('button', { name: 'Generate reply', exact: true });
          assert.match(await draft.inputValue(), /Client Name/);
          await generate.click();
          await page.waitForFunction(value => document.querySelector('#client-reply').value === value, generated);
          const text = '  Hi Renée,\n\nHere’s the updated scope.\n  Thanks!  ';
          await draft.fill(text);
          await copy.click();
          await page.getByRole('button', { name: 'Copied', exact: true }).waitFor();
          const clipboard = await page.evaluate(() => navigator.clipboard.readText());
          assert.equal(clipboard.replace(/\r\n/g, '\n'), text);
          await draft.fill(' \n ');
          assert.equal(await copy.isDisabled(), true);
          await draft.fill(text);
          status = 503;
          await generate.click();
          await page.getByRole('alert').filter({ hasText: 'could not generate' }).waitFor();
          assert.equal(await draft.inputValue(), text);
          await page.getByRole('button', { name: /Ask for clearer direction/ }).click();
          assert.match(await draft.inputValue(), /thanks for reviewing/);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          console.log('PASS', width, slug);
        }
        await page.evaluate(() => Object.defineProperty(navigator.clipboard, 'writeText', {
          configurable: true, value: async () => { throw new Error('No clipboard access'); },
        }));
        const draft = page.getByRole('textbox', { name: 'Your draft reply' });
        const before = await draft.inputValue();
        await page.getByRole('button', { name: 'Copy', exact: true }).click();
        await page.getByRole('alert').filter({ hasText: 'copy it manually' }).waitFor();
        assert.equal(await draft.inputValue(), before);
        await draft.fill('Manual copy fallback.');
        await page.getByRole('alert').filter({ hasText: 'copy it manually' }).waitFor({ state: 'detached' });
        console.log('PASS', width, 'clipboard failure preserves editable draft');
      } finally { await context.close(); }
    }
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
    await app.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
