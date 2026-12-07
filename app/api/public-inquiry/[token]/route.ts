import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
import {boundedJson,validHandle} from '../../../lib/publicBooking';
import {bookingChallenge,verifyBookingChallenge,bookingIdentity} from '../../../lib/server/publicBooking';
import {inquirySubmission,publishableInquiryForm} from '../../../lib/workspaceInquiry';

export const dynamic='force-dynamic';
function reply(body:unknown,status=200){
 return NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff',...(status===429?{'Retry-After':'3600'}:{})}});
}
async function handle(req:Request,{params}:{params:{token:string}}){
 const writing=req.method==='POST',handle=params.token;
 const unavailable=()=>reply({error:'Inquiry link unavailable.'},404);
 if(process.env.PUBLIC_INQUIRY_ENABLED!=='true'||!validHandle(handle)||new URL(req.url).search)return unavailable();
 if(writing&&req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'Request origin not allowed.'},403);
 if(writing&&req.headers.get('content-type')?.split(';')[0]!=='application/json')return reply({error:'JSON required.'},415);
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return reply({error:'Inquiry temporarily unavailable.'},503);
 // Namespace the challenge and identity separately from booking; never return/log service credentials.
 const namespace='inquiry:'+handle;
 let body:ReturnType<typeof inquirySubmission>|null=null;
 if(writing){
  try{body=inquirySubmission(await boundedJson(req,84000));}catch{return reply({error:'Check the inquiry fields and consent.'},400);}
  if(!verifyBookingChallenge(key,namespace,body.challenge))return reply({error:'Refresh the form before sending.'},400);
 }
 try{
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const limit=await db.rpc('public_inquiry_throttle',{handle,identity_hash:bookingIdentity(key,req),writing});
  if(limit.error)throw Error('Unavailable');
  if(limit.data!==true)return reply({error:'Link unavailable or request limit reached.'},429);
  const result=await db.rpc('public_inquiry_service',{handle,payload:body?.payload??null});
  if(result.error){
   if(result.error.code==='53300')return reply({error:'Request limit reached.'},429);
   if(['22023','23505','40001','P0002','P0001'].includes(result.error.code))return writing?reply({error:'Form unavailable or changed. Review before sending.'},409):unavailable();
   throw Error('Unavailable');
  }
  // Shape the public surface explicitly even if the database implementation changes.
  if(writing)return result.data?.received===true?reply({received:true}):reply({error:'Receipt unavailable.'},503);
  const form=result.data;
  if(!publishableInquiryForm(form)||!Number.isInteger(form.version))return unavailable();
  return reply({title:form.title,consent:form.consent,consentVersion:form.consentVersion,version:form.version,fields:form.fields.map(({id,label,required}:{id:string,label:string,required:boolean})=>({id,label,required})),challenge:bookingChallenge(key,namespace)});
 }catch{return reply({error:'Inquiry temporarily unavailable. If you submitted, retry the same inquiry.'},503);}
}
export const GET=handle;
export const POST=handle;
