import test from 'node:test';
import assert from 'node:assert/strict';
import { filterProjects, projectStatusOptions, filterTasksByDueDate } from '../app/workspace/projectList.ts';

const tasks = (...days) => days.map(due_date => ({ status: 'open', due_date }));

test('project filters preserve scope, identity and order without mutating input', () => {
  const rows = Object.freeze([{ id: 'b', status: 'active' }, { id: 'a', status: 'archived' },
    { id: 'c', status: 'active' }].map(row => Object.freeze(row)));
  assert.deepEqual(projectStatusOptions.map(o => o.value), ['any', 'active', 'archived']);
  assert.deepEqual(filterProjects(rows, 'any'), rows);
  assert.deepEqual(filterProjects(rows, 'active'), [rows[0], rows[2]]);
  assert.equal(filterProjects(rows, 'archived')[0], rows[1]);
  assert.deepEqual(filterProjects(rows.slice(1, 2), 'active'), []);
  assert.deepEqual(filterProjects([], 'any'), []);
  assert.deepEqual(filterProjects(rows, 'unknown'), []);
});

test('overdue excludes today, done, undated, invalid and unrelated date fields', () => {
  const rows = [...tasks('2024-02-29', '2024-03-01', '2024-03-02', null, '', '2024-02-30', '2024-02-28T00:00Z'),
    { status: 'done', due_date: '2024-02-28' }, { status: 'open', created_at: '2024-02-01' }];
  assert.deepEqual(filterTasksByDueDate(rows, 'any', '2024-03-01'), rows);
  assert.deepEqual(filterTasksByDueDate(rows, 'overdue', '2024-03-01'), [rows[0]]);
});

test('the same instant respects local midnight rather than UTC date', () => {
  const original = process.env.TZ;
  try {
    const now = new Date('2026-03-01T02:00:00Z');
    const rows = tasks('2026-02-28', '2026-03-01');
    process.env.TZ = 'America/Chicago';
    assert.deepEqual(filterTasksByDueDate(rows, 'overdue', now), []);
    assert.deepEqual(filterTasksByDueDate(rows, 'this-month', now), [rows[0]]);
    process.env.TZ = 'Asia/Tokyo';
    assert.deepEqual(filterTasksByDueDate(rows, 'overdue', now), [rows[0]]);
    assert.deepEqual(filterTasksByDueDate(rows, 'this-month', now), [rows[1]]);
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});

test('Monday through Sunday includes both endpoints across the year boundary', () => {
  const rows = tasks('2025-12-28', '2025-12-29', '2026-01-04', '2026-01-05', null);
  for (const day of ['2025-12-29', '2026-01-04']) {
    assert.deepEqual(filterTasksByDueDate(rows, 'this-week', day), rows.slice(1, 3));
  }
});

test('calendar month includes completed tasks and leap day, not impossible dates', () => {
  const rows = tasks('2024-01-31', '2024-02-01', '2024-02-29', '2024-02-30', '2024-03-01');
  rows[1].status = 'done';
  assert.deepEqual(filterTasksByDueDate(rows, 'this-month', '2024-02-14'), rows.slice(1, 3));
  assert.deepEqual(filterTasksByDueDate(rows, 'this-month', new Date(NaN)), []);
});

test('custom range is inclusive; incomplete, invalid or reversed ranges never widen', () => {
  const rows = tasks('2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10', null);
  const custom = (from, to) => filterTasksByDueDate(rows, 'custom', '2026-03-01', { from, to });
  assert.deepEqual(custom('2026-03-08', '2026-03-09'), rows.slice(1, 3));
  assert.deepEqual(custom('2026-03-08', '2026-03-08'), [rows[1]]);
  assert.deepEqual(custom('2026-03-09', '2026-03-08'), []);
  assert.deepEqual(custom('', '2026-03-08'), []);
  assert.deepEqual(custom('2026-02-29', '2026-03-08'), []);
});
