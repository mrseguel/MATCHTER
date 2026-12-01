import assert from 'node:assert/strict'
import {createSandboxProviderTransport} from './sandboxProviderTransport.js'
import {createSandboxPaymentWorker} from './sandboxPaymentWorker.js'
import {nextSandboxStatus} from './sandboxPaymentReconciliation.js'
import {readMpOrderCheckout,verifyMpOrderPayment} from './sandboxMpOrders.js'
export async function ordersTransportSelfTest(){
 const reference='12345678-1234-4234-8234-123456789012',id='ORDTSTFIXTURETRANSPORT12345678',merchantId='3886213261',amountCLP=4990
 const order={provider:'mercadopago',environment:'sandbox',reference,merchantId,amountCLP}
 const pending={id,external_reference:reference,currency:'CLP',country_code:'CHL',type:'online',processing_mode:'manual',total_amount:'4990',total_paid_amount:'0',status:'created',status_detail:'created',created_date:new Date().toISOString(),expiration_time:'P1D',checkout_url:'https://www.mercadopago.cl/checkout/v1/redirect?order_id='+id}
 const paid={...pending,status:'processed',status_detail:'accredited',total_paid_amount:'4990',transactions:{payments:[{status:'processed',status_detail:'accredited',paid_amount:'4990'}]}}
 let active=pending,calls=[],events=[]
 const transport=createSandboxProviderTransport({mode:'isolated_test',mpProtocol:'orders_v1',providers:['mercadopago'],origin:'https://qa.invalid',credentials:{mercadopago:{environment:'sandbox',merchantId,secret:'fixture-mp-token'}},fetchImpl:async(url,opts)=>{
 assert.equal(opts.headers.Authorization,'Bearer fixture-mp-token');assert.equal(opts.redirect,'error');assert.equal(opts.cache,'no-store')
 calls.push([url,opts.method]);events.push(opts.method)
 if(opts.method==='POST'){assert.equal(opts.headers['X-Idempotency-Key'],reference);assert.equal(JSON.parse(opts.body).external_reference,reference);assert.equal(JSON.parse(opts.body).transactions,undefined)}
 return new Response(JSON.stringify(opts.method==='POST'?{id}:({...active,payer:{email:'fixture@example.invalid'}})),{status:opts.method==='POST'?201:200,headers:{'content-type':'application/json'}})
 }})
 const worker=createSandboxPaymentWorker({mode:'isolated_test',providers:['mercadopago'],merchants:{mercadopago:merchantId},db:{query:async()=>({rows:[{id:reference,provider:'mercadopago',amountCLP,checkoutId:id,merchantId}]})},attempts:{markDispatchUnknown:async()=>{events.push('reserved');return {id:reference,provider:'mercadopago',amountCLP}}},transport,reconciliation:{bindCheckout:async(ref,response)=>{assert.equal(ref,reference);assert.equal(readMpOrderCheckout(order,response).checkoutId,id);assert.equal('payer' in response,false);events.push('bound')},observe:async(ref,response)=>{assert.equal(ref,reference);events.push('observed');return verifyMpOrderPayment(order,id,response)}}})
 assert.equal((await worker.dispatch(reference,'fixture-owner')).checkoutUrl,pending.checkout_url)
 assert.deepEqual(events,['reserved','POST','GET','bound'])
 assert.equal((await worker.reconcile(reference,id)).status,'pending')
 active=paid;assert.equal((await worker.reconcile(reference,id)).status,'verified_test')
 active={...paid,status_detail:'partially_refunded'};assert.equal((await worker.reconcile(reference,id)).status,'review')
 assert.equal(nextSandboxStatus('verified_test','review'),'review')
 assert.equal(nextSandboxStatus('review','verified_test'),'review')
 for(const patch of [{live_mode:true},{external_reference:'wrong'},{total_amount:'1'},{country_code:'AR'},{collector_id:'123'}])assert.throws(()=>verifyMpOrderPayment(order,id,{...paid,...patch}))
 assert.equal(verifyMpOrderPayment(order,id,{...paid,status:'refunded',status_detail:'refunded'}).status,'review')
 assert.equal(verifyMpOrderPayment(order,id,{...paid,transactions:{payments:[...paid.transactions.payments,...paid.transactions.payments]}}).status,'review')
 const before=calls.length
 await assert.rejects(transport.readPayment(order,'123456789'))
 await assert.rejects(transport.locateMercadoPagoPayment('123456789'))
 assert.equal(calls.length,before)
 assert.equal(calls.filter(c=>c[1]==='POST').length,1)
 return {durableDispatchSequence:true,ordersNotPreferences:true,refundReview:true,legacyNotificationBlocked:true,providerCalls:'fixtures_only',realPayment:false}
}
