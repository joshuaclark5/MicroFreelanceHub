/** Derived presentation only; neither helper changes customer records. */
export function activeProjectCount(
  clientId: string,
  projects: readonly { client_id?: string; status?: string }[],
): number {
  return projects.reduce(
    (count, project) =>
      count + (project.client_id === clientId && project.status === 'active' ? 1 : 0),
    0,
  );
}

/** Format timestamps in UTC so server and browser render the same calendar day. */
export function updatedDateLabel(value: unknown): string {
  let timestamp: number;
  if (value instanceof Date) {
    timestamp = value.getTime();
  } else if (typeof value === 'number') {
    timestamp = value;
  } else if (typeof value === 'string' && value.trim()) {
    const input = value.trim();
    const calendar = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/.exec(input);
    if (calendar) {
      const [, year, month, day] = calendar;
      const check = new Date(0);
      check.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
      if (check.getUTCFullYear() !== Number(year)
        || check.getUTCMonth() !== Number(month) - 1
        || check.getUTCDate() !== Number(day)) return 'Not available';
    }
    // Unzoned timestamps are interpreted as UTC, never the device's local zone.
    const unzonedIso = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/;
    const explicitZone = /(?:Z|[+-]\d{2}:?\d{2}|\b(?:GMT|UTC|[ECMP][SD]T))$/i;
    const utcInput = unzonedIso.test(input)
      ? `${input.replace(' ', 'T')}Z`
      : dateOnly.test(input) || explicitZone.test(input) ? input : `${input} UTC`;
    timestamp = Date.parse(utcInput);
  } else {
    return 'Not available';
  }

  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return 'Not available';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
