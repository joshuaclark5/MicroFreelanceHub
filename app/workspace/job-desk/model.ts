export type Entry={id:string;kind:string;label:string;detail:string;date:string;time:string;owner:string;minutes:number;cents:number;count:number;done:boolean}
export type Job={id:string;title:string;client:string;stage:string;scope:string;source:string;due:string;price:number;memo:string;invoiceDate:string;terms:string;rows:Entry[]}
export type Props={job:Job;jobs:Job[];business:string;section:number;pending:(value:boolean)=>void;patch:(fields:Partial<Omit<Job,'id'>>)=>boolean;add:(...items:Entry[])=>boolean;edit:(id:string,fields:Partial<Entry>)=>void;remove:(id:string)=>void;go:(n:number)=>void;open:(jobId:string,n:number)=>void}
export type Desk={format:'MFH-Job-Desk-1';business:string;jobs:Job[]}
export const stages=['Lead','Quoted','Active','Complete','Lost']
export function row(kind:string,label:string,fields:Partial<Entry>={}):Entry{
  return {detail:'',date:'',time:'',owner:'',minutes:0,cents:0,count:0,done:false,...fields,id:crypto.randomUUID(),kind,label:label.trim()}
}
export function newJob(title:string,client:string):Job{
  return {id:crypto.randomUUID(),title:title.trim(),client:client.trim(),source:'',stage:'Lead',scope:'',price:0,due:'',memo:'',invoiceDate:'',terms:'',rows:[]}
}
export function amount(text:string){
  if(!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text.trim())||Number(text)>1000000)
    throw Error('Enter a USD amount from 0 to 1,000,000 with up to two decimals.')
  return Math.round(Number(text)*100)
}
export const money=(cents:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100)
export const total=(j:Job)=>j.price+j.rows.reduce((n,r)=>r.kind==='change'&&r.done?n+r.cents:n,0)
export const maxBytes=4000000
export function download(filename:string,text:string){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  a.download=filename.replace(/[^a-zA-Z0-9_.-]/g,'_')
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function check(ok:unknown,reason:string):asserts ok{
  if(!ok)throw Error(reason)
}
function shape(v:unknown,keys:string){
  const names=keys.split(' ')
  check(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===names.length&&names.every(k=>Object.prototype.hasOwnProperty.call(v,k)),'Unexpected job file format.')
}
function text(v:string,n=160,required=false){
  check(typeof v==='string'&&v.length<=n&&(!required||v.trim())&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v),'Check that required text is present and within its length limit.')
}
function date(d:string){
  check(d===''||(typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d),'Use a calendar date from 2000 through 2099.')
}
function integer(n:number,max:number){
  check(Number.isSafeInteger(n)&&n>=0&&n<=max,'A number is outside the supported range.')
}
export function validate(d:Desk){
  shape(d,'format business jobs')
  check(d.format==='MFH-Job-Desk-1'&&Array.isArray(d.jobs)&&d.jobs.length<=50,'Choose a Job desk file with at most 50 jobs.')
  text(d.business)
  const ids=new Set<string>()
  function id(v:string){
    check(typeof v==='string'&&/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(v)&&!ids.has(v),'Missing or repeated record ID.')
    ids.add(v)
  }
  let entries=0
  const visits:number[][]=[]
  for(const j of d.jobs){
    shape(j,'id title client source stage scope price due memo invoiceDate terms rows')
    id(j.id);text(j.memo,3000);text(j.terms,3000);date(j.invoiceDate);text(j.title,160,true);text(j.client);text(j.source);text(j.scope,3000);date(j.due);integer(j.price,100000000)
    check(stages.includes(j.stage)&&Array.isArray(j.rows)&&j.rows.length<=250,'Check the job stage and the 250 item limit.')
    entries+=j.rows.length
    check(entries<=2000,'This file exceeds the limit of 2,000 items.')
    for(const r of j.rows){
      shape(r,'id kind label detail date time owner minutes cents count done')
      id(r.id);text(r.label,160,true);text(r.detail,3000);text(r.owner);date(r.date)
      check(typeof r.kind==='string'&&/^[a-zA-Z][\w-]{0,39}$/.test(r.kind)&&typeof r.done==='boolean','Invalid item type or completion flag.')
      check(typeof r.time==='string'&&(r.time===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)),'Choose a valid time.')
      check('task service change milestone recurring-draft work expense subscription-budget vendor-quote visit availability conversation rule run meeting guest'.split(' ').includes(r.kind),'Unknown item type.')
      if(r.kind==='visit'||r.kind==='availability'){
        check(r.date&&r.time&&r.minutes>0&&Number(r.time.slice(0,2))*60+Number(r.time.slice(3))+r.minutes<=1440,'Invalid visit or availability window.')
        if(r.kind==='visit'){
          const start=Date.parse(r.date+'T'+r.time+':00Z')
          visits.push([start,start+60000*r.minutes])
        }
      }
      integer(r.cents,100000000);integer(r.minutes,1000000);integer(r.count,1000000)
    }
  }
  visits.sort((a,b)=>a[0]-b[0])
  check(!visits.some(([start],i)=>i>0&&start<visits[i-1][1]),'Visits overlap. No changes applied.')
  check(new Blob([JSON.stringify(d)]).size<=maxBytes,'This desk exceeds 4 MB. Use a smaller file.')
  return d
}
