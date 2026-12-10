import Link from 'next/link';
import { projectBrief } from '../lib/projectBrief';
import './project-brief.css';

type Brief = NonNullable<ReturnType<typeof projectBrief>>;

export default function ProjectBrief({ brief, limited }: { brief: Brief; limited: boolean }) {
  const { project, client, stage, open, done, documents, unavailable } = brief;
  const key = encodeURIComponent(project.id);
  const tasks = '/workspace/tasks?project=' + key;
  const agreements = '/workspace/agreements?project=' + key;
  // Without a reliable recommendation, leave navigation available but do not
  // present the first loaded row as the owner's next task.
  const canRank = !!brief.action && project.status !== 'archived';
  const next = canRank ? open[0] : undefined;
  const taskLink = (id: string) => '/workspace/tasks?task=' + encodeURIComponent(id);
  return <section className="project-brief" aria-labelledby="brief-title">
    <header><p className="suite-eyebrow">PROJECT BRIEF</p>
      <h2 id="brief-title">{project.name}</h2>
      <p>{client ? <Link href={'/workspace/clients?client=' + encodeURIComponent(client.id)}>{client.name}</Link> : 'Client unavailable'}
        {' / '}{stage?.name || 'Stage unavailable'}{' / '}{project.status}</p>
    </header>
    {limited && <p role="status">Partial workspace: this brief includes only loaded records.</p>}
    {brief.action && <div className="brief-recommendation"><h3>Suggested next step</h3>
      <p>{brief.action.reason}</p><Link href={brief.action.href}>{brief.action.label}</Link>
    </div>}
    <div className="brief-cards">
      <section><h3>{canRank ? 'Next task' : 'Project tasks'}</h3>
        {next ? <><Link href={taskLink(next.id)}>{next.title}</Link><p>{next.due_date ? 'Due ' + next.due_date : 'No due date'}</p></>
          : canRank && <p>No open tasks for this project.</p>}
        <p>{limited ? 'Loaded: ' : ''}{open.length} open &middot; {done} done</p><Link href={tasks}>Manage project tasks</Link>
      </section>
      <section><h3>Agreements</h3>
        {documents.length ? <ul>{documents.map(doc => <li key={doc.id}>
          <Link href={'/sow/' + encodeURIComponent(doc.id)}>{doc.title || 'Untitled agreement'}</Link>
        </li>)}</ul> : !unavailable && <p>{limited ? 'No linked document in the loaded records.' : 'No agreement linked yet.'}</p>}
        {!!unavailable && <p>Some linked documents are unavailable in this view.</p>}
        <Link href={agreements}>Manage agreement links</Link>
      </section>
      <section><h3>Delivery</h3>
        <p>Check recorded hours for this project before your next client update.</p>
        <Link href={'/workspace/time?projectId=' + key}>Review project time</Link>
        {client && <p><Link href={'/workspace/clients?client=' + encodeURIComponent(client.id)}>Open client history</Link></p>}
      </section>
    </div>
  </section>;
}
