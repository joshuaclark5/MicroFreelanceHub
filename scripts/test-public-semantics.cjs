const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
function load(file) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
  }).outputText, { exports, require(name) {
    if (name === '@supabase/auth-helpers-nextjs') return { createClientComponentClient: () => ({}) };
    if (name === 'next/navigation') return { useSearchParams: () => new URLSearchParams() };
    if (name === 'next/link') return { default: ({ children, ...props }) => React.createElement('a', props, children) };
    if (name.includes('/components/')) return { default: () => null };
    if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name + '.ts'));
    return require(name);
  } });
  return exports;
}
const home = renderToStaticMarkup(React.createElement(load('app/HomePage.tsx').default));
assert.doesNotMatch(home, /<a\b[^>]*>\s*<button\b/, 'navigation must not nest interactive buttons');
for (const [href, label] of [['/login', 'Start Free'], ['/login?plan=starter', 'Get Started'], ['/login?plan=pro', 'Go Pro']]) {
  const anchor = [...home.matchAll(/<a\b([^>]*)>(.*?)<\/a>/gs)].find(m => m[1].includes(`href="${href}"`) && m[2] === label);
  assert.ok(anchor, label + ' remains a single named link');
  assert.match(anchor[1], /block text-center/);
  assert.match(anchor[1], /focus-visible:outline/);
}
const library = renderToStaticMarkup(React.createElement(load('app/templates/TemplatesLibraryClient.tsx').default, { templates: [], total: 0 }));
assert.doesNotMatch(library, /<main\b/, 'root layout owns the main landmark');
assert.match(library, /<div class="public-design public-library/);
assert.match(fs.readFileSync('app/layout.tsx', 'utf8'), /<main className="flex-grow">\s*\{children\}\s*<\/main>/);
console.log('PASS: actual mocked homepage/library renders preserve CTA names/destinations and one layout-owned main; no auth or network operations.');
