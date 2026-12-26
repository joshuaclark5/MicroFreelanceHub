import { taskUrgency, validTaskDate } from './overviewTasks';

export const taskSortOptions = [
  { value: 'existing', label: 'Existing order' },
  { value: 'recent', label: 'Recently updated' },
  { value: 'oldest', label: 'Oldest update first' },
  { value: 'due', label: 'Due date: earliest first' },
  { value: 'due-desc', label: 'Due date: latest first' },
  { value: 'az', label: 'Title A–Z' },
  { value: 'za', label: 'Title Z–A' },
] as const;

export const taskStatusOptions = [
  { value: 'any', label: 'Any status' },
  { value: 'open', label: 'Open' },
  { value: 'done', label: 'Done' },
] as const;

export type TaskSort = (typeof taskSortOptions)[number]['value'];
export type TaskStatus = (typeof taskStatusOptions)[number]['value'];
type TaskRow = {
  id: string; title?: string | null; status?: string | null;
  due_date?: string | null; updated_at?: string | null;
};
const titles = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

// Calendar dates deliberately share the overview's validation, rather than
// Date.parse's permissive rollover of impossible days. Unknown dates sort last.
export function filterAndSortTasks<T extends TaskRow>(
  rows: readonly T[], sort: TaskSort, status: TaskStatus,
): T[] {
  return rows.filter(row => status === 'any' ||
    ((status === 'open' || status === 'done') && row.status === status))
    .sort((a, b) => {
      if (sort === 'existing') return 0;
      if (sort === 'due' || sort === 'due-desc') {
        const leftValid = validTaskDate(a.due_date), rightValid = validTaskDate(b.due_date);
        const missing = Number(!leftValid) - Number(!rightValid);
        if (missing) return missing;
        if (leftValid && rightValid) {
          const difference = a.due_date! < b.due_date! ? -1 : a.due_date! > b.due_date! ? 1 : 0;
          if (difference) return sort === 'due-desc' ? -difference : difference;
        }
      }
      if (sort === 'recent' || sort === 'oldest') {
        const left = Date.parse(a.updated_at ?? ''), right = Date.parse(b.updated_at ?? '');
        const missing = Number(!Number.isFinite(left)) - Number(!Number.isFinite(right));
        if (missing) return missing;
        const difference = sort === 'recent' ? right - left : left - right;
        if (Number.isFinite(difference) && difference) return difference;
      }
      const byTitle = titles.compare(a.title ?? '', b.title ?? '');
      if (byTitle) return sort === 'za' ? -byTitle : byTitle;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
}

export function taskListUrgency(row: Pick<TaskRow, 'status' | 'due_date'>, today: string | null): string {
  // Unknown statuses must not be represented as actionable overdue work.
  return taskUrgency(row.due_date, row.status === 'open' ? today : null);
}

export { browserCalendarDate, validTaskDate } from './overviewTasks';
