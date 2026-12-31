'use client';
import {useState} from 'react';
import {Props, row, money, amount, total, download} from './model';

export default function Finance({job,jobs,business,section,patch,add,edit,remove,open}:Props){
 const [label,setLabel]=useState(''),[date,setDate]=useState(''),[value,setValue]=useState(''),[minutes,setMinutes]=useState('0'),[detail,setDetail]=useState(''),[count,setCount]=useState('3'),[error,setError]=useState('');
 const kinds:Record<number,string>={12:'milestone',13:'recurring-draft',15:'work',17:'subscription-budget',18:'vendor-quote'};
 const kind=kinds[section]||'';
 const rows=job.rows.filter(r=>r.kind===kind);
 const milestones=job.rows.filter(r=>r.kind==='milestone');
 const costs=(j:typeof job)=>j.rows.filter(r=>r.kind==='work'||r.kind==='expense').reduce((n,r)=>n+r.cents,0);
 const planned=milestones.reduce((n,r)=>n+r.cents,0);
 const invoice=()=>[business,'INTERNAL INVOICE DRAFT',job.title,job.client,'Date: '+job.invoiceDate,'Scope: '+job.scope,'Base: '+money(job.price),...job.rows.filter(r=>r.kind==='change'&&r.done).map(r=>r.label+': '+money(r.cents)),'Total: '+money(total(job)),'Memo: '+job.memo].join('\n');
 function save(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault(); setError('');
 try{
 const name=label.trim(); if(!name||name.length>160)throw Error('Enter a label between 1 and 160 characters.');
 if(detail.length>3000)throw Error('Details must be at most 3000 characters.');
 if(date&&!/^(20\d\d)-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date))throw Error('Enter a valid date.');
 const cents=amount(value||'0'); const mins=Number(minutes);
 if(!Number.isInteger(mins)||mins<0||mins>1000000)throw Error('Minutes must be an integer from 0 to 1000000.');
 let items=[row(section===15 && detail==='expense'?'expense':kind,name,{date,cents,minutes:mins,detail:section===15?'':detail})];
 if(section===13){
 if(!date)throw Error('Choose a start date.');
 const n=Math.max(1,Math.min(24,Math.floor(Number(count)||1)));
 const start=new Date(date+'T12:00:00Z'); if(Number.isNaN(start.valueOf())||start.toISOString().slice(0,10)!==date)throw Error('Enter a valid date.');
 items=Array.from({length:n},(_,i)=>{const d=new Date(start);d.setUTCDate(1);d.setUTCMonth(start.getUTCMonth()+i);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(start.getUTCDate(),last));return row(kind,name,{date:d.toISOString().slice(0,10),cents,detail});});
 if(items.some(r=>!r.date.startsWith('20')))throw Error('Schedule dates must fall between 2000 and 2099.');
 }
 if(job.rows.length+items.length>250)throw Error('This job has insufficient space for these entries (250 maximum).');
 if(!add(...items))return;setLabel('');setValue('');setDetail('');setMinutes('0');
 }catch(e){setError(e instanceof Error?e.message:'Could not add entry.');}
 }
 const report=()=>[business+' — local job report',...jobs.map(j=>j.title+' | '+j.client+' | '+j.stage+' | Project total '+money(total(j))+' | Costs '+money(costs(j))+' | Difference '+money(total(j)-costs(j)))].join('\n');
 return <div>
 <p className="jd-muted">Local planning only. No financial transaction or account action occurs here.</p>
 {section===11&&<><h3>Internal invoice draft</h3><p>Scope: {job.scope||'No scope entered'}</p><p>Base: {money(job.price)}</p><ul>{job.rows.filter(r=>r.kind==='change'&&r.done).map(r=><li key={r.id}>{r.label}: {money(r.cents)}</li>)}</ul><p>Total: {money(total(job))}</p><label>Draft date <input min="2000-01-01" max="2099-12-31" type="date" value={job.invoiceDate} onChange={e=>patch({invoiceDate:e.target.value})}/></label><label>Memo <textarea maxLength={3000} value={job.memo} onChange={e=>patch({memo:e.target.value})}/></label><button type="button" onClick={()=>download('invoice-draft.txt',invoice())}>Export internal draft</button></>}
 {section===14&&<><h3>Milestone reconciliation checklist</h3><p>Check items after your own review; this does not verify transactions.</p>{milestones.length===0&&<p>No planned milestones. Add them in installment planning.</p>}{milestones.map(r=><label key={r.id}><input type="checkbox" checked={r.done} onChange={e=>edit(r.id,{done:e.target.checked})}/> Reviewed: {r.label} — {r.date||'No date'} — {money(r.cents)}</label>)}</>}
 {section===16&&<><h3>Business report</h3><p>Project totals {money(jobs.reduce((n,j)=>n+total(j),0))}; recorded costs {money(jobs.reduce((n,j)=>n+costs(j),0))}.</p><button type="button" onClick={()=>download('business-report.txt',report())}>Export report</button>{jobs.map(j=><article key={j.id}><h3>{j.title}</h3><p>{j.client} — {j.stage}; total {money(total(j))}; costs {money(costs(j))}; difference {money(total(j)-costs(j))}</p><button type="button" onClick={()=>open(j.id,15)}>View job costs</button></article>)}</>}
 {kind&&<><h3>{({12:'Installment milestones',13:'Recurring draft schedule',15:'Work and expense costs',17:'Recurring subscription budget',18:'Vendor quote comparison'} as Record<number,string>)[section]}</h3>
 {section===12&&<p>Project total {money(total(job))}; planned {money(planned)}; unallocated balance {money(total(job)-planned)}. These are plans, not payments.</p>}
 {section===13&&<p>Creates up to 24 monthly dated drafts; no invoices are sent.</p>}
 {section===15&&<p>Recorded work and expenses: {money(costs(job))}</p>}
 {section===17&&<p>Budget entries only; no subscription or plan changes. Monthly budget total: {money(rows.reduce((n,r)=>n+r.cents,0))}</p>}
 {section===18&&<p>Select a quote for planning; no purchase is made.</p>}
 <form method="dialog" autoComplete="off" onSubmit={save}>
 <label>Label <input required maxLength={160} value={label} onChange={e=>setLabel(e.target.value)}/></label>
 <label>{section===12?'Due date':section===13?'First date':'Date'} <input min="2000-01-01" max="2099-12-31" type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
 <label>{section===15?'Total cost':'Amount (USD)'} <input required inputMode="decimal" value={value} onChange={e=>setValue(e.target.value)}/></label>
 {section===15&&<><label>Entry type <select value={detail||"work"} onChange={e=>setDetail(e.target.value)}><option value="work">Work</option><option value="expense">Expense</option></select></label><label>Minutes <input type="number" min="0" max="1000000" value={minutes} onChange={e=>setMinutes(e.target.value)}/></label></>}
 {section!==15&&<label>Details <textarea maxLength={3000} value={detail} onChange={e=>setDetail(e.target.value)}/></label>}
 {section===13&&<label>Monthly occurrences (1–24) <input type="number" min="1" max="24" value={count} onChange={e=>setCount(e.target.value)}/></label>}
 {error&&<p role="alert">{error}</p>}<button type="submit">Add {section===13?'draft schedule':'entry'}</button></form>
 {(section===15?job.rows.filter(r=>r.kind==='work'||r.kind==='expense'):rows).map(r=><article key={r.id}><h3>{r.label}</h3><p>{r.date||'No date'} — {money(r.cents)}{r.kind==='work'?' — '+r.minutes+' minutes':''}</p><p>{r.detail}</p>{section===18&&<label><input type="checkbox" checked={r.done} onChange={e=>patch({rows:job.rows.map(x=>x.kind==="vendor-quote"?{...x,done:x.id===r.id&&e.target.checked}:x)})}/> Selected for planning</label>}<button type="button" onClick={()=>remove(r.id)}>Remove {r.label}</button></article>)}</>}
 </div>;
}
