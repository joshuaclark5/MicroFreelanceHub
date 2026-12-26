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
const api = load(path.join(__dirname, '../app/workspace/clientSavedView.ts'));
const { snapshotClientView, parseSavedClientView, serializeSavedClientView, savedClientViewKey, applyClientView } = api;
const plain = value => JSON.parse(JSON.stringify(value));
let checks = 0;
function same(actual, expected) { assert.deepEqual(plain(actual), expected); checks++; }
function equal(actual, expected) { assert.equal(actual, expected); checks++; }
const defaults = { version: 1, sort: 'recent', openProject: 'any', clientFields: ['email', 'phone', 'activeProjects', 'updated'] };
same(snapshotClientView(new URLSearchParams()), defaults);
for (const query of [
  'sort=unknown&openProject=unknown&clientFields=invalid',
  'sort=az&sort=za&openProject=yes&openProject=no&clientFields=email&clientFields=phone',
  'sort=constructor&openProject=__proto__&clientFields=email,email',
]) same(snapshotClientView(new URLSearchParams(query)), defaults);
const view = { version: 1, sort: 'az', openProject: 'yes', clientFields: ['phone', 'updated'] };
same(snapshotClientView(new URLSearchParams('sort=az&openProject=yes&clientFields=updated,phone&q=PRIVATE&client=PRIVATE')), view);
same(snapshotClientView(new URLSearchParams('clientFields=none')), { ...defaults, clientFields: [] });
same(parseSavedClientView(serializeSavedClientView(view)), view);
same(parseSavedClientView(serializeSavedClientView(defaults)), defaults);
for (const raw of [null, '', ' ', '{', 'null', '[]', '1', 'true', '"text"', ' '.repeat(1025), '{}',
  JSON.stringify({ ...view, version: 2 }), JSON.stringify({ ...view, sort: 'oops' }),
  JSON.stringify({ ...view, openProject: 'oops' }), JSON.stringify({ ...view, clientFields: ['email', 'email'] }),
  JSON.stringify({ ...view, clientFields: ['name'] }), JSON.stringify({ ...view, clientFields: 'email' }),
  JSON.stringify({ ...view, clientFields: [null] }), JSON.stringify({ ...view, q: 'PRIVATE' }),
  JSON.stringify({ ...view, client: 'PRIVATE' }),
  '{"version":1,"sort":"az","openProject":"yes","clientFields":[],"__proto__":{"admin":true}}',
]) equal(parseSavedClientView(raw), null);
for (const sort of ['recent', 'oldest', 'az', 'za']) {
  for (const openProject of ['any', 'yes', 'no']) {
    const value = { ...defaults, sort, openProject };
    same(parseSavedClientView(serializeSavedClientView(value)), value);
  }
}
for (let bits = 0; bits < 16; bits++) {
  const clientFields = defaults.clientFields.filter((_, index) => bits & (1 << index));
  const value = { ...view, clientFields };
  same(snapshotClientView(applyClientView(new URLSearchParams(), value)), value);
}
const params = new URLSearchParams('q=PRIVATE&client=PRIVATE&x=1&x=2&sort=za&sort=oldest&openProject=no&clientFields=email');
const before = params.toString();
const applied = applyClientView(params, view);
equal(params.toString(), before);
same([...applied.entries()].filter(([key]) => !['sort', 'openProject', 'clientFields'].includes(key)), [['q', 'PRIVATE'], ['client', 'PRIVATE'], ['x', '1'], ['x', '2']]);
same(snapshotClientView(applied), view);
const cleared = applyClientView(applied, defaults);
equal(cleared.has('sort'), false); equal(cleared.has('openProject'), false); equal(cleared.has('clientFields'), false);
const serialized = serializeSavedClientView(snapshotClientView(params));
equal(serialized.includes('PRIVATE'), false);
same(Object.keys(JSON.parse(serialized)).sort(), ['clientFields', 'openProject', 'sort', 'version']);
const ownerA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ownerB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
assert.notEqual(savedClientViewKey(ownerA), savedClientViewKey(ownerB)); checks++;
equal(savedClientViewKey(ownerA.toUpperCase()), savedClientViewKey(ownerA));
for (const owner of ['', 'not-an-id', '__proto__', ownerA + '/extra', null]) { assert.throws(() => savedClientViewKey(owner)); checks++; }
for (const invalid of [{ ...view, q: 'private' }, { ...view, clientFields: ['email', 'email'] }, null]) {
  assert.throws(() => serializeSavedClientView(invalid));
  assert.throws(() => applyClientView(params, invalid)); checks += 2;
}
console.log(`Client saved view: ${checks} assertions PASS (pure preferences, strict storage validation, URL/context preservation, owner-separated keys).`);
