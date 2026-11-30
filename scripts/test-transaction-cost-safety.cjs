const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, imports = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText, { exports, process: { env: { ...process.env, STRIPE_SECRET_KEY: 'sk_test_fixture', MFH_DIRECT_AGREEMENT_PAYMENTS: '' } }, console, require: key => imports[key] || require(key) });
  return exports;
}
const payment = load('app/lib/agreementPayment.ts');
const record = load('app/lib/recordAgreementPayment.ts', { './agreementPayment': payment });
const id = '00000000-0000-4000-8000-000000000001';
let doc = { id, user_id: 'owner', price: 1000, payment_type: 'one_time', status: 'Signed', signed_by: 'Client', provider_sign: 'Owner', payment_received_cents: 0, payment_schedule_structured: { type: '50', depositAmount: 500 } };
assert.equal(payment.agreementBalance(doc).due, 50000);
assert.equal(payment.agreementBalance({ ...doc, payment_received_cents: 50000 }).due, 50000);
assert.equal(payment.agreementBalance({ ...doc, status: 'Paid' }).due, 0);
assert.equal(payment.agreementBalance({ ...doc, payment_received_cents: 90000, payment_schedule_structured: { type: 'split', depositAmount: 250 } }).due, 10000);
assert.throws(() => payment.agreementBalance({ ...doc, price: -1 }));
let session = { id: 'cs_fixture', livemode:false, status: 'complete', payment_status: 'paid', currency: 'usd', amount_total: 50000, client_reference_id: id, metadata: { purpose: 'agreement_payment', sow_id: id, owner_id: 'owner', expected_amount_cents: '50000' } };
assert.equal(payment.validateAgreementReceipt(session, doc), 50000);
assert.throws(()=>payment.validateAgreementReceipt({...session,metadata:{...session.metadata,document_version:'2'}},doc));
assert.throws(()=>payment.validateAgreementReceipt(session,{...doc,document_version:2}));
assert.equal(payment.validateAgreementReceipt({...session,metadata:{...session.metadata,document_version:'2'}},{...doc,document_version:2}),50000);
for (const invalid of [ { payment_status: 'unpaid' }, { currency: 'eur' }, { amount_total: 1 }, { client_reference_id: 'other' }, { metadata: {} } ]) {
  assert.throws(() => payment.validateAgreementReceipt({ ...session, ...invalid }, doc));
}
const created = [], recorded = [], profileUpdates = [], subscriptionEvents = [];
let validSignature = true;
let signedInUser = null, signatureWrites = 0;
let documentVisible=true,merchantReady=true,providerLookups=0;
const database = {
  from(table) {
    let updating = false;
    const query = {
      select() { return updating ? Promise.resolve({ data: [{ id }], error: null }) : query; },
      eq() { return query; }, or() { return query; },
      update() { updating = true; signatureWrites++; return query; },
      upsert: async value => { profileUpdates.push(value); return { error: null }; },
      single: async () => ({ data: table === 'profiles' ? { stripe_account_id: 'acct_fixture' } : doc, error: null }),
    };
    return query;
  },
  rpc: async (name, args) => { recorded.push({ name, args }); return { error: null }; },
};
class Stripe {
  accounts = { retrieve: async () => { providerLookups++;return {charges_enabled:merchantReady,payouts_enabled:merchantReady,capabilities:{card_payments:'active',transfers:'active'}}; } };
  webhooks = { constructEvent: body => { if (!validSignature) throw Error('invalid signature'); return JSON.parse(body); } };
  checkout = { sessions: {
    create: async config => { created.push(config); return { url: 'https://checkout.stripe.com/fixture' }; },
    retrieve: async () => session,
  } };
}
class NextResponse {
  constructor(body, options) { this.body = body; this.status = options?.status || 200; }
  static json(body, options) { return new NextResponse(body, options); }
}
const imports = {
  'next/server': { NextResponse },
  'next/headers': { headers: () => ({ get: () => 'fixture-signature' }),cookies:()=>({}) },
  '@supabase/auth-helpers-nextjs': {createRouteHandlerClient:()=>({auth:{getUser:async()=>({data:{user:signedInUser}})},from:()=>({select(){return this},eq(){return this},single:async()=>({data:documentVisible?doc:null,error:documentVisible?null:{code:'PGRST116'}})})})},
  '@supabase/supabase-js': { createClient: () => database }, stripe: Stripe,
  '../../../lib/agreementPayment': payment,
  '../../../lib/server/directAgreementPayments': load('app/lib/server/directAgreementPayments.ts', {'server-only':{},'../agreementPayment':payment}),
  '../../../lib/transactionCosts': load('app/lib/transactionCosts.ts'),
  '../../../lib/recordAgreementPayment': record,
  '../../lib/recordAgreementPayment': record,
  '../../lib/server/subscriptionLifecycle': { reconcileSubscriptionEvent: async event => { subscriptionEvents.push(event); } },
};
const checkout = load('app/api/stripe/checkout/route.ts', imports);

const request=()=>({json:async()=>({sowId:id,amount:0.01})});
(async()=>{
 assert.equal((await checkout.POST(request())).status,401);
 signedInUser={id:'recipient'};documentVisible=false;
 assert.equal((await checkout.POST(request())).status,404);
 documentVisible=true;
 for(const item of [{id:'fee-auto',amount:39},{description:'Processing Fee (3.9%)',amount:39},{description:'Optional client surcharge (3.9%)',amount:39}]){
  doc.line_items=[item];const before=JSON.stringify(doc);
  assert.equal((await checkout.POST(request())).status,409);
  assert.equal(created.length,0);assert.equal(providerLookups,0);
  assert.equal(JSON.stringify(doc),before);
 }
 doc.line_items=[{description:'Website design including operating costs',amount:1000}];
 assert.equal((await checkout.POST(request())).status,200);
 assert.equal(created.length,1);assert.equal(created[0].line_items[0].price_data.unit_amount,50000);
 assert.equal(created[0].payment_intent_data.application_fee_amount,500);
 const policy=load('app/lib/transactionCosts.ts');assert.equal(policy.CARD_SURCHARGE_AVAILABLE,false);
 assert.equal(policy.hasUnverifiedCardSurcharge(null),false);
 assert.equal(policy.hasUnverifiedCardSurcharge([null,{}, {description:42}]),false);
 console.log('PASS: auth/isolation; 3 legacy surcharge forms blocked before provider; signed records unchanged; service-price recovery allowed; server amount and single 1% fee preserved.');
})().catch(e=>{console.error(e);process.exitCode=1});
