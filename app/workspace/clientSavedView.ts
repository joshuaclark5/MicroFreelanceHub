import { validId } from '../lib/connectedWorkspace';
import { clientSortOptions, openProjectOptions, type ClientSort, type OpenProjectFilter } from './clientList';
import { clientDisplayOptions, parseClientFields, serializeClientFields } from './clientDisplayFields';

/** Device-local presentation preferences only: never names, searches or record IDs. */
export type SavedClientView = {
  version: 1;
  sort: ClientSort;
  openProject: OpenProjectFilter;
  clientFields: string[];
};

type Params = { getAll(name: string): string[] };

function option<T extends string>(params: Params, key: string, options: readonly { value: T }[], fallback: T): T {
  const values = params.getAll(key);
  return values.length === 1 ? options.find(item => item.value === values[0])?.value ?? fallback : fallback;
}

export function snapshotClientView(params: Params): SavedClientView {
  return {
    version: 1,
    sort: option(params, 'sort', clientSortOptions, 'recent'),
    openProject: option(params, 'openProject', openProjectOptions, 'any'),
    clientFields: parseClientFields(params),
  };
}

function validatedView(value: unknown): SavedClientView | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const keys = ['version', 'sort', 'openProject', 'clientFields'];
  if (Object.keys(record).length !== keys.length || keys.some(key => !Object.prototype.hasOwnProperty.call(record, key))) return null;
  if (record.version !== 1 || !clientSortOptions.some(item => item.value === record.sort)
    || !openProjectOptions.some(item => item.value === record.openProject)) return null;
  if (!Array.isArray(record.clientFields) || record.clientFields.length > clientDisplayOptions.length
    || record.clientFields.some(field => !clientDisplayOptions.some(item => item.value === field))
    || new Set(record.clientFields).size !== record.clientFields.length) return null;
  return {
    version: 1,
    sort: record.sort as ClientSort,
    openProject: record.openProject as OpenProjectFilter,
    clientFields: clientDisplayOptions.map(item => item.value).filter(field => (record.clientFields as unknown[]).includes(field)),
  };
}

/** Invalid or oversized storage is ignored, never interpreted as a record query. */
export function parseSavedClientView(raw: string | null): SavedClientView | null {
  if (typeof raw !== 'string' || !raw || raw.length > 1024) return null;
  try { return validatedView(JSON.parse(raw)); } catch { return null; }
}

export function serializeSavedClientView(view: SavedClientView): string {
  const validated = validatedView(view);
  if (!validated) throw Error('Invalid client view.');
  return JSON.stringify(validated);
}

export function savedClientViewKey(owner: string): string {
  if (!validId(owner)) throw Error('A verified workspace owner is required.');
  return `mfh:client-view:v1:${owner.toLowerCase()}`;
}

/** Apply only the three presentation controls; preserve search and record context. */
export function applyClientView(params: URLSearchParams, view: SavedClientView): URLSearchParams {
  const validated = validatedView(view);
  if (!validated) throw Error('Invalid client view.');
  const next = new URLSearchParams(params);
  const values = {
    sort: validated.sort === 'recent' ? '' : validated.sort,
    openProject: validated.openProject === 'any' ? '' : validated.openProject,
    clientFields: serializeClientFields(validated.clientFields),
  };
  for (const [key, value] of Object.entries(values)) {
    next.delete(key);
    if (value) next.set(key, value);
  }
  return next;
}
