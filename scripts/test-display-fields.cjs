const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../app/workspace/clientDisplayFields.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  reportDiagnostics: true,
});
assert.equal((compiled.diagnostics || []).length, 0);
const helpers = {};
vm.runInNewContext(compiled.outputText, { exports: helpers });
const plain = (value) => JSON.parse(JSON.stringify(value));
const all = ['email', 'phone', 'activeProjects', 'updated'];
let assertions = 0;
function equal(actual, expected) {
  assert.deepEqual(plain(actual), expected);
  assertions++;
}
const parse = (query) => helpers.parseClientFields(new URLSearchParams(query));

equal(plain(helpers.clientDisplayOptions), [
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'activeProjects', label: 'Active projects' },
  { value: 'updated', label: 'Updated' },
]);
equal(parse(''), all);
equal(parse('other=none'), all);
equal(parse('clientFields=none'), []);
equal(parse('clientFields=updated,email'), ['email', 'updated']);
equal(parse('clientFields=email,phone,activeProjects,updated'), all);
for (const query of [
  'clientFields=',
  'clientFields=unknown',
  'clientFields=name',
  'clientFields=actions',
  'clientFields=email,email',
  'clientFields=email,unknown',
  'clientFields=none,email',
  'clientFields=email,',
  'clientFields=,email',
  'clientFields=email,,phone',
  'clientFields=Email',
  'clientFields=%20email',
  'clientFields=email%20',
  'clientFields=email;phone',
  'clientFields=email&clientFields=phone',
  'clientFields=none&clientFields=none',
  'clientFields=email&clientFields=email',
]) equal(parse(query), all);

equal(helpers.serializeClientFields(all), '');
equal(helpers.serializeClientFields([...all].reverse()), '');
equal(helpers.serializeClientFields([]), 'none');
equal(helpers.serializeClientFields(['updated', 'email']), 'email,updated');
for (const fields of [['unknown'], ['none'], ['email', 'email'], ['email', 'unknown']]) {
  equal(helpers.serializeClientFields(fields), '');
}
// Exhaust every valid subset, including zero and all, for canonical round trips.
for (let mask = 0; mask < 16; mask++) {
  const fields = all.filter((_, index) => mask & (1 << index));
  const reversed = Object.freeze([...fields].reverse());
  const serialized = helpers.serializeClientFields(reversed);
  const params = new URLSearchParams();
  if (serialized) params.set('clientFields', serialized);
  equal(helpers.parseClientFields(params), fields);
  equal([...reversed], [...fields].reverse());
}
// Returned defaults are fresh arrays; callers cannot mutate future parsing.
const first = parse('');
first.pop();
equal(parse(''), all);
equal(helpers.parseClientFields({ getAll: (key) => {
  assert.equal(key, 'clientFields');
  return ['phone'];
} }), ['phone']);
console.log('PASS ' + assertions + ' display-field helper assertions; real TypeScript source compiled in memory; no provider calls.');
