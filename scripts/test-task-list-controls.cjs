const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');
function load(file) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, { exports, Date, Intl, require: name => load(path.resolve(path.dirname(file), name + '.ts')) });
  return exports;
}
const { filterAndSortTasks: apply, taskListUrgency: urgency, taskSortOptions, taskStatusOptions } = load(path.resolve(__dirname, '../app/lib/taskListControls.ts'));
let assertions = 0;
function equal(actual, expected) { assertions++; assert.deepEqual(actual, expected); }
const rows = [
  { id: 'b', title: 'Task 2', status: 'open', due_date: '2026-03-08', updated_at: '2026-03-08T20:00:00Z' },
  { id: 'a', title: 'task 2', status: 'open', due_date: '2026-03-08', updated_at: '2026-03-08T20:00:00Z' },
  { id: 'c', title: 'Task 10', status: 'done', due_date: '2026-03-07', updated_at: '2026-03-09T20:00:00Z' },
  { id: 'd', title: 'Alpha', status: 'open', due_date: '2026-02-30', updated_at: 'invalid' },
  { id: 'e', title: 'Zulu', status: 'unknown', due_date: null, updated_at: null },
];
const original = JSON.stringify(rows);
const ids = (sort, status = 'any', source = rows) => Array.from(apply(source, sort, status), row => row.id);
equal(ids('due'), ['c', 'a', 'b', 'd', 'e']);
equal(ids('existing'), ['b', 'a', 'c', 'd', 'e']);
equal(ids('existing', 'open'), ['b', 'a', 'd']);
equal(ids('due-desc'), ['a', 'b', 'c', 'd', 'e']);
equal(ids('recent'), ['c', 'a', 'b', 'd', 'e']);
equal(ids('oldest'), ['a', 'b', 'c', 'd', 'e']);
equal(ids('az'), ['d', 'a', 'b', 'c', 'e']);
equal(ids('za'), ['e', 'c', 'a', 'b', 'd']);
equal(ids('due', 'open'), ['a', 'b', 'd']);
equal(ids('due', 'done'), ['c']);
equal(ids('due', 'unexpected'), []);
for (const { value } of taskSortOptions) {
  if (value !== 'existing') equal(ids(value, 'any', [...rows].reverse()), ids(value));
  equal(ids(value, 'any', []), []);
  equal(JSON.stringify(rows), original);
}
for (const bad of [null, undefined, '', 'bad', '2026-02-29', '2026-13-01', '2026-1-1', '2026-03-08T00:00:00Z']) {
  const data = [{ id: 'x', due_date: bad }, { id: 'y', due_date: '2024-02-29' }];
  equal(ids('due', 'any', data), ['y', 'x']);
  equal(ids('due-desc', 'any', data), ['y', 'x']);
}
equal(urgency({ status: 'open', due_date: '2026-03-07' }, '2026-03-08'), 'Overdue');
equal(urgency({ status: 'open', due_date: '2026-03-08' }, '2026-03-08'), 'Due today');
equal(urgency({ status: 'open', due_date: '2026-03-09' }, '2026-03-08'), 'Upcoming');
for (const status of ['done', 'unknown', undefined]) equal(urgency({ status, due_date: '2026-03-07' }, '2026-03-08'), 'Due');
equal(urgency({ status: 'open', due_date: '2026-02-30' }, '2026-03-08'), 'Due date unavailable');
equal(urgency({ status: 'open', due_date: null }, '2026-03-08'), 'No due date');
equal(urgency({ status: 'open', due_date: '2026-03-07' }, null), 'Due');
equal(Array.from(taskStatusOptions, option => option.value), ['any', 'open', 'done']);
console.log(`PASS ${assertions} task-list assertions: all sorts, status, invalid/missing dates, deterministic ties, immutable inputs and open-only urgency`);
