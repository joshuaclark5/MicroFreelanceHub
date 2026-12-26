export const projectStatusOptions = [
  { value: 'any', label: 'Any status' },
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
] as const;

export type ProjectStatus = (typeof projectStatusOptions)[number]['value'];

export function filterProjects<T extends { status?: string }>(
  rows: readonly T[], status: ProjectStatus,
): T[] {
  return rows.filter(row => status === 'any' ||
    ((status === 'active' || status === 'archived') && row.status === status));
}

export const duePeriodOptions = [
  { value: 'any', label: 'Any due date' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'this-week', label: 'This week' },
  { value: 'this-month', label: 'This month' },
  { value: 'custom', label: 'Custom range' },
] as const;

export type DuePeriod = (typeof duePeriodOptions)[number]['value'];

function validDay(day: unknown): day is string {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

// Supply the business calendar day (YYYY-MM-DD) or a browser-local Date.
// Week runs Monday through Sunday. UTC arithmetic on calendar labels avoids DST shifts.
export function filterTasksByDueDate<T extends { status?: string; due_date?: string | null }>(
  rows: readonly T[], period: DuePeriod, today: Date | string,
  range?: { from: string; to: string },
): T[] {
  if (period === 'any') return rows.slice();
  if (period === 'custom') {
    const { from, to } = range ?? {};
    if (!validDay(from) || !validDay(to) || from > to) return [];
    return rows.filter(({ due_date }) => validDay(due_date) && from <= due_date && due_date <= to);
  }

  const day = typeof today === 'string' ? today : [
    String(today.getFullYear()).padStart(4, '0'),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
  if (!validDay(day)) return [];

  if (period === 'overdue') {
    return rows.filter(({ status, due_date }) =>
      status === 'open' && validDay(due_date) && due_date < day);
  }
  if (period === 'this-month') {
    const month = day.slice(0, 7);
    return rows.filter(({ due_date }) => validDay(due_date) && due_date.startsWith(month));
  }
  if (period === 'this-week') {
    const start = new Date(day + 'T00:00:00Z');
    start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
    return rows.filter(({ due_date }) => {
      if (!validDay(due_date)) return false;
      const due = new Date(due_date + 'T00:00:00Z');
      return start <= due && due < end;
    });
  }
  return [];
}
