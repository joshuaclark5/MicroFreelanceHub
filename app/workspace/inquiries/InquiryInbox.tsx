'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import WorkspaceNav from '../../components/WorkspaceNav';
import {inquiryConsentV1} from '../../lib/workspaceInquiry';
import './inquiries.css';

type Submitted={
 id:string;name:string;email:string;brief:string;answers:Record<string,string>;
 form_snapshot:{title:string;version:number;fields:{id:string;label:string}[];consent:string;consentVersion?:number};
 status:string;opportunity_id:string|null;created_at:string;
};
type Cursor={before:string;beforeId:string}|null;
type Data={actorId:string;intakes:{id:string;title:string;version:number}[];clients:{id:string;name:string}[];
 links:{id:string;title:string;handle:string;active:boolean;created_at:string}[];inquiries:Submitted[];truncated:boolean;next:Cursor;nextLinkId:string|null};
type Action={action:'publish';intakeId:string;operationId:string;expectedVersion:number;consentVersion:number}|{action:'disable';linkId:string}|{action:'accept';inquiryId:string;clientId:string;title:string};
type Preview={actorId:string;intakeId:string;title:string;version:number;consent:string;consentVersion:number;fields:{id:string;label:string;required:boolean}[]};
type Mutation=Action&{expectedActorId:string};
const api='/api/workspace-inquiries';

function Triage({item,clients,disabled,send}:{item:Submitted;clients:Data['clients'];disabled:boolean;send:(p:Action)=>void}){
 const form=item.form_snapshot, accepted=item.status==='accepted';
 return <article className="inq-card"><header><div><h3>{item.name}</h3><p>{item.email}</p></div><span className="inq-badge">{accepted?'Accepted':'New inquiry'}</span></header>
 <p><time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time> · {form.title} · version {form.version}</p>
 <h4>Project brief</h4><p className="inq-answer">{item.brief}</p>
 <details><summary>Submitted answers and consent</summary><dl>{form.fields.map(f=><div key={f.id}><dt>{f.label}</dt><dd>{item.answers[f.id]||'No answer provided'}</dd></div>)}<dt>Consent text at submission{form.consentVersion!=null?' · version '+form.consentVersion:''}</dt><dd>{form.consent}</dd></dl></details>
 {accepted?<p>Added to <Link href="/workspace/crm">Opportunities</Link>.</p>:
 <details><summary>Review and accept</summary><p>Choose the saved client this inquiry belongs to. This adds a lead opportunity, not a booked or paid project. Nothing is sent.</p>
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);send({action:'accept',inquiryId:item.id,clientId:String(f.get('clientId')||''),title:String(f.get('title')||'').trim()});}}>
 <fieldset disabled={disabled||!clients.length}><label>Match to a saved client<select name="clientId" required defaultValue=""><option value="">Choose the correct client</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name} · {c.id.slice(-8)}</option>)}</select></label>
 <label>Opportunity title<input name="title" maxLength={160} required placeholder="e.g. Storefront design"/></label><button>Accept as a lead</button></fieldset></form>
 <p>Unsure of the match? Leave this inquiry in the inbox. <Link href="/workspace/clients">Review or add a client</Link> before accepting.</p></details>}
 </article>;
}

export default function InquiryInbox(){
 const [data,setData]=useState<Data|null>(null),[pages,setPages]=useState<Cursor[]>([null]),[busy,setBusy]=useState(false),[pending,setPending]=useState<Mutation|null>(null),[message,setMessage]=useState(''),[error,setError]=useState('');
 const [intakeId,setIntakeId]=useState(''),[preview,setPreview]=useState<Preview|null>(null);
 const selection=useRef('');
 const actor=useRef<string|null>(null),flight=useRef(false),generation=useRef(0),page=pages[pages.length-1],pageRef=useRef<Cursor>(page);pageRef.current=page;
 const load=useCallback(async(cursor:Cursor)=>{
  const seq=++generation.current;setBusy(true);setError('');setData(null);setPreview(null);selection.current='';setIntakeId('');
  try{const p=new URLSearchParams();if(cursor&&actor.current){p.set('actor',actor.current);p.set('before',cursor.before);p.set('beforeId',cursor.beforeId);}
   const r=await fetch(api+(p.size?'?'+p:''),{cache:'no-store'}),b=await r.json();if(seq!==generation.current)return;
   if(!r.ok)throw Error(b.error||'Inquiry inbox unavailable.');
   if(!b.actorId||actor.current&&actor.current!==b.actorId)throw Error('Account changed. Sign in to the original account or reopen the inbox.');
   actor.current=b.actorId;setData(b);
  }catch(e){if(seq===generation.current)setError((e as Error).message);}finally{if(seq===generation.current)setBusy(false);}
 },[]);
 useEffect(()=>{void load(page);return()=>{generation.current++;};},[load,page]);
 useEffect(()=>{const refresh=()=>{if(!document.hidden&&!flight.current)void load(pageRef.current);};document.addEventListener('visibilitychange',refresh);return()=>document.removeEventListener('visibilitychange',refresh);},[load]);
 async function save(body:Mutation){
  if(flight.current||!data||body.expectedActorId!==data.actorId)return;
  flight.current=true;setBusy(true);setPending(body);setMessage('');setError('');
  try{const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),b=await r.json();
   if(!r.ok){if(r.status<500)setPending(null);if(r.status===401||r.status===409)setData(null);throw Error(b.error||'Could not confirm the change.');}
   const record=b.record;
   if(b.actorId!==body.expectedActorId||!record||
     (body.action==='publish'&&(!record.id||typeof record.active!=='boolean'||!/^[a-f0-9]{64}$/.test(record.handle)))||
     (body.action==='disable'&&(record.id!==body.linkId||record.active!==false))||
     (body.action==='accept'&&(record.status!=='accepted'||!record.opportunity_id)))
      throw Error('Outcome unconfirmed. Retry the original change.');
   setPending(null);setMessage(body.action==='publish'?(record.active?'Inquiry link published. Nothing was sent.':'This link was published previously and is now disabled. Nothing was sent.'):body.action==='disable'?'Link disabled. Previous inquiries remain in the inbox.':'Inquiry accepted as a lead opportunity.');
   await load(page);
  }catch(e){setError((e as Error).message);}finally{flight.current=false;setBusy(false);}
 }
 const send=(p:Action)=>{if(!pending&&data)void save({...p,expectedActorId:data.actorId});};
 async function loadPreview(){
  if(!data||busy||flight.current||pending||!intakeId)return;
  const expected=data.actorId,id=intakeId,seq=++generation.current;
  const source=data.intakes.find(i=>i.id===id);if(!source)return;
  setPreview(null);setError('');setMessage('');setBusy(true);flight.current=true;
  try{
   const r=await fetch(api,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'preview',intakeId:id,expectedActorId:expected})}),b=await r.json();
   if(seq!==generation.current||selection.current!==id||actor.current!==expected)return;
   if(!r.ok||b.actorId!==expected){if(r.status===401||r.status===409||b.actorId!==expected)setData(null);throw Error(b.error||'Account changed. Reload the inbox.');}
   const v=b.preview;
   if(!v||v.version!==source.version||v.consentVersion!==1||v.consent!==inquiryConsentV1||!Array.isArray(v.fields))
    throw Error('The reviewed questions or consent are unavailable. Reload the inbox.');
   setPreview({title:v.title,version:v.version,consent:v.consent,consentVersion:v.consentVersion,fields:v.fields,intakeId:id,actorId:expected});
  }catch(e){if(seq===generation.current)setError((e as Error).message);}
  finally{flight.current=false;if(seq===generation.current)setBusy(false);}
 }
 function publishReviewed(){
  if(!preview||preview.actorId!==data?.actorId||preview.intakeId!==selection.current||
    !data.intakes.some(i=>i.id===preview.intakeId&&i.version===preview.version))return;
  send({action:'publish',intakeId:preview.intakeId,expectedVersion:preview.version,consentVersion:preview.consentVersion,operationId:crypto.randomUUID()});
 }
 async function moreLinks(){
  if(flight.current||!data?.nextLinkId||pending||busy)return;
  const seq=++generation.current,expected=data.actorId;
  flight.current=true;setBusy(true);setError('');
  try{
   const p=new URLSearchParams({linksAfter:data.nextLinkId,actor:expected});
   const r=await fetch(api+'?'+p,{cache:'no-store'}),b=await r.json();
   if(seq!==generation.current)return;
   if(!r.ok||b.actorId!==expected||actor.current!==expected){
    if([401,409].includes(r.status)||b.actorId!==expected)setData(null);
    throw Error(b.error||'Account changed. Reopen the inbox.');
   }
   if(!Array.isArray(b.links))throw Error('Link page unavailable.');
   setData(previous=>{
    if(!previous||previous.actorId!==expected||seq!==generation.current)return previous;
    const unique=new Map(previous.links.map(l=>[l.id,l]));
    for(const link of b.links as Data['links'])unique.set(link.id,link);
    return {...previous,links:[...unique.values()],nextLinkId:b.nextLinkId};
   });
  }catch(e){if(seq===generation.current)setError((e as Error).message);}
  finally{flight.current=false;if(seq===generation.current)setBusy(false);}
 }
 const disabled=busy||Boolean(pending);
 return <div className="d4-shell"><WorkspaceNav active="crm"/><div className="inq-main">
 <Link href="/workspace/crm">← Opportunities</Link><p className="inq-kicker">OWNER WORKSPACE</p><h1>Project inquiries</h1>
 <p>Give prospects a way to describe a job without booking a meeting. Review each inquiry here before adding it to your pipeline.</p>
 {error&&<p role="alert">{error}</p>}{message&&<p role="status">{message}</p>}
 {busy&&<p role="status">Checking your inbox…</p>}
 {pending&&<div className="inq-card"><p>The last change is not yet confirmed. Keep this page open and retry the same change before making another.</p><button disabled={busy||!data} onClick={()=>void save(pending)}>Retry same change</button></div>}
 <button type="button" disabled={busy} onClick={()=>void load(page)}>Refresh inbox</button>
 {!data&&!busy&&<p><Link href="/login">Sign in</Link> to view your inbox.</p>}
 {data&&<>{data.truncated&&<p role="status">Some lists are limited. Missing items are not evidence that a record does not exist.</p>}
 <section><h2>Share an inquiry form</h2><p>Publish a separate link for a saved question set. Anyone with the link can submit; it won’t collect payments, book time, or change your booking links.</p>
 <form onSubmit={e=>{e.preventDefault();void loadPreview();}}><fieldset disabled={disabled||!data.intakes.length}><label>Question set<select name="intakeId" value={intakeId} onChange={e=>{selection.current=e.target.value;setIntakeId(e.target.value);setPreview(null);}} required><option value="">Choose saved questions</option>{data.intakes.map(i=><option key={i.id} value={i.id}>{i.title} · v{i.version}</option>)}</select></label><button>Preview inquiry form</button></fieldset></form>
 {preview&&<section className="inq-card" aria-label="Guest form preview"><h3>{preview.title}</h3><p>Check what the visitor will see before sharing. Use questions appropriate for a project inquiry, not booking, payments, or marketing. The link is not published by previewing.</p>
 <h4>Information requested</h4><ul><li>Your name (required)</li><li>Reply email (required)</li><li>Project brief (required)</li>
 {preview.fields.map(f=><li key={f.id}>{f.label} ({f.required?'required':'optional'})</li>)}</ul>
 <h4>Required consent · version {preview.consentVersion}</h4><p>{preview.consent}</p>
 <button type="button" disabled={disabled} onClick={publishReviewed}>Publish reviewed inquiry link</button></section>}
 <p><Link href="/workspace/scheduling">Manage saved intake questions</Link></p>
 {data.links.map(l=><div className="inq-card" key={l.id}><strong>{l.title}</strong> · {l.active?'Active link':'Disabled'}
 {l.active&&<><label>Shareable inquiry address<input readOnly value={window.location.origin+'/inquire/'+encodeURIComponent(l.handle)} onFocus={e=>e.target.select()}/></label>
 <button type="button" disabled={disabled} onClick={()=>send({action:'disable',linkId:l.id})}>Disable link</button></>}</div>)}
 {data.nextLinkId&&<button type="button" disabled={disabled} onClick={()=>void moreLinks()}>Load more inquiry links</button>}</section>
 <section><h2>Received inquiries</h2>{!data.inquiries.length&&<p>No inquiries on this page.</p>}
 {data.inquiries.map(item=><Triage key={item.id} clients={data.clients} disabled={disabled} item={item} send={send}/>)}
 <nav aria-label="Inbox pages">{pages.length>1&&<button disabled={disabled} onClick={()=>setPages(p=>p.slice(0,-1))}>Newer inquiries</button>} {data.next&&<button disabled={disabled} onClick={()=>setPages(p=>[...p,data.next])}>Older inquiries</button>}</nav></section></>}
 </div></div>;
}
