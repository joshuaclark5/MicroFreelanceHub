const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ts = require('typescript');

const file = path.join(__dirname, '../app/workspace/clientDisplay.ts');
const exportsObject = {};
const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  reportDiagnostics: true,
});
assert.equal((compiled.diagnostics || []).length, 0);
vm.runInNewContext(compiled.outputText, { exports: exportsObject, Date, Intl });
const { activeProjectCount, updatedDateLabel } = exportsObject;
assert.deepEqual(Object.keys(exportsObject).sort(), ['activeProjectCount', 'updatedDateLabel']);

const projects = Object.freeze([
  { client_id: 'client-a', status: 'active' },
  { client_id: 'client-a', status: 'active' },
  { client_id: 'client-a', status: 'archived' },
  { client_id: 'client-a', status: 'completed' },
  { client_id: 'client-a', status: 'unknown' },
  { client_id: 'client-a', status: 'Active' },
  { client_id: 'client-a', status: 'active ' },
  { client_id: 'client-a' },
  { client_id: 'client-b', status: 'active' },
  { status: 'active' },
  {},
].map(Object.freeze));
const before = JSON.stringify(projects);
assert.equal(activeProjectCount('client-a', projects), 2);
assert.equal(activeProjectCount('client-b', projects), 1);
assert.equal(activeProjectCount('missing', projects), 0);
assert.equal(activeProjectCount('', projects), 0);
assert.equal(activeProjectCount('client-a', Object.freeze([])), 0);
assert.equal(JSON.stringify(projects), before);

const originalTimezone = process.env.TZ;
try {
  for (const timezone of ['UTC', 'America/Los_Angeles', 'Asia/Tokyo']) {
    process.env.TZ = timezone;
    for (const value of [
      '2026-12-25T00:30:00Z',
      '2026-12-25',
      '2026-12-25T00:30:00',
      '2026-12-25 00:30:00',
      'December 25, 2026',
      '2026-12-24T20:30:00-04:00',
      '2026-12-26T02:30:00+03:00',
      Date.UTC(2026, 11, 25),
    ]) assert.equal(updatedDateLabel(value), 'Dec 25, 2026', String(value));
    assert.equal(updatedDateLabel(0), 'Jan 1, 1970');
    for (const value of [
      undefined, null, '', '   ', 'not-a-date', 'Invalid Date',
      '2026-13-25T00:00:00Z', '2026-12-32', '2026-02-30',
      '2026-02-29T12:00:00Z', NaN, Infinity, -Infinity,
      8.64e15 + 1, true, false, {}, [], Symbol('date'), 1n, new Date(NaN),
    ]) {
      assert.equal(updatedDateLabel(value), 'Not available', String(value));
    }
  }
} finally {
  if (originalTimezone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimezone;
}
const date = Object.freeze(new Date('2026-12-25T12:34:56Z'));
const timestampBefore = date.getTime();
assert.equal(updatedDateLabel(date), 'Dec 25, 2026');
assert.equal(date.getTime(), timestampBefore);
assert.equal(updatedDateLabel(date), updatedDateLabel(date));
console.log('PASS client display: exact active counts, unknown statuses, missing/invalid dates, UTC timezone boundaries, and immutable inputs.');
