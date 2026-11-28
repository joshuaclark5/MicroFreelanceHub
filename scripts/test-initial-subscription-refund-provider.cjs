const fs=require('fs'),assert=require('node:assert/strict'),Stripe=require('stripe');
const root='C:/Users/joshu/mfh-private-backups/provider-integrations';
const marker='mfh-initial-refund-test-20261128-v1',path=root+'/'+marker+'.json';
const key=JSON.parse(fs.readFileSync(root+'/stripe-test-private.json')).secretKey;assert.match(key,/^sk_test_/);
const stripe=new Stripe(key,{apiVersion:'2023-10-16',maxNetworkRetries:2});
const f=fs.existsSync(path)?JSON.parse(fs.readFileSync(path)):{marker};assert.equal(f.marker,marker);assert(!f.finished,'Reuse completed evidence');
const save=()=>fs.writeFileSync(path,JSON.stringify(f,null,2));save();
const receipt={environment:'Stripe TEST only; no MFH profile mutation',checks:[],realMoney:false,status:'RUNNING'};
function owned(x){assert.equal(x.livemode,false);assert.equal(x.metadata.fixture,marker);return x;}
(async()=>{
 if(!f.customer){f.customer=owned(await stripe.customers.create({name:'MFH synthetic refund policy test',payment_method:'pm_card_visa',invoice_settings:{default_payment_method:'pm_card_visa'},metadata:{fixture:marker}},{idempotencyKey:marker+'-customer'})).id;save();}
 if(!f.product){f.product=owned(await stripe.products.create({name:'MFH TEST ONLY initial refund',metadata:{fixture:marker}},{idempotencyKey:marker+'-product'})).id;save();}
 if(!f.subscription){f.subscription=owned(await stripe.subscriptions.create({customer:f.customer,items:[{price_data:{currency:'usd',unit_amount:3100,recurring:{interval:'month'},product:f.product}}],metadata:{fixture:marker,plan:'starter'},payment_behavior:'error_if_incomplete'},{idempotencyKey:marker+'-subscription'})).id;save();}
 const sub=owned(await stripe.subscriptions.retrieve(f.subscription));const invoice=await stripe.invoices.retrieve(sub.latest_invoice);assert.equal(invoice.livemode,false);assert.equal(invoice.customer,f.customer);assert.equal(invoice.billing_reason,'subscription_create');assert.equal(invoice.status,'paid');assert.equal(invoice.amount_paid,3100);f.invoice=invoice.id;f.charge=typeof invoice.charge==='string'?invoice.charge:invoice.charge?.id;assert(f.charge);save();receipt.checks.push('Initial monthly subscription invoice paid USD31 in TEST');
 const params={charge:f.charge,amount:3100,metadata:{fixture:marker,reason:'initial_subscription_guarantee'}};
 const refund=await stripe.refunds.create(params,{idempotencyKey:marker+'-refund'});assert.equal(refund.status,'succeeded');assert.equal(refund.amount,3100);f.refund=refund.id;save();
 const replay=await stripe.refunds.create(params,{idempotencyKey:marker+'-refund'});assert.equal(replay.id,refund.id);const charge=await stripe.charges.retrieve(f.charge);assert.equal(charge.livemode,false);assert.equal(charge.amount_refunded,3100);assert.equal(charge.refunded,true);receipt.checks.push('Confirmed full refund; identical retry returns same refund and no duplicate amount');
 let end=owned(await stripe.subscriptions.retrieve(f.subscription));if(end.status!=='canceled')end=owned(await stripe.subscriptions.cancel(f.subscription,{invoice_now:false,prorate:false}));assert.equal(end.status,'canceled');receipt.checks.push('After successful refund, subscription canceled with no prorated invoice');
 await stripe.products.update(f.product,{active:false});f.finished=true;save();receipt.status='PASS';receipt.cleanup='TEST subscription canceled and product archived; customer/invoice/refund retained for traceability';
})().catch(e=>{receipt.status='FAIL';receipt.error={name:e.name,code:e.code||null,message:e.name==='AssertionError'?e.message:'Provider step failed; recover exact private fixture, do not create replacement'};process.exitCode=1;}).finally(()=>{fs.writeFileSync('artifacts/subscription-refund-test.json',JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));});
