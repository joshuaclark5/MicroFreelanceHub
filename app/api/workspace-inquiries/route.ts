import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {createRouteHandlerClient} from '@supabase/auth-helpers-nextjs';
import {inboxCursor,inquiryCommand,publishableInquiryForm} from '../../lib/workspaceInquiry';
import {boundedJson} from '../../lib/publicBooking';
import {validId} from '../../lib/workspaceScheduling';

export const dynamic='force-dynamic';
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
async function handle(req:Request){
 if(process.env.PUBLIC_INQUIRY_ENABLED!=='true')return reply({error:'Inquiries unavailable.'},404);
 const url=new URL(req.url),writing=req.method==='POST';
 if(writing&&req.headers.get('origin')!==url.origin)return reply({error:'Request origin not allowed.'},403);
 if(writing&&req.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({error:'JSON required.'},415);
 if(writing&&url.search)return reply({error:'Unexpected filters.'},400);
 try{
  const cookieStore=cookies(),db=createRouteHandlerClient({cookies:()=>cookieStore});
  const {data:{user},error}=await db.auth.getUser();
  if(error||!user)return reply({error:'Sign in required.'},401);
  if(writing){
   let payload;try{payload=inquiryCommand(await boundedJson(req,4096));}catch{return reply({error:'Invalid inquiry operation.'},400);}
   if(payload.expectedActorId!==user.id)return reply({error:'Account changed. Reload your workspace.'},409);
   if(payload.action==='preview'||payload.action==='publish'){
    const source=await db.rpc('workspace_inquiry_preview',{intake_id:payload.intakeId});
    if(source.error?.code==='P0002')return reply({error:'Question set unavailable.'},404);
    if(source.error)throw Error('Unavailable');
    const form=source.data;
    if(!publishableInquiryForm(form))return reply({error:'Choose a question set with plain-text project questions and current inquiry consent.'},409);
    if(payload.action==='preview'){
      const {title,version,consentVersion,consent}=form;
      return reply({actorId:user.id,preview:{title,version,consentVersion,consent,fields:form.fields.map(({id,label,required})=>({id,label,required}))}});
    }
    if(payload.expectedVersion!==form.version||payload.consentVersion!==form.consentVersion)return reply({error:'The form changed. Preview again before publishing.'},409);
   }
   const r=await db.rpc('workspace_inquiry_manage',{payload});
   if(r.error){
    if(['22023','23505','40001','P0002','P0001','23503'].includes(r.error.code))return reply({error:'Record unavailable or changed. Reload your inbox.'},409);
    throw Error('Unavailable');
   }
   return reply({actorId:user.id,record:r.data});
  }
  const linksQuery=()=>db.from('workspace_inquiry_links').select('id,handle,title,active,created_at',{count:'exact'}).eq('owner_id',user.id).order('id').limit(101);
  const linksPage=(data:Record<string,any>[],count:number|null)=>{
   const links=data.slice(0,100),last=links[links.length-1];
   return {links,nextLinkId:last&&(count==null?data.length>=100:count>links.length)?last.id:null};
  };
  if(url.searchParams.has('linksAfter')){
   const id=url.searchParams.get('linksAfter');
   if([...url.searchParams.keys()].length!==2||url.searchParams.get('actor')!==user.id||!validId(id))return reply({error:'Invalid or stale links page.'},400);
   const r=await linksQuery().gt('id',id);
   if(r.error||!r.data)throw Error('Unavailable');
   return reply({actorId:user.id,...linksPage(r.data,r.count)});
  }
  let cursor;try{cursor=inboxCursor(url.searchParams,user.id);}catch{return reply({error:'Invalid or stale inbox page. Reload your inbox.'},400);}
  let inbox=db.from('workspace_inquiries').select('id,name,email,brief,answers,form_snapshot,status,opportunity_id,created_at',{count:'exact'}).eq('owner_id',user.id)
    .order('created_at',{ascending:false}).order('id',{ascending:false}).limit(51);
  if(cursor)inbox=inbox.or('created_at.lt.'+cursor.time+',and(created_at.eq.'+cursor.time+',id.lt.'+cursor.id+')');
  const [a,b,c,d]=await Promise.all([
    db.from('workspace_scheduling_intakes').select('id,title,version',{count:'exact'}).eq('owner_id',user.id).order('version',{ascending:false}).limit(500),
    db.from('workspace_clients').select('id,name',{count:'exact'}).eq('owner_id',user.id).order('name').order('id').limit(500),
    linksQuery(),
    inbox
  ]);
  if([a,b,c,d].some(r=>r.error||!r.data))throw Error('Unavailable');
  const records=(d.data||[]).slice(0,50),last=records[records.length-1];
  const hasMore=!!last&&(d.count!=null?d.count>records.length:(d.data||[]).length>=50);
  return reply({actorId:user.id,intakes:a.data,clients:b.data,...linksPage(c.data,c.count),inquiries:records,
    next:hasMore?{before:last.created_at,beforeId:last.id}:null,
    truncated:[a,b].some(r=>r.count==null||r.count>r.data!.length)||d.count==null||c.count==null});
 }catch{return reply({error:'Inquiries unavailable. If saving, keep the same request to retry.'},503);}
}
export const GET=handle;
export const POST=handle;
