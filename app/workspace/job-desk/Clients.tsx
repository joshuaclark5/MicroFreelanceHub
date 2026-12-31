'use client';
import { useState } from 'react';
import { Props, row, money, amount, total } from './model';
import { download } from './model';

export default function Clients(p: Props) {
  const { job, jobs, section, patch, add, edit, remove, open, business } = p;
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [owner, setOwner] = useState('');
  const [date, setDate] = useState('');
  const [error, setError] = useState('');
  const [show, setShow] = useState({ client: false, scope: false, price: false });
  const [price, setPrice] = useState((job.price/100).toFixed(2));
  const changes=job.rows.filter(r=>r.kind==='change'&&r.done).map(r=>r.label+' '+money(r.cents)).join('; ')
  const servicePrice=job.rows.filter(r=>r.kind==='service').reduce((n,r)=>n+r.cents,0)
  const priceChanged=price!==(job.price/100).toFixed(2)
  const stages = ['Lead', 'Quoted', 'Active', 'Complete', 'Lost'];
  const submit = (kind: string) => (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      if (!label.trim() || label.trim().length > 160) throw new Error('Enter a name of 1–160 characters.');
      if (job.rows.length >= 250) throw new Error('This job has reached 250 entries.');
      const cents = kind === 'service' || kind === 'change' ? amount(value) : 0;
      if(!add(row(kind, label.trim(), { cents, owner: owner.trim(), date, done:false })))return;
      setLabel(''); setValue(''); setOwner(''); setDate(''); setError('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to add entry.'); }
  };
  const form = (kind: string) => <form method="dialog" autoComplete="off" onSubmit={submit(kind)}>
    <div className="jd-line"><label>{kind === 'task' ? 'Task' : 'Name'}<input maxLength={160} required value={label} onChange={e => setLabel(e.target.value)} /></label>
    {kind === 'task' ? <><label>Owner<input maxLength={160} value={owner} onChange={e => setOwner(e.target.value)} /></label><label>Due date<input type="date" min="2000-01-01" max="2099-12-31" value={date} onChange={e => setDate(e.target.value)} /></label></> : <label>Price (USD)<input required inputMode="decimal" value={value} onChange={e => setValue(e.target.value)} /></label>}
    <button type="submit">Add {kind}</button></div>{error && <p role="alert">{error}</p>}</form>;
  const proposal = `Proposal\nBusiness: ${business}\nClient: ${job.client}\nJob: ${job.title}\nScope: ${job.scope}\nIncluded changes: ${changes||"None"}\nTotal: ${money(total(job))}`;
  if (section === 2) return <><h3>Clients</h3><label>Client label<input maxLength={160} value={job.client} onChange={e => patch({client:e.target.value})} /></label><h3>Other jobs for this client</h3>{jobs.filter(j => j.id !== job.id && job.client.trim() && j.client.trim().toLowerCase() === job.client.trim().toLowerCase()).map(j => <button key={j.id} onClick={() => open(j.id, 2)}>{j.title}</button>)}</>;
  if (section === 3) return <><h3>Sales board</h3><p className="jd-muted">Open a job to change its stage.</p>{stages.map(s => <article key={s}><h3>{s}</h3>{jobs.filter(j => j.stage === s).map(j => <div className="jd-line" key={j.id}><button onClick={() => open(j.id, 3)}>{j.title}</button>{j.id === job.id && <label>Stage<select value={job.stage} onChange={e => patch({stage:e.target.value})}>{stages.map(x => <option key={x}>{x}</option>)}</select></label>}</div>)}</article>)}</>;
  if (section === 4) return <><h3>Lead intake</h3><label>Client<input maxLength={160} value={job.client} onChange={e => patch({client:e.target.value})} /></label><label>Lead source<input maxLength={160} value={job.source} onChange={e => patch({source:e.target.value})} /></label><label>Scope<textarea maxLength={3000} value={job.scope} onChange={e => patch({scope:e.target.value})} /></label></>;
  if (section === 5) return <><h3>Tasks</h3>{form('task')}{job.rows.filter(r => r.kind === 'task').map(r => <article key={r.id}><label><input type="checkbox" checked={r.done} onChange={e => edit(r.id,{done:e.target.checked})} />{r.label}</label><label>Owner<input maxLength={160} value={r.owner} onChange={e => edit(r.id,{owner:e.target.value})} /></label><label>Due date<input type="date" min="2000-01-01" max="2099-12-31" value={r.date} onChange={e => edit(r.id,{date:e.target.value})} /></label><button onClick={() => remove(r.id)}>Remove {r.label}</button></article>)}</>;
  if (section === 6) return <><h3>Client-facing preview</h3><p className="jd-muted">Select fields to include. Preview stays on this device and is not shared.</p>{(['client','scope','price'] as const).map(k => <label key={k}><input type="checkbox" checked={show[k]} onChange={e => setShow({...show,[k]:e.target.checked})} /> Include {k}</label>)}<article><h3>{job.title}</h3>{show.client && <p>Client: {job.client}</p>}{show.scope && <p>Scope: {job.scope}</p>}{show.price && <p>Total: {money(total(job))}</p>}</article></>;
  if (section === 7) return <><h3>Service catalog</h3><p className="jd-muted">Reuse service lines from other jobs by copying them into this job.</p>{form('service')}{job.rows.filter(r => r.kind === 'service').map(r => <article key={r.id}>{r.label} — {money(r.cents)} <button onClick={() => remove(r.id)}>Remove {r.label}</button></article>)}{jobs.filter(j => j.id !== job.id).flatMap(j => j.rows.filter(r => r.kind === 'service').map(r => <article key={j.id + r.id}>{j.title}: {r.label} — {money(r.cents)} <button onClick={() => { if (job.rows.length >= 250) { setError('This job has reached 250 entries.'); return; } add(row('service',r.label,{cents:r.cents,detail:r.detail})); setError(''); }}>Copy to this job</button></article>))}<button onClick={()=>p.go(8)}>Set proposal price</button></>;
  if (section === 8) return <><h3>Proposal builder</h3>
    <form method="dialog" autoComplete="off" onSubmit={e=>{
      e.preventDefault()
      try{const n=amount(price);if(!patch({price:n}))return;p.pending(false);setPrice((n/100).toFixed(2));setError('')}catch(err){setError((err as Error).message)}
    }}>
      <label>Base price (USD)<input required inputMode="decimal" value={price} onChange={e=>{setPrice(e.target.value);p.pending(e.target.value!==(job.price/100).toFixed(2))}}/></label>
      {servicePrice>0&&<button type="button" onClick={()=>{setPrice((servicePrice/100).toFixed(2));p.pending(servicePrice!==job.price)}}>Use catalog sum {money(servicePrice)}</button>}
      <button>Apply price</button>
      {priceChanged&&<p>Apply your price to update the job and export.</p>}
      {error&&<p role="alert">{error}</p>}
    </form><label>Scope<textarea maxLength={3000} value={job.scope} onChange={e => patch({scope:e.target.value})} /></label><p>Base price: {money(job.price)}; total including selected changes: {money(total(job))}</p><pre>{proposal}</pre><button disabled={priceChanged} onClick={() => download('proposal.txt',proposal)}>Download proposal</button><button disabled={priceChanged} onClick={() => patch({stage:'Quoted'})}>Mark as quoted</button></>;
  if (section === 9) return <><h3>Scope and agreement draft</h3><p className="jd-muted">A business-document starting point for review; no signing is included.</p><p>Business: {business||"Set in Business profile"}</p><label>Additional agreement details<textarea maxLength={3000} value={job.terms} onChange={e => patch({terms:e.target.value})} /></label><button onClick={() => download('agreement-draft.txt',`Draft for review\nBusiness: ${business}\nClient: ${job.client}\nJob: ${job.title}\nScope: ${job.scope}\nIncluded changes: ${changes||"None"}\nTotal: ${money(total(job))}\nDetails: ${job.terms}`)}>Download draft</button></>;
  if (section === 10) return <><h3>Scope changes</h3><p>Check a change to include it in the project price. This is not a client approval.</p>{form('change')}{job.rows.filter(r => r.kind === 'change').map(r => <article key={r.id}><label><input type="checkbox" checked={r.done} onChange={e => edit(r.id,{done:e.target.checked})} /> Include {r.label} — {money(r.cents)}</label><button onClick={() => remove(r.id)}>Remove {r.label}</button></article>)}<p>Total: {money(total(job))}</p></>;
  return null;
}
