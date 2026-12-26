import { validId } from '../lib/connectedWorkspace';
import { projectStatusOptions, type ProjectStatus } from './projectList';

/** Device-local presentation preferences only: never names, searches or record IDs. */
export type SavedProjectView = {
  version: 1;
  view: 'list' | 'pipeline';
  includeArchived: boolean;
  projectStatus: ProjectStatus;
};
type Params = { getAll(name: string): string[] };

export function snapshotProjectView(params: Params): SavedProjectView {
  const archived = params.getAll('archived');
  const view = params.getAll('view');
  const status = params.getAll('projectStatus');
  const includeArchived = archived.length === 1 && archived[0] === '1';
  return {
    version: 1,
    view: view.length === 1 && view[0] === 'pipeline' ? 'pipeline' : 'list',
    includeArchived,
    projectStatus: includeArchived && status.length === 1
      ? projectStatusOptions.find(item => item.value === status[0])?.value ?? 'any' : 'any',
  };
}

function validatedView(value: unknown): SavedProjectView | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const keys = ['version', 'view', 'includeArchived', 'projectStatus'];
  if (Object.keys(record).length !== keys.length || keys.some(key => !Object.prototype.hasOwnProperty.call(record, key))) return null;
  if (record.version !== 1 || !['list', 'pipeline'].includes(record.view as string)
    || typeof record.includeArchived !== 'boolean'
    || !projectStatusOptions.some(item => item.value === record.projectStatus)
    || (!record.includeArchived && record.projectStatus !== 'any')) return null;
  return {
    version: 1,
    view: record.view as SavedProjectView['view'],
    includeArchived: record.includeArchived,
    projectStatus: record.projectStatus as ProjectStatus,
  };
}

/** Invalid or oversized storage is ignored, never interpreted as a record query. */
export function parseSavedProjectView(raw: string | null): SavedProjectView | null {
  if (typeof raw !== 'string' || !raw || raw.length > 1024) return null;
  try { return validatedView(JSON.parse(raw)); } catch { return null; }
}

export function serializeSavedProjectView(view: SavedProjectView): string {
  const validated = validatedView(view);
  if (!validated) throw Error('Invalid project view.');
  return JSON.stringify(validated);
}

export function savedProjectViewKey(owner: string): string {
  if (!validId(owner)) throw Error('A verified workspace owner is required.');
  return `mfh:project-view:v1:${owner.toLowerCase()}`;
}

/** Apply only presentation controls; preserve search and direct record context. */
export function applyProjectView(params: URLSearchParams, view: SavedProjectView): URLSearchParams {
  const validated = validatedView(view);
  if (!validated) throw Error('Invalid project view.');
  const next = new URLSearchParams(params);
  const values = {
    view: validated.view === 'pipeline' ? 'pipeline' : '',
    archived: validated.includeArchived ? '1' : '',
    projectStatus: validated.projectStatus === 'any' ? '' : validated.projectStatus,
  };
  for (const [key, value] of Object.entries(values)) {
    next.delete(key);
    if (value) next.set(key, value);
  }
  return next;
}
