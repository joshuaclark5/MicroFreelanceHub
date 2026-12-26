'use strict';
// Offline, read-only actual-source regression. No repository writes.
// Usage: node test-task-updated.cjs [source-root]
// Tests actual formatter and actual shared task JSX; not a browser/full-page test.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { spawnSync } = require('node:child_process');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const req = createRequire(path.join(root, 'package.json'));
const ts = req('typescript');
const React = req('react');
const { renderToStaticMarkup } = req('react-dom/server');
const formatterPath = path.join(root, 'app/workspace/clientDisplay.ts');
const workspacePath = path.join(root, 'app/workspace/Workspace.tsx');
const formatterSource = fs.readFileSync(formatterPath, 'utf8');
const source = fs.readFileSync(workspacePath, 'utf8');
function compile(text, fileName, bindings = {}) {
  const result = ts.transpileModule(text, {
    fileName,
    reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React }
  });
  const errors = (result.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, errors.map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n')).join('\n'));
  const module = { exports: {} };
  new Function('require', 'module', 'exports', ...Object.keys(bindings), result.outputText)(
    req, module, module.exports, ...Object.values(bindings));
  return module.exports;
}
const { updatedDateLabel } = compile(formatterSource, formatterPath);
const cases = [
  ['missing', undefined, 'Not available'],
  ['null', null, 'Not available'],
  ['empty', '', 'Not available'],
  ['whitespace', '  ', 'Not available'],
  ['invalid text', 'not-a-date', 'Not available'],
  ['invalid day', '2026-02-30T10:00:00Z', 'Not available'],
  ['invalid leap day', '2025-02-29', 'Not available'],
  ['invalid month', '2026-13-01', 'Not available'],
  ['zero month', '2026-00-01', 'Not available'],
  ['zero day', '2026-01-00', 'Not available'],
  ['invalid hour', '2026-12-26T25:30:00Z', 'Not available'],
  ['invalid offset', '2026-12-26T12:00:00+25:00', 'Not available'],
  ['boolean', false, 'Not available'],
  ['object', {}, 'Not available'],
  ['array', [], 'Not available'],
  ['NaN', NaN, 'Not available'],
  ['infinity', Infinity, 'Not available'],
  ['out of range', 8640000000000001, 'Not available'],
  ['invalid Date', new Date(NaN), 'Not available'],
  ['epoch', 0, 'Jan 1, 1970'],
  ['Date object', new Date('2026-12-26T00:30:00Z'), 'Dec 26, 2026'],
  ['UTC midnight', '2026-12-26T00:30:00Z', 'Dec 26, 2026'],
  ['UTC late', '2026-12-26T23:30:00Z', 'Dec 26, 2026'],
  ['positive offset previous UTC day', '2026-12-26T00:30:00+14:00', 'Dec 25, 2026'],
  ['negative offset next UTC day', '2026-12-26T23:30:00-08:00', 'Dec 27, 2026'],
  ['year rollover', '2026-12-31T23:30:00-08:00', 'Jan 1, 2027'],
  ['unzoned ISO', '2026-12-26T00:30:00', 'Dec 26, 2026'],
  ['unzoned space', '2026-12-26 23:30:00', 'Dec 26, 2026'],
  ['date only', '2026-12-26', 'Dec 26, 2026'],
  ['trimmed', ' 2026-12-26T00:30:00Z ', 'Dec 26, 2026'],
  ['valid leap day', '2024-02-29', 'Feb 29, 2024'],
];
let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; }
  catch (e) { failed++; console.error('FAIL ' + name + ': ' + e.message); }
}
console.log('START ' + new Date().toISOString() + ' source=' + root + ' TZ=' + (process.env.TZ || '(default)'));
for (const [label, value, expected] of cases) {
  test('formatter: ' + label, () => assert.equal(updatedDateLabel(value), expected));
}
if (process.argv.includes('--tz-child')) {
  console.log('FORMATTER ' + passed + ' passed; ' + failed + ' failed');
  process.exitCode = failed ? 1 : 0;
} else {
  for (const zone of ['UTC', 'America/Los_Angeles', 'Pacific/Kiritimati']) {
    test('timezone invariant: ' + zone, () => {
      const run = spawnSync(process.execPath, [__filename, root, '--tz-child'], {
        env: { ...process.env, TZ: zone }, encoding: 'utf8', timeout: 20000
      });
      assert.ifError(run.error);
      assert.equal(run.status, 0, run.stdout + run.stderr);
      console.log(run.stdout.trim());
    });
  }
  const ast = ts.createSourceFile(workspacePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const matches = [];
  function visit(node) {
    if (ts.isJsxExpression(node) && node.expression && ts.isBinaryExpression(node.expression)
      && node.expression.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
      && /^section\s*===\s*['"]tasks['"]$/.test(node.expression.left.getText(ast))
      && ts.isJsxFragment(node.expression.right)
      && node.expression.right.getText(ast).includes('<TaskDueLabel')) matches.push(node);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  test('one actual task metadata fragment', () => assert.equal(matches.length, 1));
  if (matches.length === 1) {
    const node = matches[0];
    test('task fragment remains in shared row map', () => {
      let ancestor = node.parent, found = false;
      while (ancestor) {
        if (ts.isCallExpression(ancestor)
          && ts.isPropertyAccessExpression(ancestor.expression)
          && ancestor.expression.name.text === 'map'
          && ancestor.arguments.some(a => ts.isArrowFunction(a) && a.parameters.some(p => p.name.getText(ast) === 'row'))) found = true;
        ancestor = ancestor.parent;
      }
      assert.ok(found, 'Task metadata must be rendered by the shared row map');
      assert.match(source, /const scopedRows=taskAddress\?\(selectedTask\?\[selectedTask\]:\[\]\):data\[section\]/);
      assert.match(source, /const taskList=section==='tasks'&&!taskAddress/);
    });
    test('reuse existing formatter import', () => {
      const imported = ast.statements.filter(ts.isImportDeclaration).some(statement =>
        statement.moduleSpecifier.text === './clientDisplay'
        && statement.importClause?.namedBindings?.elements?.some(e => e.name.text === 'updatedDateLabel'));
      assert.ok(imported);
    });
    const actualExpression = node.expression.getText(ast);
    // Only unrelated due-date component is stubbed. Updated-date output must come
    // from the exact task JSX read above and the actual compiled formatter.
    const render = compile(
      'export function render(row:any, section:string, taskAddress:boolean) { const taskList=!taskAddress; const taskToday=null; const name=()=> "Synthetic project"; return (' + actualExpression + '); }',
      'extracted-actual-task.tsx',
      { React, updatedDateLabel, TaskDueLabel: () => React.createElement('span', null, 'Due date fixture') }
    ).render;
    function textOf(html) { return html.replace(/<[^>]*>/g, '').replace(/&#x27;/g, "'").replace(/&amp;/g, '&'); }
    for (const [view, taskAddress] of [['list', false], ['detail', true]]) {
      for (const [label, value, expected] of cases) {
        test('actual task JSX ' + view + ': ' + label, () => {
          const row = Object.freeze({ id: 'synthetic-task', project_id: 'synthetic-project', status: 'open', updated_at: value });
          const html = renderToStaticMarkup(render(row, 'tasks', taskAddress));
          const text = textOf(html);
          assert.ok(text.includes('Updated: ' + expected), 'Expected Updated: ' + expected + '; got ' + text);
          assert.equal((text.match(/Updated:/g) || []).length, 1, 'Exactly one updated label per task');
          assert.doesNotMatch(html, /<(input|select|textarea|button)\b/i, 'Read-only metadata only');
        });
      }
      test('missing property in ' + view, () => {
        const html = renderToStaticMarkup(render(Object.freeze({ status: 'open' }), 'tasks', taskAddress));
        assert.ok(textOf(html).includes('Updated: Not available'));
      });
    }
    test('non-task guard', () => assert.equal(renderToStaticMarkup(render({}, 'clients', false)), ''));
  }
  console.log('SUMMARY ' + passed + ' passed; ' + failed + ' failed');
  console.log('END ' + new Date().toISOString());
  process.exitCode = failed ? 1 : 0;
}
