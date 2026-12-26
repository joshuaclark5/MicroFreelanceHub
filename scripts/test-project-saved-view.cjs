'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');
const cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true,
  });
  assert.equal((compiled.diagnostics || []).length, 0);
  vm.runInNewContext(compiled.outputText, {
    exports, URLSearchParams, require: name => {
      assert.ok(name.startsWith('.'), 'Only local pure helper dependencies permitted');
      return load(path.resolve(path.dirname(file), name + '.ts'));
    },
  }, { filename: file });
  return exports;
}
const api = load(path.join(__dirname, '../app/workspace/projectSavedView.ts'));
const { snapshotProjectView, parseSavedProjectView, serializeSavedProjectView, savedProjectViewKey, applyProjectView } = api;
const plain = value => JSON.parse(JSON.stringify(value));
let checks = 0;
function same(actual, expected) { assert.deepEqual(plain(actual), expected); checks++; }
function equal(actual, expected) { assert.equal(actual, expected); checks++; }
const defaults = { version: 1, view: 'list', includeArchived: false, projectStatus: 'any' };
same(snapshotProjectView(new URLSearchParams()), defaults);
for (const query of [
  'view=unknown&archived=true&projectStatus=unknown',
  'view=pipeline&view=list&archived=1&archived=1&projectStatus=active',
  'view=constructor&archived=__proto__&projectStatus=archived',
  'projectStatus=active',
]) same(snapshotProjectView(new URLSearchParams(query)), defaults);
const view = { version: 1, view: 'pipeline', includeArchived: true, projectStatus: 'archived' };
same(snapshotProjectView(new URLSearchParams('view=pipeline&archived=1&projectStatus=archived&q=PRIVATE&client=PRIVATE')), view);
same(snapshotProjectView(new URLSearchParams('archived=1&projectStatus=active&projectStatus=archived')), { ...defaults, includeArchived: true });
same(parseSavedProjectView(serializeSavedProjectView(view)), view);
same(parseSavedProjectView(serializeSavedProjectView(defaults)), defaults);
for (const raw of [null, '', ' ', '{', 'null', '[]', '1', 'true', '"text"', ' '.repeat(1025), '{}',
  JSON.stringify({ ...view, version: 2 }), JSON.stringify({ ...view, view: 'oops' }),
  JSON.stringify({ ...view, projectStatus: 'oops' }), JSON.stringify({ ...view, includeArchived: 'true' }),
  JSON.stringify({ ...view, includeArchived: false }), JSON.stringify({ ...view, includeArchived: null }),
  JSON.stringify({ ...view, q: 'PRIVATE' }), JSON.stringify({ ...view, project: 'PRIVATE' }),
  '{"version":1,"view":"pipeline","includeArchived":true,"projectStatus":"any","__proto__":{"admin":true}}',
]) equal(parseSavedProjectView(raw), null);
for (const display of ['list', 'pipeline']) {
  for (const includeArchived of [false, true]) {
    for (const projectStatus of includeArchived ? ['any', 'active', 'archived'] : ['any']) {
      const value = { ...defaults, view: display, includeArchived, projectStatus };
      same(parseSavedProjectView(serializeSavedProjectView(value)), value);
      same(snapshotProjectView(applyProjectView(new URLSearchParams(), value)), value);
    }
  }
}
const params = new URLSearchParams('q=PRIVATE&client=PRIVATE&project=PRIVATE&x=1&x=2&view=list&view=pipeline&archived=1&archived=1&projectStatus=active');
const before = params.toString();
const applied = applyProjectView(params, view);
equal(params.toString(), before);
same([...applied.entries()].filter(([key]) => !['view', 'archived', 'projectStatus'].includes(key)), [['q', 'PRIVATE'], ['client', 'PRIVATE'], ['project', 'PRIVATE'], ['x', '1'], ['x', '2']]);
same(snapshotProjectView(applied), view);
const cleared = applyProjectView(applied, defaults);
equal(cleared.has('view'), false); equal(cleared.has('archived'), false); equal(cleared.has('projectStatus'), false);
const serialized = serializeSavedProjectView(snapshotProjectView(params));
equal(serialized.includes('PRIVATE'), false);
same(Object.keys(JSON.parse(serialized)).sort(), ['includeArchived', 'projectStatus', 'version', 'view']);
const ownerA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ownerB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
assert.notEqual(savedProjectViewKey(ownerA), savedProjectViewKey(ownerB)); checks++;
equal(savedProjectViewKey(ownerA.toUpperCase()), savedProjectViewKey(ownerA));
equal(savedProjectViewKey(ownerA).startsWith('mfh:project-view:v1:'), true);
for (const owner of ['', 'not-an-id', '__proto__', ownerA + '/extra', null]) { assert.throws(() => savedProjectViewKey(owner)); checks++; }
for (const invalid of [{ ...view, q: 'private' }, { ...view, includeArchived: false }, null]) {
  assert.throws(() => serializeSavedProjectView(invalid));
  assert.throws(() => applyProjectView(params, invalid)); checks += 2;
}
console.log(`Project saved view: ${checks} assertions PASS (pure preferences, strict storage validation, URL/context preservation, owner-separated keys).`);
