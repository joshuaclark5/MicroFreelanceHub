'use client';
import Link from 'next/link';
import {useState} from 'react';
import {ProjectTableRow,tableOptions} from '../lib/projectTable';

const pageSize=25;
type Props={
 contextKey:string; rows:ProjectTableRow[]; stages:{id:string;[key:string]:any}[]; incomplete:boolean;
 options:ReturnType<typeof tableOptions>; update:(key:string,value:string)=>void; reset:()=>void;
};

export default function ProjectTable({contextKey,rows,stages,incomplete,options,update,reset}:Props){
 const [position,setPosition]=useState({key:contextKey,index:0});
 const requested=position.key===contextKey?position.index:0;
 const setRequested=(index:number)=>setPosition({key:contextKey,index});
 const pages=Math.max(1,Math.ceil(rows.length/pageSize)),page=Math.min(requested,pages-1),start=page*pageSize;
 const anyFilter=!!(options.status||options.stage||options.attention);
 return <section className="project-table-panel" aria-labelledby="project-table-title">
   <h2 id="project-table-title">Project worklist</h2>
   <p>Find the next task across your projects, then open the work that needs attention. Due dates use your device’s local date.</p>
   <div className="project-table-controls">
    <label>Project status<select value={options.status} onChange={e=>update('status',e.target.value)}>
      <option value="">All statuses</option><option value="active">Active</option><option value="archived">Archived</option></select></label>
    <label>Project stage<select value={options.stage} onChange={e=>update('stage',e.target.value)}>
      <option value="">All stages</option>{options.stage&&!stages.some(s=>s.id===options.stage)&&<option value={options.stage}>Unavailable stage</option>}
      {stages.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
    <label>Next action<select value={options.attention} onChange={e=>update('attention',e.target.value)}>
      <option value="">All next actions</option><option value="late">Next task overdue</option><option value="today">Next task due today</option>
      <option value="none" disabled={incomplete}>No open task</option></select></label>
    <label>Sort projects<select value={options.sort} onChange={e=>update('order',e.target.value==='due'?'':e.target.value)}>
      <option value="due">Next due date</option><option value="name">Project name</option><option value="client">Client name</option></select></label>
    {anyFilter&&<button type="button" onClick={reset}>Clear table filters</button>}
   </div>
   {incomplete&&<p>Only loaded projects and tasks are shown. The “No open task” filter requires a complete load.</p>}
   <p className="project-table-count" role="status">{rows.length? `Showing ${start+1}–${Math.min(start+pageSize,rows.length)} of ${rows.length} matching projects.`:'No matching projects.'}</p>
   {!!rows.length&&<>
    <div className="project-table-scroll" role="region" aria-label="Scrollable project table" tabIndex={0}>
     <table><caption>Projects and their next open task</caption><thead><tr>{['Project','Client','Stage','Status','Next task','Due date'].map(c=><th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{rows.slice(start,start+pageSize).map(({project,client,stage,next,open})=><tr key={project.id}>
       <th scope="row"><Link href={'/workspace/projects?project='+encodeURIComponent(project.id)}>{project.name}</Link></th>
       <td>{client}</td><td>{stage}</td><td>{project.status}</td><td>{next?<><Link href={'/workspace/tasks?task='+encodeURIComponent(next.id)}>{next.title}</Link><small>{open} open{incomplete?' loaded':''}</small></>:<Link href={'/workspace/tasks?project='+encodeURIComponent(project.id)}>{incomplete?'Review loaded tasks':'Plan next task'}</Link>}</td>
       <td>{next?.due_date?<time dateTime={next.due_date}>{next.due_date}</time>:'—'}</td></tr>)}</tbody>
     </table>
    </div>
    {pages>1&&<div className="suite-actions" aria-label="Project table pages">
      <button type="button" disabled={page===0} onClick={()=>setRequested(page-1)}>Previous projects</button>
      <span>Page {page+1} of {pages}</span>
      <button type="button" disabled={page===pages-1} onClick={()=>setRequested(page+1)}>Next projects</button>
    </div>}
   </>}
   <p className="suite-export-note">Bookmark this address to return to these filters. Export shown CSV includes all matching projects, not just this page.</p>
 </section>;
}
