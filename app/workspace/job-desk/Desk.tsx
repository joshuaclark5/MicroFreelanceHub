'use client'
import {useState,useRef,useEffect} from 'react'
import {newJob,validate,money,total,download,maxBytes,type Job,type Desk,type Props} from './model'
import Clients from './Clients'
import Finance from './Finance'
import Schedule from './Schedule'
import Operations from './Operations'

const areas=['Job overview','Clients','Pipeline','Intake','Tasks','Client preview','Service catalog','Proposal','Agreement outline','Scope changes','Invoice draft','Installments','Recurring drafts','Reconciliation','Work & costs','Reports','Subscription budget','Vendor quotes','Visit calendar','Availability','Reserve a slot','Repeat visits','Calendar export','Assignments','Conversations','Field view','Run rules','Build rules','Status update','Meetings','Data export','Guest list','Business profile','File recovery','Job review']
const groups:[string,number,number][]=[['Project',1,6],['Scope & documents',7,10],['Money',11,18],['Calendar & people',19,25],['Delivery & operations',26,32],['Manage',33,35]]
const online:Record<number,[string,string]>={
  2:['Clients','/workspace/clients'],3:['CRM','/workspace/crm'],5:['Tasks','/workspace/tasks'],
  9:['Agreement builder','/create'],11:['Invoices','/workspace/invoices'],12:['Invoices','/workspace/invoices'],
  13:['Recurring drafts','/workspace/invoices'],15:['Time','/workspace/time'],16:['Reports','/workspace/reports'],
  17:['Plans','/pricing'],19:['Calendar','/workspace/scheduling/calendar'],20:['Scheduling','/workspace/scheduling'],
  21:['Booking settings','/workspace/scheduling/public'],23:['Connections','/workspace/connections'],
  24:['Team','/workspace/team'],25:['Connections','/workspace/connections'],29:['Message generator','/tools/client-message-generator'],
  33:['Workspace setup','/workspace/setup']
}
const empty:Desk={format:'MFH-Job-Desk-1',business:'',jobs:[]}
export default function JobDesk(){
  const [desk,setDesk]=useState(empty)
  const [selected,select]=useState('')
  const [section,setSection]=useState(1)
  const [version,bump]=useState(0)
  const [error,fail]=useState('')
  const [notice,say]=useState('')
  const [busy,reading]=useState(false)
  const [dirty,mark]=useState(false)
  const [unapplied,pending]=useState(false)
  const [previous,remember]=useState<Desk|null>(null)
  const [creating,create]=useState(false)
  const heading=useRef<HTMLHeadingElement>(null)
  const current=useRef(empty)
  const {jobs,business}=desk
  const job=jobs.find(j=>j.id===selected)||jobs[0]
  useEffect(()=>{
    if(!dirty&&!unapplied)return
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=''}
    // A full document entry from Workspace makes Back fire beforeunload.
    // Keep same-tab navigation (including shared Next links) native while
    // edits are at risk. Preserve normal downloads, hash jumps and new tabs.
    const nativeExit=(e:MouseEvent)=>{
      if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
      const link=e.target instanceof Element?e.target.closest('a[href]'):null
      if(!(link instanceof HTMLAnchorElement)||link.hasAttribute('download')||
        (link.target&&link.target!=='_self')||link.origin!==location.origin)return
      if(link.pathname!==location.pathname||link.search!==location.search)e.stopPropagation()
    }
    document.addEventListener('click',nativeExit,true)
    window.addEventListener('beforeunload',warn)
    return ()=>{
      document.removeEventListener('click',nativeExit,true)
      window.removeEventListener('beforeunload',warn)
    }
  },[dirty,unapplied])
  function open(id:string,n:number){
    if(unapplied){fail('Apply or discard your edits before switching views.');return}
    select(id);setSection(n);create(false);fail('');say('')
    requestAnimationFrame(()=>heading.current?.focus())
  }
  function go(n:number){if(job)open(job.id,n)}
  function apply(next:Desk,message='Updated in this tab.'){
    try{
      validate(next)
      remember(current.current);current.current=next;setDesk(next);mark(true);fail('');say(message)
      return true
    }catch(e){fail((e as Error).message);say('');return false}
  }
  function patch(fields:Partial<Omit<Job,'id'>>){
    const d=current.current
    return apply({...d,jobs:d.jobs.map(j=>j.id===job.id?{...j,...fields}:j)})
  }
  function save(){
    if(unapplied)return
    download('MFH-job-desk.json',JSON.stringify(desk))
    say('Download requested. Check your file before leaving this tab.')
  }
  async function restore(file:File){
    const old=current.current
    reading(true);say('');fail('')
    try{
      if(file.size>maxBytes)throw Error('Choose a Job desk file under 4 MB.')
      const data=validate(JSON.parse(await file.text()))
      if(!data.jobs.length)throw Error('No jobs in this file.')
      if(current.current!==old)throw Error('Your desk changed. Reopen the file to try again.')
      if((old.jobs.length||old.business)&&!window.confirm('Replace all jobs in this tab with '+data.jobs.length+' from the file? Download any work you need first.'))return
      if(apply(data)){
        open(data.jobs[0].id,1);bump(v=>v+1);mark(false);say('File opened. Review the imported information before using it.')
      }
    }catch(e){fail(e instanceof SyntaxError?'That is not a valid Job desk file.':(e as Error).message)}
    finally{reading(false)}
  }
  const props:Props={job,jobs,business,section,patch,go,open,pending,
    add:(...items)=>patch({rows:[...job.rows,...items]}),
    edit:(id,fields)=>patch({rows:job.rows.map(r=>r.id===id?{...r,...fields,id}:r)}),
    remove:id=>patch({rows:job.rows.filter(r=>r.id!==id)})}
  const files=<div className="jd-line">
    {!!job&&<button type="button" disabled={unapplied||creating} onClick={save}>Download all jobs</button>}
    <label>Open Job desk file<input type="file" accept=".json" disabled={busy||unapplied||creating} onChange={e=>{
      const file=e.target.files?.[0];e.target.value='';if(file)void restore(file)
    }}/></label>
  </div>
  return <main className="jd">
    <header><div className="jd-line"><a href="/workspace">← Workspace</a><span className="jd-tag">LOCAL FILE · USD</span></div>
      <h1>Job desk</h1>
      <p>Track a job from first contact to delivery. Separate from your account. Use project labels, not sensitive details. Nothing is sent, signed, charged or booked online.</p>
      <p className="jd-muted">Apply edits before changing views. Download all jobs before leaving. Files are plain text; keep them private.</p>
    </header>
    <div className="jd-bar">
    {job&&<><label>Current job<select disabled={busy||unapplied||creating} value={job.id} onChange={e=>open(e.target.value,1)}>{jobs.map((j,i)=><option key={j.id} value={j.id}>{i+1}. {j.title} · {j.client||j.stage}</option>)}</select></label>
      <button disabled={busy||unapplied} onClick={()=>create(!creating)}>{creating?'Cancel new job':'New job'}</button>
      <button disabled={!previous||busy||unapplied||creating} onClick={()=>{
        if(!previous)return
        current.current=previous;setDesk(previous);remember(null);mark(true);bump(v=>v+1)
        open(previous.jobs.find(j=>j.id===selected)?.id||previous.jobs[0]?.id||'',1);say('Last change undone.')
      }}>Undo last change</button></>}
    {files}
    </div>
    <div role="status" className="jd-muted">{busy?'Reading file…':notice}</div>{error&&<p role="alert">{error}</p>}
    {unapplied&&<div className="jd-pending"><p>Apply your edits before switching views or downloading jobs.</p>
      <button onClick={()=>{pending(false);fail('');bump(v=>v+1)}}>Discard pending edits</button></div>}
    {(!job||creating)&&<section><h2>Start a job</h2>
      <form method="dialog" autoComplete="off" onSubmit={e=>{
        e.preventDefault()
        const form=new FormData(e.currentTarget)
        const j=newJob(String(form.get('title')),String(form.get('client')))
        if(apply({...desk,jobs:[...jobs,j]})){open(j.id,1);say('Job added in this tab.')}
      }}><label>Job name<input name="title" required maxLength={160} placeholder="Studio refresh"/></label>
      <label>Client label (optional)<input name="client" maxLength={160} placeholder="North studio"/></label>
      <button className="jd-primary" disabled={busy}>Start job</button></form></section>}
    {job&&!creating&&<fieldset disabled={busy}>
      <div className="jd-summary"><div><strong>{job.title}</strong><p>{job.client||'No client label'} · {job.stage}</p></div>
        <div><strong>{money(total(job))}</strong><p>Project price</p></div>
        <div><strong>{job.rows.filter(r=>r.kind==='task'&&!r.done).length}</strong><p>Open tasks</p></div></div>
      <div className="jd-layout">
        <nav aria-label="Job tools">
          <label>Choose a view<select id="jd-view" disabled={unapplied||busy} value={section} onChange={e=>go(+e.target.value)}>
            {groups.map(([name,a,b])=><optgroup key={name} label={name}>{areas.slice(a-1,b).map((x,i)=><option value={i+a} key={x}>{x}</option>)}</optgroup>)}
          </select></label>
          <div className="jd-menu">{groups.map(([name,a,b])=><details key={name} open={section>=a&&section<=b}><summary>{name}</summary>
          {areas.slice(a-1,b).map((x,i)=><button disabled={unapplied||busy} key={x} aria-current={section===i+a?'page':undefined} onClick={()=>go(i+a)}>{x}</button>)}</details>)}</div>
        </nav>
        <section key={job.id+'-'+section+'-'+version} aria-labelledby="jd-heading">
          <h2 id="jd-heading" tabIndex={-1} ref={heading}>{areas[section-1]}</h2>
          {online[section]&&<p className="jd-muted"><a href={online[section][1]} target="_blank" rel="noopener noreferrer">Open MFH {online[section][0]} in a new tab</a> ? No job data transfers.</p>}
          {section===1?<Overview {...props}/>:section<=10?<Clients {...props}/>:section<=18?<Finance {...props}/>:section<=25?<Schedule {...props}/>:section===34?<><p>Reopen a private Job desk JSON file using the file control above. The last change, including a file replacement, can be undone once in this tab.</p>
          <button onClick={()=>{if(window.confirm('Clear all jobs, the business profile and undo history from this tab?')){
            setDesk(empty);current.current=empty;remember(null);mark(false);open('',1);say('Desk cleared.')
          }}}>Clear this desk</button></>:<Operations {...props} brand={name=>{if(apply({...desk,business:name}))pending(false)}}/>}
        </section>
      </div>
    </fieldset>}
  </main>
}

function Overview({job,patch,go,pending}:Props){
  return <>
    <div className="jd-line">{[4,5,8,11,19,35].map(i=><button key={i} onClick={()=>go(i)}>{areas[i-1]}</button>)}</div>
    <h3>Job details</h3>
    <form autoComplete="off" method="dialog" onChange={()=>pending(true)} onSubmit={e=>{
      e.preventDefault();const f=new FormData(e.currentTarget)
      if(patch({title:String(f.get('title')).trim(),client:String(f.get('client')).trim(),due:String(f.get('due')),scope:String(f.get('scope'))}))pending(false)
    }}>
      <label>Job name<input required maxLength={160} name="title" defaultValue={job.title}/></label>
      <label>Client label<input name="client" maxLength={160} defaultValue={job.client}/></label>
      <label>Due date<input name="due" type="date" min="2000-01-01" max="2099-12-31" defaultValue={job.due}/></label>
      <label>Work description<textarea name="scope" maxLength={3000} defaultValue={job.scope}/></label>
      <button className="jd-primary">Apply details</button>
    </form>
    <h3>Up next</h3>
    {job.rows.filter(r=>!r.done&&['task','visit'].includes(r.kind)).sort((a,b)=>(a.date||'z').localeCompare(b.date||'z')).slice(0,5).map(r=>
      <button key={r.id} onClick={()=>go(r.kind==='visit'?19:5)}>{r.label} · {r.date||'No date'}</button>)}
    {!job.rows.some(r=>!r.done&&['task','visit'].includes(r.kind))&&<p>Add a task or visit to see it here.</p>}
  </>
}
