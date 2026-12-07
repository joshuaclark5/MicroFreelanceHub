// No third-party scripts, client storage, or HTML insertion of submitted text.
import {inquiryConsentV1} from '../workspaceInquiry';
export function inquiryDocument(nonce:string){return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer"><title>Project inquiry | MicroFreelanceHub</title>
<style nonce="${nonce}">*{box-sizing:border-box}body{margin:0;background:#f8f7f3;color:#19332f;font:17px/1.5 system-ui}main{max-width:44rem;margin:0 auto;padding:2.5rem clamp(1rem,4vw,2.5rem);overflow-wrap:anywhere}header p{letter-spacing:.12em;font-size:.8rem;font-weight:bold}h1{font-size:clamp(2rem,6vw,3rem);line-height:1.12;margin:.5em 0}fieldset{padding:0;margin:0;border:0;min-width:0}label{display:block;margin:1.2rem 0}input,textarea,button{font:inherit}input:not([type=checkbox]),textarea{display:block;width:100%;padding:.6rem;border:1px solid #688079;background:white;color:#142a24;border-radius:.4rem}textarea{min-height:5rem}button{background:#194b3d;color:white;border:0;border-radius:.4rem;padding:.65rem 1.15rem;cursor:pointer}button:disabled{opacity:.5}#consent-text{white-space:pre-wrap}.trap{position:absolute;left:-10000px}#message{font-weight:600}</style></head>
<body><main><header><p>MICROFREELANCEHUB / PROJECT INQUIRY</p><h1 id="title">Ask about a project</h1></header><p id="message" role="status" aria-live="polite">Loading inquiry form…</p><noscript>Please enable JavaScript or contact the business directly.</noscript>
<form id="form" hidden><p>Describe the work you have in mind. Your answers and reply email go to the business that shared this form. No appointment is booked, and no payment or marketing sign-up is required.</p>
<fieldset id="inputs"><label>Your name (required)<input id="name" autocomplete="name" maxlength="160" required></label><label>Reply email (required)<input id="email" type="email" autocomplete="email" maxlength="254" required></label><label>Project brief (required)<textarea id="brief" maxlength="2000" required></textarea></label><p>Please leave out sensitive personal or payment information.</p>
<div id="questions"></div><label><input type="checkbox" id="consent" required> <span id="consent-text"></span></label><label class="trap" aria-hidden="true">Website<input id="website" tabindex="-1" autocomplete="off"></label><button>Send inquiry</button></fieldset></form>
<button type="button" id="reload" hidden>Reload form</button><button type="button" id="retry" hidden>Retry same inquiry</button><p><a href="/privacy-policy" rel="noreferrer">Privacy and data requests</a></p></main>
<script nonce="${nonce}">(()=>{
 const el=id=>document.getElementById(id),endpoint='/api/public-inquiry/'+location.pathname.split('/').filter(Boolean).pop();
 let data=null,pending=null,busy=false,done=false,loadedAt=0;
 const status=t=>el('message').textContent=t;
 const req=async(opts={})=>fetch(endpoint,{cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit',...opts});
 const controls=()=>{el('inputs').disabled=busy||Boolean(pending)||done;el('retry').hidden=!pending||done;el('retry').disabled=busy;el('reload').hidden=busy||Boolean(pending)||done||Boolean(data);};
 async function load(){
  if(busy||pending||done)return;busy=true;controls();
  try{const r=await req(),b=await r.json();if(!r.ok)throw Error(b.error||'Inquiry form unavailable.');
   if(b.consentVersion!==1||b.consent!==${JSON.stringify(inquiryConsentV1)})throw Error('Inquiry consent is unavailable. Contact the business before sending.');
   el('title').textContent=b.title;el('consent-text').textContent=b.consent;el('questions').replaceChildren();
   for(const f of b.fields){const label=document.createElement('label'),input=document.createElement('textarea');label.textContent=f.label+(f.required?' (required)':' (optional)');input.id=f.id;input.required=f.required;input.maxLength=2000;label.append(input);el('questions').append(label);}
   data=b;loadedAt=Date.now();el('consent').checked=false;el('form').hidden=false;status('');
  }catch(e){data=null;el('form').hidden=true;status(e.message||'Could not load this form.');}
  finally{busy=false;controls();}
 }
 async function send(recover){
  if(busy||done||!pending)return;busy=true;controls();status('Sending inquiry…');
  try{
   // Refresh the challenge for the exact same operation. Never replay against different questions.
   if(Date.now()-loadedAt>14*60000){const r=await req(),b=await r.json();if(!r.ok||b.version!==pending.version||b.consentVersion!==pending.consentVersion||b.consent!==data.consent)throw Error('This form changed or is unavailable. Contact the business before submitting again.');pending.challenge=b.challenge;loadedAt=Date.now();}
   const wait=2100-(Date.now()-loadedAt);if(wait>0)await new Promise(resolve=>setTimeout(resolve,wait));
   const r=await req({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(pending)}),b=await r.json();
   if(!r.ok){
    // A lost response can precede any later rejection; never replace an uncertain operation with a new one.
    if(!recover&&[400,413,415,422].includes(r.status))pending=null;
    if(!recover&&r.status===409){pending=null;data=null;el('form').hidden=true;}
    throw Error(b.error||'The inquiry could not be confirmed.');
   }
   if(b.received!==true)throw Error('Receipt unavailable. Retry this same inquiry.');
   pending=null;done=true;data=null;el('form').reset();el('form').hidden=true;status('Inquiry received. The business can review it in its inbox.');
  }catch(e){status((e.message||'Receipt unavailable.')+(pending?' Keep this page open to recover this inquiry.':''));}finally{busy=false;controls();}
 }
 el('form').addEventListener('submit',e=>{e.preventDefault();if(!data||busy||pending||done)return;
  const required=[el('name'),el('brief'),...data.fields.filter(f=>f.required).map(f=>el(f.id))],blank=required.find(node=>!node.value.trim());
  if(blank){status('Please complete every required field.');blank.focus();return;}
  if(!/^[^\\s@]+@[^\\s@]+[.][^\\s@]+$/.test(el('email').value.trim())){status('Enter a complete reply email address.');el('email').focus();return;}
  pending={operationId:crypto.randomUUID(),version:data.version,consentVersion:data.consentVersion,name:el('name').value.trim(),email:el('email').value.trim(),brief:el('brief').value.trim(),answers:Object.fromEntries(data.fields.map(f=>[f.id,el(f.id).value.trim()])),consented:el('consent').checked,challenge:data.challenge,website:el('website').value};void send(false);});
 el('retry').onclick=()=>void send(true);el('reload').onclick=()=>void load();void load();
})();</script></body></html>`;}
