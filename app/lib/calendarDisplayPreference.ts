'use client';
import {useEffect, useState} from 'react';
import {businessTimezone} from './businessTimezone';

export const displayPreferenceKey=(actorId:string)=>'mfh:calendar-display-timezone:v1:'+encodeURIComponent(actorId);
type Preference={actorId:string;zone:string;status:'local'|'temporary'|'unknown'};
export function browserDisplayZone(){
 try{return businessTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone)||'UTC';}catch{return 'UTC';}
}
export function readDisplayPreference(actorId:string, storage:()=>Pick<Storage,'getItem'>, fallback=browserDisplayZone()):Preference{
 const zone=businessTimezone(fallback)||'UTC';
 if(!actorId)return {actorId,zone,status:'unknown'};
 try{return {actorId,zone:businessTimezone(storage().getItem(displayPreferenceKey(actorId)))||zone,status:'local'};}
 catch{return {actorId,zone,status:'temporary'};}
}
export function chooseDisplayPreference(current:Preference, actorId:string, value:string, storage:()=>Pick<Storage,'setItem'>):Preference{
 const zone=businessTimezone(value);
 // A handler from an identity transition must never write the previous actor's zone.
 if(!zone||current.actorId!==actorId)return current;
 if(!actorId)return {...current,zone,status:'unknown'};
 try{storage().setItem(displayPreferenceKey(actorId),zone);return {...current,zone,status:'local'};}
 catch{return {...current,zone,status:'temporary'};}
}
export function currentUtcOffset(zone:string, now=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,timeZoneName:'longOffset'}).formatToParts(now);
 const offset=(parts.find(part=>part.type==='timeZoneName')?.value||'GMT').replace('GMT','UTC');
 return offset==='UTC'?'UTC+00:00':offset;
}
export function useCalendarDisplayPreference(actorId=''){
 const [preference,setPreference]=useState<Preference>({actorId:'',zone:'UTC',status:'unknown'});
 const [loadedActor,setLoadedActor]=useState<string|null>(null);
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{
  setPreference(readDisplayPreference(actorId,()=>window.localStorage));
  setLoadedActor(actorId);
 },[actorId]);
 useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),60000);return ()=>window.clearInterval(timer);},[]);
 const ready=loadedActor===actorId;
 function selectZone(value:string){
  if(!ready)return;
  // Persist only from an explicit control action, never an initialization effect
  // or state updater (React may replay those).
  setPreference(chooseDisplayPreference(preference,actorId,value,()=>window.localStorage));
 }
 const disclosure=preference.status==='unknown'
  ?'Display only. Account identity unavailable; this choice is temporary and is not saved.'
  :preference.status==='temporary'
   ?'Display only. Browser storage is unavailable; this choice is temporary and is not saved.'
   :'Display only. Choices are saved for this account in this browser, not synced across devices.';
 return {zone:ready?preference.zone:'UTC',ready,selectZone,disclosure,offset:currentUtcOffset(ready?preference.zone:'UTC',now)};
}
