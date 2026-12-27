import {ReportKind,ReportPeriod,ReportRow,reportInput,summarizeReports} from './workspaceReports';

export type ComparisonMode='none'|'same-length'|'calendar';
export type DateRange={from:string;to:string};
export type ComparisonPage={actorId:string;records:ReportRow[];count:number|null;proven:boolean;complete:boolean;nextCursor:string|null;readAt:string;consistency:string;kind?:ReportKind;from?:string;to?:string};
export function comparisonRange(range:DateRange,mode:ComparisonMode,period:ReportPeriod|'custom'):DateRange|null{
 reportInput(new URLSearchParams(range));
 if(mode==='none')return null;
 let start:Date,end:Date;
 if(mode==='same-length'){
  const days=(Date.parse(range.to)-Date.parse(range.from))/86400000+1;
  end=new Date(Date.parse(range.from)-86400000);start=new Date(end.getTime()-(days-1)*86400000);
 }else if(mode==='calendar'&&(period==='month'||period==='previous-month')){
  start=new Date(range.from+'T00:00:00Z');start.setUTCDate(1);start.setUTCMonth(start.getUTCMonth()-1);
  end=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0));
 }else throw Error('Previous calendar period requires a calendar-month quick range.');
 const result={from:start.toISOString().slice(0,10),to:end.toISOString().slice(0,10)};
 reportInput(new URLSearchParams(result));return result;
}
export async function readComparisonPeriod(kind:ReportKind,range:DateRange,expectedActorId:string|null,request:typeof fetch,isCurrent:()=>boolean){
 const rows:ReportRow[]=[];let total:number|null=null,after:string|null=null,actor=expectedActorId;
 const seen=new Set<string>();let previousRead=0;
 for(let page=0;page<100;page++){
  if(!isCurrent())throw Error('Stale report load.');
  const params=new URLSearchParams({kind,...range,...(actor?{expectedActorId:actor}:{}),...(after?{after}:{})});
  const response=await request('/api/workspace-reports?'+params,{method:'GET',cache:'no-store'});
  const part:ComparisonPage&{error?:string}=await response.json();
  if(!isCurrent())throw Error('Stale report load.');
  if(!response.ok)throw Error(part.error||'Comparison unavailable. Reload the report.');
  if(!part.actorId||(actor&&part.actorId!==actor))throw Error('Account changed. Reload this page.');
  actor=part.actorId;
  if(part.kind!==kind||part.from!==range.from||part.to!==range.to)throw Error('Report period changed. Comparison withheld.');
  const read=Date.parse(part.readAt);
  if(!Number.isFinite(read)||read<previousRead||typeof part.consistency!=='string')throw Error('Report read could not be verified.');
  previousRead=read;
  if(part.proven!==true||!Number.isSafeInteger(part.count)||part.count!<0||!Array.isArray(part.records)||part.records.length>100||part.count!<part.records.length||(part.count!>0&&!part.records.length))throw Error('Record count could not be verified. Comparison withheld.');
  if(total===null)total=part.count;
  if(total!==rows.length+part.count!)throw Error('Records changed during comparison. Reload the report.');
  for(const row of part.records){
   if(typeof row.id!=='string'||!row.id||seen.has(row.id)||row.id<=(rows.length?rows[rows.length-1].id:after||''))throw Error('Duplicate or unordered records. Comparison withheld.');
   const day=kind==='time'?new Date(row.date).toISOString().slice(0,10):row.date;
   if(day<range.from||day>range.to)throw Error('Record outside requested period.');
   seen.add(row.id);rows.push(row);
  }
  const complete=part.count===part.records.length;
  if(part.complete!==complete||(complete?part.nextCursor!==null:!part.records.length||part.nextCursor!==part.records[part.records.length-1].id))throw Error('Incomplete pagination. Comparison withheld.');
  if(complete){if(rows.length!==total)throw Error('Incomplete comparison.');return {rows,total,data:part};}
  after=part.nextCursor;
 }
 throw Error('Comparison reached its 100-page limit. Narrow the dates; no partial comparison is shown.');
}
export function compareReports(current:ReportRow[],prior:ReportRow[],kind:ReportKind){
 const usable=(rows:ReportRow[])=>kind==='time'?rows.filter(r=>r.status!=='running'&&r.seconds!==null):rows;
 const key=(g:{currency:string;status:string;billable:boolean|null})=>JSON.stringify([g.currency,g.status,g.billable]);
 const now=new Map(summarizeReports(usable(current)).map(g=>[key(g),g]));
 const before=new Map(summarizeReports(usable(prior)).map(g=>[key(g),g]));
 return [...new Set([...now.keys(),...before.keys()])].sort().map(k=>{
  const a=now.get(k),b=before.get(k),g=a||b!;
  const value=(x:typeof g|undefined)=>kind==='invoices'?BigInt(x?.amountMinor||'0'):BigInt(x?.seconds||0);
  const current=value(a),previous=value(b),difference=current-previous;
  // Integer arithmetic retains exact monetary totals; percentages are rounded to 0.01%.
  const magnitude=difference<BigInt(0)?-difference:difference;
  const hundredths=previous===BigInt(0)?null:(magnitude*BigInt(10000)+previous/BigInt(2))/previous;
  const change=hundredths===null?'No baseline':(difference<BigInt(0)?'-':difference>BigInt(0)?'+':'')+(hundredths/BigInt(100))+'.'+String(hundredths%BigInt(100)).padStart(2,'0')+'%';
  return {key:k,currency:g.currency,status:g.status,billable:g.billable,current:current.toString(),previous:previous.toString(),change};
 });
}
