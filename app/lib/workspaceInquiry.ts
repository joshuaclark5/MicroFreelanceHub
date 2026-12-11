import {validId} from './workspaceScheduling';
import {templatePublicCopy} from './templatePublicCopy';

// Do not silently rewrite consent or a question. Withhold unsafe public forms
// and let the owner publish a new version, preserving the immutable source.
export const inquiryConsentV1='I agree to share my name, reply email and project details with the business that shared this form so it can review and respond to this inquiry.';
export function publishableInquiryForm(form:{title?:unknown;version?:unknown;consentVersion?:unknown;consent?:unknown;fields?:unknown}){
  if(!form||form.consentVersion!==1||form.consent!==inquiryConsentV1||!Number.isInteger(form.version)||Number(form.version)<1||
    !Array.isArray(form.fields)||form.fields.length<1||form.fields.length>8)return false;
  return [form.title,...form.fields.map(f=>f?.label)].every(
    value=>typeof value==='string'&&value.trim()!==''&&templatePublicCopy(value,'')===value.trim()
  );
}

function object(value:unknown):Record<string,unknown>{
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid fields.');
  return value as Record<string,unknown>;
}
function exact(input:Record<string,unknown>,fields:string[]){
  if(Object.keys(input).length!==fields.length||fields.some(key=>!Object.hasOwn(input,key)))throw Error('Invalid fields.');
}
function text(input:unknown,max:number,min=1){
  return typeof input==='string' && input.trim().length>=min && input.length<=max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input);
}
const uuid4=(id:unknown)=>typeof id==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id);
export function inquirySubmission(value:unknown){
  const b=object(value);
  exact(b,['operationId','version','consentVersion','name','email','brief','answers','consented','challenge','website']);
  if(!uuid4(b.operationId)||b.consentVersion!==1||!Number.isInteger(b.version)||Number(b.version)<1||Number(b.version)>2147483647||
    !text(b.name,160)||/[\r\n\t]/.test(String(b.name))||!text(b.email,254)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(String(b.email))||String(b.email).split('@').length!==2||!text(b.brief,2000)||
    b.consented!==true||b.website!==''||typeof b.challenge!=='string'||b.challenge.length>180)throw Error('Invalid inquiry.');
  const answers=object(b.answers);
  if(Object.keys(answers).length>8||Object.entries(answers).some(([k,v])=>!/^q[1-8]$/.test(k)||!text(v,2000,0)))throw Error('Invalid answers.');
  const {challenge,website,...payload}=b;
  return {challenge,payload};
}
export function inquiryCommand(value:unknown){
  const b=object(value);
  if(!validId(b.expectedActorId))throw Error('Reload the workspace.');
  const keys=['action','expectedActorId'];
  if(b.action==='preview'){
    exact(b,[...keys,'intakeId']);if(!validId(b.intakeId))throw Error('Choose a saved question set.');
  }else if(b.action==='publish'){
    exact(b,[...keys,'intakeId','operationId','expectedVersion','consentVersion']);
    if(!validId(b.intakeId)||!uuid4(b.operationId)||b.consentVersion!==1||!Number.isInteger(b.expectedVersion)||Number(b.expectedVersion)<1||Number(b.expectedVersion)>2147483647)throw Error('Review the question set and consent before publishing.');
  }else if(b.action==='disable'){
    exact(b,[...keys,'linkId']);if(!validId(b.linkId))throw Error('Choose an inquiry link.');
  }else if(b.action==='accept'){
    exact(b,[...keys,'inquiryId','clientId','title']);
    if(!validId(b.inquiryId)||!validId(b.clientId)||!text(b.title,160))throw Error('Choose a client and opportunity title.');
  }else throw Error('Unsupported action.');
  return b;
}
// PostgREST filter literals below accept only this closed timestamp syntax and UUIDs.
export function inboxCursor(q:URLSearchParams,actor:string){
  if(!q.toString())return null;
  if([...q.keys()].length!==3||q.get('actor')!==actor)throw Error('Invalid or stale page.');
  const time=q.get('before')||'',id=q.get('beforeId')||'';
  if(!validId(id)||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(time)||!Number.isFinite(Date.parse(time)))throw Error('Invalid cursor.');
  return {time,id};
}
