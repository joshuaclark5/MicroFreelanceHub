const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('assert/strict');
const {PGlite}=require('C:/Users/joshu/mfh-payment-sql-proof/node_modules/@electric-sql/pglite');
function load(file,imports={},env={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,{exports,Date,JSON,Number,Error,console,process:{env:{STRIPE_SECRET_KEY:'sk_test_fixture',...env}},require:n=>n==='server-only'?{}:imports[n]||require(n)});return exports;}
(async()=>{
 const db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create function auth.uid() returns uuid language sql as 'select null::uuid';create table auth.users(id uuid primary key);create table public.profiles(id uuid primary key references auth.users(id),stripe_account_id text);create table public.sow_documents(id uuid primary key,user_id uuid references auth.users(id),price numeric,status text,signed_by text,provider_sign text,last_payment_date timestamptz,deliverables jsonb,payment_type text,payment_schedule_structured jsonb,document_version bigint not null default 1);`);
 await db.exec(fs.readFileSync('supabase/migrations/20260929000000_agreement_payment_receipts.sql','utf8'));
 await db.exec(fs.readFileSync('supabase/migrations/20261130190000_direct_agreement_checkout_custody.sql','utf8'));
 const owner='11111111-1111-4111-8111-111111111111',id='22222222-2222-4222-8222-222222222222',account='acct_TestMerchant';
 await db.query('insert into auth.users values($1)',[owner]);await db.query('insert into profiles values($1,$2)',[owner,account]);
 await db.query(`insert into sow_documents(id,user_id,price,status,signed_by,provider_sign,payment_type,payment_schedule_structured) values($1,$2,200,'Signed','Synthetic client','Synthetic owner','one_time','{"type":"fixed","depositAmount":50}')`,[id,owner]);
 let doc=(await db.query('select * from sow_documents')).rows[0],failRecord=false;
 const adapter={rpc:async(name,args)=>{if(failRecord&&name==='mfh_agreement_checkout_record'){failRecord=false;return {error:{message:'Lost record write'}}}try{const keys=Object.keys(args);const r=await db.query(`select public.${name}(${keys.map((k,i)=>`${k} => $${i+1}`).join(',')}) result`,keys.map(k=>k==='p_request'?JSON.stringify(args[k]):args[k]));return {data:r.rows[0].result}}catch(error){return {error}}},from(table){const pairs=[];return {select(){return this},eq(k,v){pairs.push([k,v]);return this},async maybeSingle(){try{const r=await db.query(`select * from ${table} where ${pairs.map(([k],i)=>`${k}=$${i+1}`).join(' and ')}`,pairs.map(x=>x[1]));return {data:r.rows[0]||null}}catch(error){return {error}}}}}};
 const payment=load('app/lib/agreementPayment.ts'),api=load('app/lib/server/directAgreementPayments.ts',{'../agreementPayment':payment});
 assert.equal(api.directAgreementEnabled(),false);
 for(const env of [{MFH_DIRECT_AGREEMENT_PAYMENTS:'paused'},{MFH_DIRECT_AGREEMENT_PAYMENTS:'enabled'},{MFH_DIRECT_AGREEMENT_PAYMENTS:'unknown'}]){const gated=load('app/lib/server/directAgreementPayments.ts',{'../agreementPayment':payment},env);assert.throws(()=>gated.directAgreementEnabled(),/paused/)}
 assert.equal(load('app/lib/server/directAgreementPayments.ts',{'../agreementPayment':payment},{MFH_DIRECT_AGREEMENT_PAYMENTS:'enabled',STRIPE_CONNECT_WEBHOOK_SECRET:'whsec_fixture'}).directAgreementEnabled(),true);
 const sessions=new Map(),byId=new Map();let creates=0,failProvider=false,reads=0;
 const stripe={checkout:{sessions:{async create(p,o){assert.equal(o.stripeAccount,account);assert.equal(p.payment_intent_data.transfer_data,undefined);assert.equal(p.payment_intent_data.application_fee_amount,p.line_items[0].price_data.unit_amount*.01);let s=sessions.get(o.idempotencyKey);if(!s){s={id:'cs_test_'+(++creates),status:'open',url:'https://checkout.example.test/'+creates,livemode:false,currency:'usd',amount_total:p.line_items[0].price_data.unit_amount,client_reference_id:p.client_reference_id,metadata:p.metadata};sessions.set(o.idempotencyKey,s);byId.set(s.id,s)}if(failProvider){failProvider=false;throw Error('Lost provider response')}return s},async retrieve(sid,o){reads++;if(!o?.stripeAccount){if(sid==='cs_legacy')return {id:sid,metadata:{purpose:'agreement_payment'}};throw Object.assign(Error('Not in platform'),{code:'resource_missing'})}assert.equal(o.stripeAccount,account);return byId.get(sid)}}}};
 const merchant={id:account,type:'standard',controller:{fees:{payer:'account'}}};
 const config=(amount=5000)=>({mode:'payment',client_reference_id:id,metadata:{purpose:'agreement_payment',sow_id:id,owner_id:owner,document_version:'1',expected_amount_cents:String(amount)},payment_intent_data:{application_fee_amount:Math.round(amount*.01),transfer_data:{destination:account}},line_items:[{quantity:1,price_data:{currency:'usd',unit_amount:amount,product_data:{name:'Synthetic'}}}],success_url:'https://example.test/success',cancel_url:'https://example.test/cancel'});
 const call=(params=config())=>api.ownedDirectAgreementCheckout(stripe,adapter,doc,merchant,params);
 const result=await Promise.all([call(),call(),call(),call()]);assert.equal(new Set(result.map(x=>x.id)).size,1);assert.equal(creates,1);
 await assert.rejects(call({...config(),cancel_url:'https://example.test/changed'}),/different payment checkout/);assert.equal(creates,1);
 result[0].status='expired';const rotated=await Promise.all([call(),call(),call()]);assert.equal(new Set(rotated.map(x=>x.id)).size,1);assert.equal(creates,2);
 rotated[0].status='expired';failProvider=true;await assert.rejects(call(),/Lost provider/);assert.equal(creates,3);const recovered=await call();assert.equal(recovered.id,'cs_test_3');assert.equal(creates,3);
 recovered.status='expired';failRecord=true;await assert.rejects(call(),/custody unavailable/);const recorded=await call();assert.equal(recorded.id,'cs_test_4');assert.equal(creates,4);
 const retrieved=await api.retrieveAgreementSession(stripe,adapter,recorded.id,id);assert.equal(retrieved.account,account);
 assert.equal((await api.retrieveAgreementSession(stripe,adapter,'cs_legacy',id)).account,null);
 await assert.rejects(api.retrieveAgreementSession(stripe,adapter,recorded.id,owner),/unknown/);
 recorded.status='complete';recorded.payment_status='paid';await assert.rejects(call(),/reconciled/);
 await assert.rejects(api.recordDirectAgreementPayment(stripe,adapter,recorded,doc,'acct_Wrong'),/custody mismatch/);
 await assert.rejects(api.recordDirectAgreementPayment(stripe,adapter,recorded,doc,null),/scope required/);
 const originalMetadata={...recorded.metadata};recorded.metadata={...originalMetadata,owner_id:'wrong'};await assert.rejects(api.recordDirectAgreementPayment(stripe,adapter,recorded,doc,account),/scope mismatch/);recorded.metadata=originalMetadata;
 recorded.livemode=true;await assert.rejects(api.recordDirectAgreementPayment(stripe,adapter,recorded,doc,account),/scope mismatch/);recorded.livemode=false;
 await api.recordDirectAgreementPayment(stripe,adapter,recorded,doc,account);await api.recordDirectAgreementPayment(stripe,adapter,recorded,doc,account);
 doc=(await db.query('select * from sow_documents')).rows[0];assert.equal(doc.payment_received_cents,5000);assert.equal(doc.status,'Signed');
 // Exercise actual webhook and confirmation handlers against this SQL ledger.
 const StripeSDK=require('stripe'),sdk=new StripeSDK('sk_test_fixture');let signature='';
 stripe.webhooks=sdk.webhooks;
 class StripeMock{constructor(){return stripe}}
 class ResponseMock{constructor(body,options){this.body=body;this.status=options?.status||200}static json(body,options){return new ResponseMock(body,options)}}
 let authorized=true,visible=true,subscriptionDispatch=0;
 const routeDb={...adapter,from(table){if(table==='sow_documents')return {select(){return this},eq(){return this},single:async()=>({data:doc})};return adapter.from(table)}};
 const routeImports={'next/server':{NextResponse:ResponseMock},stripe:StripeMock,'@supabase/supabase-js':{createClient:()=>routeDb},'next/headers':{headers:()=>({get:()=>signature}),cookies:()=>({})},'@supabase/auth-helpers-nextjs':{createRouteHandlerClient:()=>({auth:{getUser:async()=>({data:{user:authorized?{id:owner}:null}})},from:()=>({select(){return this},eq(){return this},single:async()=>({data:visible?doc:null})})})},'../../lib/server/directAgreementPayments':api,'../../../lib/server/directAgreementPayments':api,'../../lib/recordAgreementPayment':{recordAgreementPayment:()=>{throw Error('Wrong receipt path')}},'../../../lib/recordAgreementPayment':{recordAgreementPayment:()=>{throw Error('Wrong receipt path')}},'../../lib/server/subscriptionLifecycle':{reconcileSubscriptionEvent:async()=>{subscriptionDispatch++}}};
 const webhook=load('app/api/webhooks/route.ts',routeImports,{STRIPE_WEBHOOK_SECRET:'whsec_platform_fixture',STRIPE_CONNECT_WEBHOOK_SECRET:'whsec_connect_fixture'});
 const confirm=load('app/api/sow/mark-paid/route.ts',routeImports);
 const send=async(event,secret='whsec_connect_fixture')=>{const payload=JSON.stringify(event);signature=sdk.webhooks.generateTestHeaderString({payload,secret});return webhook.POST({text:async()=>payload})};
 const event={type:'checkout.session.completed',livemode:false,account,data:{object:recorded}};
 assert.equal((await send(event)).status,200);
 assert.equal((await send(event,'whsec_wrong')).status,400);
 assert.equal((await send({...event,account:'acct_Wrong'})).status,500);
 assert.equal((await send({...event,account:undefined})).status,500);
 assert.equal((await send({...event,livemode:true})).status,400);
 const withoutScope={...recorded,metadata:{...recorded.metadata,payment_scope:undefined}};
 assert.equal((await send({...event,data:{object:withoutScope}})).status,200);
 assert.equal(subscriptionDispatch,0);
 const confirmRequest={json:async()=>({sowId:id,sessionId:recorded.id})};
 assert.equal((await confirm.POST(confirmRequest)).status,200);
 authorized=false;assert.equal((await confirm.POST(confirmRequest)).status,401);authorized=true;
 visible=false;assert.equal((await confirm.POST(confirmRequest)).status,404);visible=true;
 assert.equal((await db.query('select payment_received_cents from sow_documents')).rows[0].payment_received_cents,5000);
 const balance=await call(config(15000));balance.status='complete';balance.payment_status='paid';await api.recordDirectAgreementPayment(stripe,adapter,balance,doc,account);
 doc=(await db.query('select * from sow_documents')).rows[0];assert.equal(doc.payment_received_cents,20000);assert.equal(doc.status,'Paid');assert.equal((await db.query('select count(*)::int n from agreement_payment_receipts')).rows[0].n,2);
 const attempt=(await db.query('select * from agreement_checkout_attempts where session_id=$1',[balance.id])).rows[0];
 await assert.rejects(db.query('select mfh_agreement_checkout_record($1,$2,$3)',[attempt.operation_id,'cs_other',account]),/conflict/);
 await assert.rejects(db.query('select record_direct_agreement_payment($1,$2,$3,$4,$5,$6)',[attempt.operation_id,balance.id,account,1,'usd',false]),/conflict/);
 await db.exec('set role authenticated');await assert.rejects(db.query('select * from agreement_checkout_attempts'),/permission denied/);await assert.rejects(db.query('select mfh_agreement_checkout_record($1,$2,$3)',[attempt.operation_id,balance.id,account]),/permission denied/);await db.exec('reset role');
 // A stale uncertain creation must not be retried after provider idempotency retention.
 await db.query(`update sow_documents set status='Signed',payment_received_cents=0 where id=$1`,[id]);doc=(await db.query('select * from sow_documents')).rows[0];
 const old=await call();await db.query(`update agreement_checkout_attempts set session_id=null,created_at=now()-interval '24 hours' where session_id=$1`,[old.id]);const before=creates;await assert.rejects(call(),/reconciliation/);assert.equal(creates,before);
 await assert.rejects(api.ownedDirectAgreementCheckout(stripe,adapter,doc,{...merchant,controller:{fees:{payer:'application'}}},config()),/responsibility/);
 await db.close();console.log('PASS actual SQL + direct helper: concurrent creation/expiry, response/save loss recovery, immutable merchant/session/version/environment, deposit/balance/replay, legacy lookup, no over-retention retry, browser privileges. Mocked Stripe; not hosted/provider proof.');
})().catch(e=>{console.error(e);process.exitCode=1});

