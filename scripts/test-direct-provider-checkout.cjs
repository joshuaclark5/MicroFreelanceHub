const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('assert/strict');
const {PGlite}=require('C:/Users/joshu/mfh-payment-sql-proof/node_modules/@electric-sql/pglite');
function load(file,imports={},env={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true}}).outputText,{exports,Date,JSON,Number,Error,console,process:{env:{STRIPE_SECRET_KEY:'sk_test_fixture',...env}},require:n=>n==='server-only'?{}:imports[n]||require(n)});return exports;}
(async()=>{
 const db=new PGlite();await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create function auth.uid() returns uuid language sql as 'select null::uuid';create table auth.users(id uuid primary key);create table public.profiles(id uuid primary key references auth.users(id),stripe_account_id text);create table public.sow_documents(id uuid primary key,user_id uuid references auth.users(id),price numeric,status text,signed_by text,provider_sign text,last_payment_date timestamptz,deliverables jsonb,payment_type text,payment_schedule_structured jsonb,document_version bigint not null default 1);`);
 await db.exec(fs.readFileSync('supabase/migrations/20260929000000_agreement_payment_receipts.sql','utf8'));
 await db.exec(fs.readFileSync('supabase/migrations/20261130190000_direct_agreement_checkout_custody.sql','utf8'));
 const owner='11111111-1111-4111-8111-111111111111',id='22222222-2222-4222-8222-222222222222',account=JSON.parse(fs.readFileSync('C:/Users/joshu/mfh-private-backups/provider-integrations/mfh-ad05-parent-test-20261130-v1.json')).account;
 await db.query('insert into auth.users values($1)',[owner]);await db.query('insert into profiles values($1,$2)',[owner,account]);
 await db.query(`insert into sow_documents(id,user_id,price,status,signed_by,provider_sign,payment_type,payment_schedule_structured) values($1,$2,200,'Signed','Synthetic client','Synthetic owner','one_time','{"type":"fixed","depositAmount":50}')`,[id,owner]);
 let doc=(await db.query('select * from sow_documents')).rows[0],failRecord=false;
 const adapter={rpc:async(name,args)=>{if(failRecord&&name==='mfh_agreement_checkout_record'){failRecord=false;return {error:{message:'Lost record write'}}}try{const keys=Object.keys(args);const r=await db.query(`select public.${name}(${keys.map((k,i)=>`${k} => $${i+1}`).join(',')}) result`,keys.map(k=>k==='p_request'?JSON.stringify(args[k]):args[k]));return {data:r.rows[0].result}}catch(error){return {error}}},from(table){const pairs=[];return {select(){return this},eq(k,v){pairs.push([k,v]);return this},async maybeSingle(){try{const r=await db.query(`select * from ${table} where ${pairs.map(([k],i)=>`${k}=$${i+1}`).join(' and ')}`,pairs.map(x=>x[1]));return {data:r.rows[0]||null}}catch(error){return {error}}}}}};
 const payment=load('app/lib/agreementPayment.ts'),api=load('app/lib/server/directAgreementPayments.ts',{'../agreementPayment':payment});
 assert.equal(api.directAgreementEnabled(),false);
 const {stripe}=require('./parent-stripe-test-client.cjs').client();
 assert.equal((await stripe.accounts.retrieve()).id,'acct_1SqiCB9Z2qUlYDfg');
 const merchant=await stripe.accounts.retrieve(account);assert.equal(merchant.metadata.fixture,'mfh-ad05-parent-test-20261130-v1');
 const config={mode:'payment',client_reference_id:id,metadata:{purpose:'agreement_payment',sow_id:id,owner_id:owner,document_version:'1',expected_amount_cents:'5000'},payment_method_types:['card'],payment_intent_data:{application_fee_amount:50,transfer_data:{destination:account}},line_items:[{quantity:1,price_data:{currency:'usd',unit_amount:5000,product_data:{name:'Synthetic checkout acceptance - no real payment'}}}],success_url:'https://www.microfreelancehub.com/',cancel_url:'https://www.microfreelancehub.com/'};
 const created=[];
 try{
 const one=await api.ownedDirectAgreementCheckout(stripe,adapter,doc,merchant,config);created.push(one.id);assert.equal(one.livemode,false);assert.equal(one.status,'open');
 const retry=await api.ownedDirectAgreementCheckout(stripe,adapter,doc,merchant,config);assert.equal(retry.id,one.id);
 const lookup=await api.retrieveAgreementSession(stripe,adapter,one.id,id);assert.equal(lookup.account,account);
 await stripe.checkout.sessions.expire(one.id,{stripeAccount:account});
 const two=await api.ownedDirectAgreementCheckout(stripe,adapter,doc,merchant,config);created.push(two.id);assert.notEqual(two.id,one.id);assert.equal(two.livemode,false);
 const result={at:new Date().toISOString(),testOnly:true,actualHelper:true,actualLocalSql:true,hostedDatabase:false,checkoutCreateRetryRetrieveRotate:true,paymentSubmitted:false,sessions:created};
 fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/direct-provider-checkout-20261130.json',JSON.stringify(result,null,2));
 }finally{
 for(const sid of created){const s=await stripe.checkout.sessions.retrieve(sid,{stripeAccount:account});if(s.status==='open')await stripe.checkout.sessions.expire(sid,{stripeAccount:account});assert.equal((await stripe.checkout.sessions.retrieve(sid,{stripeAccount:account})).status,'expired')}
 await db.close();
 }
 console.log('PASS actual Stripe TEST Checkout + local SQL/helper: create, same-session retry, account-scoped lookup, expired-session rotation; all sessions expired, no payments submitted. Not hosted-app acceptance.');
})().catch(e=>{console.error({type:e.type||e.name,code:e.code,message:String(e.message).replace(/(?:sk|pk|rk)_(?:test|live)_[A-Za-z0-9]+/g,'[REDACTED]')});process.exitCode=1});
