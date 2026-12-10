import { validId } from './connectedWorkspace';

type Row = { id: string; [field: string]: any };
type ProjectRecords = {
  projects: Row[]; clients: Row[]; stages: Row[]; tasks: Row[];
  agreements: Row[]; 'available-agreements': Row[];
};

// Relationships come exclusively from the verified owner snapshot. Never infer a
// client or document match from a name, or infer money/approval from a pipeline stage.
export function projectBrief(projectId: string, records: ProjectRecords, partial = false) {
  if (!validId(projectId)) return null;
  const project = records.projects.find(row => row.id === projectId);
  if (!project) return null;
  const client = records.clients.find(row => row.id === project.client_id);
  const stage = records.stages.find(row => row.id === project.stage_id);
  const tasks = records.tasks.filter(task => task.project_id === projectId);
  const open = tasks.filter(task => task.status === 'open').sort((a, b) =>
    (a.due_date || '9999').localeCompare(b.due_date || '9999') || a.id.localeCompare(b.id));
  const links = records.agreements.filter(link => link.project_id === projectId);
  const byId = new Map(records['available-agreements'].map(doc => [doc.id, doc]));
  const documents = links.flatMap(link => {
    const doc = byId.get(link.agreement_id);
    return doc ? [doc] : [];
  });
  const key = encodeURIComponent(project.id);
  const draft = documents.find(doc => doc.status === 'Draft');
  const unavailable = links.length - documents.length;
  // Linked records can change between page reads even if pagination completed.
  const action = partial || !client || !stage || unavailable > 0 ? null : project.status === 'archived'
    ? { label: 'Review project tasks', href: '/workspace/tasks?project=' + key, reason: 'This project is archived. Review its records before planning more work.' }
    : open.length
      ? { label: 'Open next task', href: '/workspace/tasks?task=' + encodeURIComponent(open[0].id), reason: open[0].title }
      : !links.length
        ? { label: 'Set up a project agreement', href: '/workspace/agreements?project=' + key, reason: 'Link an existing agreement or start a new one for this project.' }
        : draft
          ? { label: 'Review draft agreement', href: '/edit/' + encodeURIComponent(draft.id), reason: draft.title || 'Untitled agreement' }
          : { label: 'Plan a project task', href: '/workspace/tasks?project=' + key, reason: 'There is no open task. Choose what needs to happen next.' };
  return { action, project, client, stage, open, done: tasks.filter(task => task.status === 'done').length,
    documents, unavailable };
}
