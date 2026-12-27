'use client';
import {useEffect,useRef,useState} from 'react';
import SchedulingCalendar from '../../../components/SchedulingCalendar';
import CalendarDueNext from '../../../components/CalendarDueNext';
import CalendarBookingLink from '../../../components/CalendarBookingLink';
import WorkspaceNav from '../../../components/WorkspaceNav';
import {SchedulingData,calendarMonthBounds,availabilityMatches} from '../../../lib/workspaceScheduling';
import '../../../components/workspace-editorial.css';
export default function CalendarPage(){
 const [data,setData]=useState<SchedulingData|null>(null),[busy,setBusy]=useState(true),[error,setError]=useState('');
 const [month,setMonth]=useState('');
 const actor=useRef(''),generation=useRef(0);
 async function refresh(){
  if(!month)return;const request=++generation.current;
  setBusy(true);setError('');setData(null);
  try{
   const response=await fetch('/api/workspace-scheduling?calendarMonth='+encodeURIComponent(month),{cache:'no-store'}),body=await response.json();
   if(request!==generation.current)return;
   if(!response.ok)throw Error(body.error||'Unable to load your calendar.');
   if(actor.current&&body.actorId!==actor.current)throw Error('Account changed. Reload this page to view the new account.');
   if(typeof body.actorId!=='string'||!body.actorId||!Array.isArray(body.bookings)||!Array.isArray(body.availability)||typeof body.truncated!=='boolean')throw Error('Calendar response is incomplete. Please retry.');
   if(body.calendarMonth!==month)throw Error('Calendar month did not match. Please refresh.');
   if(body.truncated)throw Error('There are too many bookings or active schedules to show this month completely (500-record limit). Choose another month or open scheduling management.');
   // Refuse incomplete display records rather than render an empty, apparently free day.
   for(const booking of body.bookings){
    if(!booking||typeof booking.id!=='string'||typeof booking.attendee!=='string'||!['confirmed','canceled'].includes(booking.status)||typeof booking.starts_at!=='string'||typeof booking.ends_at!=='string'||!Number.isFinite(Date.parse(booking.starts_at))||!Number.isFinite(Date.parse(booking.ends_at))||Date.parse(booking.ends_at)<=Date.parse(booking.starts_at))throw Error('Calendar appointments are incomplete. Please retry.');
   }
   for(const rule of body.availability){
    if(!rule||typeof rule.id!=='string'||typeof rule.title!=='string'||typeof rule.active!=='boolean'||typeof rule.timezone!=='string'||!Number.isInteger(rule.weekday)||rule.weekday<0||rule.weekday>6||!Number.isInteger(rule.start_minute)||!Number.isInteger(rule.end_minute)||rule.start_minute<0||rule.end_minute>1440||rule.end_minute<=rule.start_minute)throw Error('Calendar working hours are incomplete. Please retry.');
    new Intl.DateTimeFormat('en',{timeZone:rule.timezone});
    availabilityMatches(rule.weekday,rule.recurrence,month+'-01');
   }
   actor.current=body.actorId;
   setData(body);
  }catch(e){if(request!==generation.current)return;setError(e instanceof Error?e.message:'Unable to load your calendar. Please retry.');}finally{if(request===generation.current)setBusy(false);}
 }
 useEffect(()=>{const now=new Date();setMonth(String(now.getFullYear())+'-'+String(now.getMonth()+1).padStart(2,'0'));},[]);
 useEffect(()=>{void refresh();return ()=>{generation.current++;};},[month]);
 function changeMonth(value:string){try{calendarMonthBounds(value);}catch(e){setError((e as Error).message);return;}if(value===month){void refresh();return;}setBusy(true);setError('');setData(null);generation.current++;setMonth(value);}
 return <div className="editorial-shell"><WorkspaceNav active="scheduling"/><main className="editorial-main calendar-page">
  <header className="editorial-header"><div><p className="editorial-eyebrow">YOUR WORKSPACE / CALENDAR</p><h1>Your day, in one place.</h1><p>Browse saved bookings and scheduled working-hour patterns. Select a day, then open its management controls.</p></div></header>
  <nav aria-label="Calendar actions" className="flex flex-wrap gap-4"><a href="/workspace/scheduling#availability">Set working hours</a><a href="/workspace/scheduling/public">Manage customer booking link</a><a href="/workspace/scheduling/time-off">View and manage time off</a><a href="/workspace/scheduling">Scheduling management</a></nav>
  <div className="calendar-page-tools">
   <label>View month<input type="month" min="1900-01" max="2199-12" value={month} onChange={e=>changeMonth(e.target.value)}/></label>
   <button disabled={busy} onClick={()=>void refresh()}>{busy?'Loading calendar...':error?'Retry calendar':'Refresh calendar'}</button>
   <details className="calendar-share-disclosure"><summary>Share your booking link</summary><CalendarBookingLink actorId={data?.actorId||''} disabled={busy||!!error||!data}/></details>
  </div>
  <SchedulingCalendar actorId={actor.current} bookings={data?.bookings||[]} availability={data?.availability||[]} loadState={busy?'loading':error||!data?'error':'ready'} loadError={error} managementPath="/workspace/scheduling" displayMonth={month} onMonthChange={changeMonth}/>
  <CalendarDueNext key={data?.actorId||'none'} actorId={!busy&&!error?data?.actorId||'':''}/>
 </main></div>;
}
