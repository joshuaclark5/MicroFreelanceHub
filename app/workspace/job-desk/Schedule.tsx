'use client';
import { useState } from 'react';
import { Props, row, download } from './model';

const validDate = (s:string) => /^20\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const validTime = (s:string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const stamp = (d:string,t:string) => Date.parse(d+'T'+t+':00Z');
const plusDays = (d:string,n:number) => new Date(stamp(d,'00:00')+n*86400000).toISOString().slice(0,10);
const esc = (s:string) => s.replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');

export default function Schedule({job,jobs,section,add,edit,remove,open}:Props) {
  const [date,setDate]=useState(''); const [time,setTime]=useState('09:00'); const [end,setEnd]=useState('17:00');
  const [minutes,setMinutes]=useState('60'); const [label,setLabel]=useState(''); const [owner,setOwner]=useState('');
  const [weeks,setWeeks]=useState('4'); const [error,setError]=useState(''); const [note,setNote]=useState('');
  const visits=jobs.flatMap(j=>j.rows.filter(r=>r.kind==='visit').map(r=>({j,r})));
  const byDay=new Map<string,{start:number;end:number}[]>()
  for(const {r} of visits){
    const day=byDay.get(r.date)??[]
    const start=stamp(r.date,r.time)
    day.push({start,end:start+r.minutes*60000})
    byDay.set(r.date,day)
  }
  for(const day of byDay.values())day.sort((a,b)=>a.start-b.start)
  const conflict=(d:string,t:string,m:number)=>{
    const start=stamp(d,t)
    return byDay.get(d)?.some(v=>start<v.end && v.start<start+m*60000)??false
  }
  const duration=Number(minutes); const validDuration=Number.isInteger(duration)&&duration>0&&duration<=1440;
  const fits=(d:string,t:string,m:number)=>validDate(d)&&validTime(t)&&m>0&&stamp(d,t)+m*60000<=stamp(d,'00:00')+86400000;
  const create=(dates:string[])=>{ if(!label.trim()||label.trim().length>160||!validDuration||dates.some(d=>!fits(d,time,duration))) return setError('Enter a label, valid date, time and duration within one day.'); if(job.rows.length+dates.length>250) return setError('This job would exceed 250 rows.'); if(dates.some(d=>conflict(d,time,duration))) return setError('A visit conflicts with at least one requested time. Nothing was added.'); if(!add(...dates.map(d=>row('visit',label.trim(),{date:d,time,minutes:duration,owner:owner.trim()}))))return; setError('');setLabel(''); };
  const windows=job.rows.filter(r=>r.kind==='availability');
  const slots:{date:string;time:string}[]=[]
  if((section===20||section===21)&&validDuration){
    const step=duration*60000
    const seen=new Set<number>()
    for(const w of windows){
      if(slots.length===120)break
      const start=stamp(w.date,w.time)
      const until=start+w.minutes*60000
      const busy=byDay.get(w.date)??[]
      let index=0
      for(let at=start;at+step<=until&&slots.length<120;){
        while(index<busy.length&&busy[index].end<=at)index++
        if(index<busy.length&&busy[index].start<at+step){
          // Jump to the first window-aligned slot after the occupied interval.
          at=start+Math.ceil((busy[index].end-start)/step)*step
          continue
        }
        if(!seen.has(at)){
          seen.add(at)
          slots.push({date:w.date,time:new Date(at).toISOString().slice(11,16)})
        }
        at+=step
      }
    }
  }
  const exportIcs=()=>{const own=job.rows.filter(r=>r.kind==='visit'); if(!own.length||own.some(r=>!validDate(r.date)||!validTime(r.time)||!fits(r.date,r.time,r.minutes)||!r.label.trim()))return setError('Add valid visits before exporting; each needs a date, time, label and duration within one day.'); const compact=(n:number)=>new Date(n).toISOString().replace(/[-:]/g,'').slice(0,15); const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MicroFreelanceHub//Local schedule//EN',...own.flatMap(r=>['BEGIN:VEVENT','UID:'+esc(r.id)+'@local.mfh','DTSTAMP:'+compact(Date.now())+'Z','DTSTART:'+compact(stamp(r.date,r.time)),'DTEND:'+compact(stamp(r.date,r.time)+r.minutes*60000),'SUMMARY:'+esc(r.label),'END:VEVENT']),'END:VCALENDAR']; download('schedule.ics',lines.join('\r\n')+'\r\n');setError('');};
  return <div>
    <p className="jd-muted">Local planning only. Times are floating wall times, not tied to a time zone; confirm time zones and availability separately. No booking or message is sent.</p>
    {error&&<p role="alert">{error}</p>}
    {(section===19||section===20||section===21||section===22)&&<form method="dialog" autoComplete="off" onSubmit={e=>{e.preventDefault(); if(owner.length>160)return setError('Owner must be 160 characters or fewer.'); if(section===22){const n=Number(weeks);if(!validDate(date)||!Number.isInteger(n)||n<1||n>52)return setError('Choose a valid date and 1–52 weeks.'); const ds=Array.from({length:n},(_,i)=>plusDays(date,i*7)); if(ds.some(d=>!validDate(d)))return setError('Repeated dates must stay within 2000–2099.');create(ds);}else create([date]);}}>
      <h3>{section===22?'Repeat weekly':'Add a visit'}</h3><label>Visit label<input id="jd-visit-label" value={label} maxLength={160} onChange={e=>setLabel(e.target.value)}/></label><label>Visit date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Time<input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label><label>Duration in minutes<input type="number" min="1" max="1440" value={minutes} onChange={e=>setMinutes(e.target.value)}/></label><label>Owner<input value={owner} maxLength={160} onChange={e=>setOwner(e.target.value)}/></label>{section===22&&<label>Number of weekly visits<input type="number" min="1" max="52" value={weeks} onChange={e=>setWeeks(e.target.value)}/></label>}<button type="submit">{section===22?'Generate visits':'Add local visit'}</button></form>}
    {section===19&&<><h3>Visits across jobs</h3>{visits.length===0&&<p>No visits yet.</p>}{visits.sort((a,b)=>(a.r.date+a.r.time).localeCompare(b.r.date+b.r.time)).map(({j,r})=><article key={j.id+r.id}><p>{r.date} {r.time} · {r.label} · {r.minutes} minutes · {j.title}</p>{j.id===job.id?<button type="button" onClick={()=>remove(r.id)}>Remove visit</button>:<button type="button" onClick={()=>open(j.id,19)}>Open job</button>}</article>)}</>}
    {(section===20||section===21)&&<><h3>Availability and free slots</h3>{!windows.length&&<p>Add a window in Availability, or enter a visit above.</p>}<label>Slot length in minutes<input type="number" min="1" max="1440" value={minutes} onChange={e=>setMinutes(e.target.value)}/></label>{section===20&&<form method="dialog" autoComplete="off" onSubmit={e=>{e.preventDefault();const m=(stamp(date,end)-stamp(date,time))/60000;if(!validDate(date)||!validTime(time)||!validTime(end)||!Number.isInteger(m)||m<=0)return setError('Choose a valid date and an end time after the start time.');if(job.rows.length>=250)return setError('This job has reached 250 rows.');if(windows.some(w=>w.date===date&&stamp(date,time)<stamp(date,w.time)+w.minutes*60000&&stamp(date,w.time)<stamp(date,end)))return setError('This window overlaps an existing window.');add(row('availability','Availability',{date,time,minutes:m}));setError('');}}><label>Date<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Start<input type="time" value={time} onChange={e=>setTime(e.target.value)}/></label><label>End<input type="time" value={end} onChange={e=>setEnd(e.target.value)}/></label><button type="submit">Add window</button></form>}{windows.map(w=><p key={w.id}>{w.date} {w.time} · {w.minutes} minutes <button type="button" onClick={()=>remove(w.id)}>Remove window</button></p>)}{!validDuration&&<p>Enter a slot length from 1 to 1440 minutes.</p>}{slots.map((s,i)=><p key={i}>{s.date} {s.time} <button type="button" onClick={()=>{setDate(s.date);setTime(s.time);document.getElementById("jd-visit-label")?.focus();}}>Select for visit</button></p>)}<p>Showing up to 120 free slots. Slots are calculated in fixed increments from each window start and exclude visits across all jobs.</p></>}
    {section===23&&<><h3>Export calendar</h3><p>Exports this job’s visits as floating local times; your calendar may interpret them in its own time zone.</p><button type="button" onClick={exportIcs}>Download ICS</button></>}
    {section===24&&<><h3>Task owners and daily workload</h3>{job.rows.filter(r=>r.kind==='task').map(r=><article key={r.id}><p>{r.label} · {r.date||'No date'} · {r.done?'Done':'Open'}</p><label>Owner for {r.label}<input maxLength={160} value={r.owner} onChange={e=>edit(r.id,{owner:e.target.value})}/></label></article>)}{Array.from(new Set(jobs.flatMap(j=>j.rows.filter(r=>r.kind==='task'&&!r.done&&r.date).map(r=>r.date)))).sort().map(d=><p key={d}>{d}: {jobs.flatMap(j=>j.rows).filter(r=>r.kind==='task'&&!r.done&&r.date===d).length} open tasks across jobs</p>)}<p>Workload is a task count, not a capacity limit or hours estimate.</p></>}
    {section===25&&<><h3>Conversation notes and reply drafts</h3><form method="dialog" autoComplete="off" onSubmit={e=>{e.preventDefault();if(!note.trim()||note.trim().length>3000)return setError('Enter a note or draft up to 3000 characters.');if(job.rows.length>=250)return setError('This job has reached 250 rows.');if(!add(row('conversation',label==='draft'?'Reply draft':'Conversation note',{detail:note.trim()})))return;setNote('');setError('');}}><label>Type<select value={label} onChange={e=>setLabel(e.target.value)}><option value="">Conversation note</option><option value="draft">Reply draft</option></select></label><label>Text<textarea maxLength={3000} value={note} onChange={e=>setNote(e.target.value)}/></label><button type="submit">Save locally</button></form>{job.rows.filter(r=>r.kind==='conversation').map(r=><article key={r.id}><h3>{r.label}</h3><p style={{whiteSpace:'pre-wrap'}}>{r.detail}</p><button type="button" onClick={()=>remove(r.id)}>Remove</button></article>)}</>}
  </div>;
}
