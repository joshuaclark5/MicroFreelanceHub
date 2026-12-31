import {useState} from 'react'
import {download,money,row,stages,total,type Props} from './model'

export default function Operations({job,jobs,business,section,patch,add,edit,remove,go,open,brand,pending:setPending}:Props&{brand:(s:string)=>void}){
  const [filter,show]=useState('Open')
  const [draft,change]=useState('')
  const rows=job.rows
  const tasks=rows.filter(r=>r.kind==='task')
  const pending=tasks.filter(r=>!r.done)
  const rules=rows.filter(r=>r.kind==='rule')
  const meetings=rows.filter(r=>r.kind==='meeting')
  const guests=rows.filter(r=>r.kind==='guest')
  const actions=rows.filter(r=>r.kind==='run')
  function entryForm(label:string,submit:(f:FormData)=>void,extras?:React.ReactNode){
    return <form method="dialog" autoComplete="off" onSubmit={e=>{
      e.preventDefault();const f=new FormData(e.currentTarget)
      if(String(f.get('label')).trim())submit(f)
    }}>
      <label>{label}<input required name="label" maxLength={160} pattern=".*\S.*"/></label>{extras}
      <button className="jd-primary">Add {label.toLowerCase()}</button>
    </form>
  }
  if(section===26)return <>
    <p>Work list across all jobs in this file. No mobile app required.</p>
    <label>Show tasks<select value={filter} onChange={e=>show(e.target.value)}><option>Open</option><option>Done</option><option>All</option></select></label>
    {jobs.map(j=>{
      const list=j.rows.filter(r=>r.kind==='task'&&(filter==='All'||(filter==='Done')===r.done))
      return <article key={j.id}><h3>{j.title} · {list.length}</h3>
        {list.map(r=><p key={r.id}>{r.done?'Done':'Open'} · {r.label} · {r.owner||'Unassigned'} · {r.date||'No date'}</p>)}
        <button onClick={()=>open(j.id,5)}>Manage tasks for {j.title}</button>
      </article>
    })}
  </>
  if(section===28)return <>
    <p>When this job reaches a stage, add a task. Review and run each rule once from Run rules.</p>
    {entryForm('Task rule',f=>add(row('rule',String(f.get('label')),{owner:String(f.get('stage'))})),
      <label>When stage is<select name="stage" defaultValue={job.stage}>{stages.map(s=><option key={s}>{s}</option>)}</select></label>)}
    {rules.map(r=><article key={r.id}>{r.owner} → {r.label} · {r.done?'Ran':'Waiting'} <button onClick={()=>remove(r.id)}>Remove rule</button></article>)}
    <button onClick={()=>go(27)}>Review rules</button>
  </>
  if(section===27){
    const ready=rules.filter(r=>!r.done&&r.owner===job.stage)
    return <>
      <p>Current stage: {job.stage}. This creates local tasks only. No background runs.</p>
      <button onClick={()=>go(28)}>Build a rule</button>
      {ready.map(r=><p key={r.id}>Add task: {r.label}</p>)}
      {!ready.length?<p>No new rules match.</p>:<button className="jd-primary" onClick={()=>{
        const ids=new Set(ready.map(r=>r.id))
        patch({rows:[...rows.map(r=>ids.has(r.id)?{...r,done:true}:r),...ready.flatMap(r=>[
          row('task',r.label,{date:job.due}),row('run',r.label,{detail:new Date().toISOString(),owner:job.stage})
        ])]})
      }}>Run {ready.length} matching {ready.length===1?'rule':'rules'}</button>}
      <h3>Run history</h3>
      {actions.map(r=><p key={r.id}>{r.detail} · {r.owner} · Created task: {r.label}</p>)}
      <button onClick={()=>go(5)}>View tasks</button>
    </>
  }
  if(section===29){
    const update=[job.title+' — '+job.stage,job.due?'Target date: '+job.due:'',tasks.length?(tasks.length-pending.length)+' of '+tasks.length+' tasks completed.':'',pending.length?'Next: '+pending[0].label:'',business].filter(Boolean).join('\n')
    return <>
      <p>Draft from current tasks and stage. Uses a local template, not AI. Review all internal details before sharing.</p>
      <button onClick={()=>change(update)}>Use project progress</button>
      <label>Update<textarea maxLength={3000} value={draft} onChange={e=>change(e.target.value)}/></label>
      <button disabled={!draft.trim()} onClick={()=>download('update.txt',draft)}>Download update</button>
    </>
  }
  if(section===30)return <>
    <p>Open tasks for discussion: {pending.map(t=>t.label).join('; ')||'None'}</p>
    {entryForm('Meeting',f=>add(row('meeting',String(f.get('label')),{detail:String(f.get('notes')),date:String(f.get('date'))})),<>
      <label>Date<input type="date" name="date" min="2000-01-01" max="2099-12-31" required/></label>
      <label>Notes and decisions<textarea required name="notes" maxLength={3000}/></label></>)}
    {meetings.map(r=><article key={r.id}><h3>{r.label} · {r.date}</h3><p>{r.detail}</p>
      <button disabled={r.done} onClick={()=>patch({rows:[...rows.map(x=>x.id===r.id?{...x,done:true}:x),row('task',('Follow up: '+r.label).slice(0,160),{detail:r.detail})]})}>{r.done?'Follow-up created':'Create follow-up task'}</button>
      <button onClick={()=>remove(r.id)}>Remove meeting</button></article>)}
  </>
  if(section===31)return <>
    <p>Export this job’s task list as JSON for another tool. Includes task labels, progress and dates; omits client details and notes. No live connection.</p>
    <pre>{JSON.stringify({job:job.title,tasks:tasks.length},null,2)}</pre>
    <button onClick={()=>download('tasks.json',JSON.stringify({version:1,job:job.title,tasks:tasks.map(({label,date,done})=>({label,date,done}))},null,2))}>Export tasks</button>
    <button onClick={()=>go(23)}>Calendar export</button>
  </>
  if(section===32)return <>
    <p>Use party labels, not personal details. Check in whole parties at a time.</p>
    {entryForm('Party',f=>add(row('guest',String(f.get('label')),{count:Number(f.get('size')),owner:String(f.get('table'))})),<>
      <label>Seats<input required name="size" type="number" min="1" max="1000" defaultValue="1"/></label>
      <label>Table<input name="table" maxLength={160}/></label></>)}
    <p>{guests.reduce((n,r)=>n+(r.done?r.count:0),0)} of {guests.reduce((n,r)=>n+r.count,0)} guests checked in</p>
    {guests.map(r=><article key={r.id}>{r.label} · {r.count} · {r.owner||'No table'}
      <button onClick={()=>edit(r.id,{done:!r.done})}>{r.done?'Undo check-in':'Check in'}</button>
      <button onClick={()=>remove(r.id)}>Remove party</button>
    </article>)}
  </>
  if(section===33)return <>
    <p>Used for this file’s documents. Does not change your account.</p>
    <form method="dialog" autoComplete="off" onSubmit={e=>{e.preventDefault();brand(String(new FormData(e.currentTarget).get('name')).trim())}}>
      <label>Business name<input name="name" onChange={()=>setPending(true)} maxLength={160} defaultValue={business}/></label><button>Apply business name</button>
    </form><a href="/support" target="_blank" rel="noopener noreferrer">Open support in a new tab</a>
  </>
  const checks:[string,boolean,number][]=[
    ['Client label',!!job.client.trim(),2],['Scope',!!job.scope.trim(),1],['Target date',!!job.due,1],
    ['Project price',total(job)>0,8],['Tasks complete',tasks.length>0&&!pending.length,5]
  ]
  const lines=checks.map(([label,ok])=>(ok?'Ready: ':'Review: ')+label)
  return <>
    <p>Review this job, not account or payment status. Nothing is published.</p>
    {checks.map(([label,ok,n],i)=><article key={label}>{lines[i]} <button onClick={()=>go(n)}>{ok?'View':'Check'} {label.toLowerCase()}</button></article>)}
    <button onClick={()=>download('job-review.txt',[job.title,job.stage,money(total(job)),...lines].join('\n'))}>Download review</button>
  </>
}
