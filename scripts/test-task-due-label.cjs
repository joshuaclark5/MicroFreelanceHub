const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

// Transpile only the assigned component and its existing pure helpers in memory.
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  let source = fs.readFileSync(file, 'utf8');
  if (file.endsWith('Workspace.tsx')) source = "import { taskListUrgency } from '../lib/taskListControls';\nimport { validTaskDate } from '../lib/overviewTasks';\n" + source.slice(source.indexOf('type TaskDueLabelProps'), source.indexOf('export default function Workspace')).replace('function TaskDueLabel', 'export default function TaskDueLabel');
  const result = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  });
  vm.runInNewContext(result.outputText, {
    exports, Date, Intl,
    require: name => name.startsWith('.')
      ? load(path.resolve(path.dirname(file), name + '.ts'))
      : require(name),
  }, { filename: file });
  return exports;
}
const Component = load(path.resolve(__dirname, '../app/workspace/Workspace.tsx')).default;
const render = props => renderToStaticMarkup(React.createElement(Component, props));
let assertions = 0;
function equal(actual, expected) { assertions++; assert.equal(actual, expected); }
function expected(label, date) {
  return '<span class="task-due-label">' + label +
    (date ? ': <time dateTime="' + date + '">' + date + '</time>' : '') + '</span>';
}
const today = '2026-12-26';
for (const [dueDate, label] of [
  ['2026-12-25', 'Overdue'], [today, 'Due today'], ['2026-12-27', 'Upcoming'],
  ['2024-02-29', 'Overdue'], ['2027-01-01', 'Upcoming'],
]) {
  equal(render({ dueDate, status: 'open', today }), expected(label, dueDate));
}
for (const status of ['done', 'unknown', undefined, null, '', 'OPEN', 'archived']) {
  for (const dueDate of ['2026-12-25', today, '2026-12-27']) {
    equal(render({ dueDate, status, today }), expected('Due', dueDate));
  }
}
for (const status of ['open', 'done', 'unknown', undefined]) {
  for (const dueDate of [undefined, null, '']) {
    equal(render({ dueDate, status, today }), expected('No due date'));
  }
  for (const dueDate of [
    'invalid', '2026-02-29', '2026-02-30', '2026-13-01', '2026-00-01',
    '2026-12-32', '2026-1-1', '2026-12-26T00:00:00Z', ' ',
    '<script>alert(1)</script>',
  ]) {
    equal(render({ dueDate, status, today }), expected('Due date unavailable'));
  }
}
for (const clock of [null, '', 'invalid', '2026-02-30']) {
  equal(render({ dueDate: '2026-12-25', status: 'open', today: clock }),
    expected('Due', '2026-12-25'));
}
// Same null prop is stable for server/initial client render; the shared parent
// clock subsequently changes urgency without changing the valid raw date.
const props = { dueDate: today, status: 'open', today: null };
const initialMarkup = render(props);
equal(initialMarkup, expected('Due', today));
equal(render(props), initialMarkup);
equal(render({ ...props, today }), expected('Due today', today));
equal(render({ ...props, today: '2026-12-27' }), expected('Overdue', today));
equal(render({ ...props, today: '2026-12-25' }), expected('Upcoming', today));
equal(render(props), initialMarkup);
console.log('PASS ' + assertions + ' TaskDueLabel assertions: semantic raw dates, open-only urgency, invalid/missing dates, deterministic initial markup and parent-clock transitions.');
