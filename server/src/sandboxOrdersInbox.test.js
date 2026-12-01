import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {verifyMercadoPagoOrderTestWebhook} from './sandboxWebhookVerification.js'
import {createSandboxNotificationInbox} from './sandboxNotificationInbox.js'
import {createSandboxCheckoutService} from './sandboxAuthenticatedCheckout.js'
export async function ordersInboxSelfTest(){
 const id='ORDTSTFIXTUREINBOX1234567890',merchantId='3886213261',applicationId='7824558297497014',secret='fixture-hook-secret',requestId='fixture-req',ts=String(Date.now())
 const rawBody=Buffer.from(JSON.stringify({type:'order',live_mode:false,application_id:applicationId,user_id:merchantId,action:'order.processed',data:{id:id.toLowerCase(),amount:'1'}}))
 const signature='ts='+ts+',v1='+createHmac('sha256',secret).update('id:'+id.toLowerCase()+';request-id:'+requestId+';ts:'+ts+';').digest('hex')
 const notice={rawBody,signature,requestId,resourceId:id.toLowerCase(),merchantId,applicationId,secret}
 const verified=verifyMercadoPagoOrderTestWebhook(notice)
 assert.equal(verified.resourceId,id)
 for(const patch of [{signature:'bad'},{applicationId:'123'},{resourceId:'123'},{merchantId:'123'},{requestId:'wrong'}])assert.throws(()=>verifyMercadoPagoOrderTestWebhook({...notice,...patch}))
 let saved=false,processed=false,calls=0
 const db={query:async(sql,args)=>{
  if(sql.startsWith('INSERT INTO matchter.sandbox_notification_inbox')){assert.equal(args[3],id);const rowCount=saved?0:1;saved=true;return {rowCount}}
  if(sql.startsWith('UPDATE')&&sql.includes("lease_until<=now()")){assert.equal(args[4],'^ORDTST[A-Z0-9]{10,50}$');return {rowCount:0}}
  if(sql.startsWith('WITH candidate')){assert.equal(args[4],'^ORDTST[A-Z0-9]{10,50}$');return {rows:processed?[]:[{event_key:verified.eventKey,provider:'mercadopago',merchant_id:merchantId,resource_id:id,tries:1,lease_id:'fixture'}]}}
  if(sql.startsWith('SELECT a.id')){assert.equal(args[2],id);assert.equal(args[4],'orders_v1');return {rows:[{id:'attempt-fixture'}]}}
  if(sql.startsWith('UPDATE')&&sql.includes('RETURNING event_key')){assert.equal(args[2],'processed');processed=true;return {rowCount:1}}
  throw Error('Unexpected query')
 }}
 const inbox=createSandboxNotificationInbox({mode:'isolated_test',db,providers:['mercadopago'],mpProtocol:'orders_v1',credentials:{mercadopago:{merchantId,applicationId,webhookSecret:secret}},worker:{reconcile:async(a,r)=>{assert.equal(a,'attempt-fixture');assert.equal(r,id);calls++;return {status:'verified_test'}}},transport:{locateMercadoPagoPayment:()=>assert.fail('Legacy lookup') }})
 assert.equal((await inbox.acceptMercadoPago(notice)).duplicate,false)
 assert.equal((await inbox.acceptMercadoPago(notice)).duplicate,true)
 assert.equal((await inbox.processOne()).state,'processed')
 assert.equal((await inbox.processOne()).processed,false);assert.equal(calls,1)
 let dispatches=0,state='reserved'
 const checkout=createSandboxCheckoutService({mode:'isolated_test',attempts:{reserve:async(h,b)=>{assert.equal(h,'signed');assert.equal(b.provider,'mercadopago');return {id:'attempt-fixture',provider:b.provider,state}},ownerForDispatch:async(h,q)=>{assert.equal(h,'signed');assert.equal(q.attemptId,'attempt-fixture');return 'server-owner'},read:async()=>({id:'attempt-fixture',state})},worker:{dispatch:async(a,o)=>{assert.equal(o,'server-owner');dispatches++;state='checkout_created';return {attemptId:a,provider:'mercadopago',checkoutUrl:'https://www.mercadopago.cl/checkout/v1/redirect?order_id='+id,environment:'sandbox',realPayment:false}}}})
 assert.ok((await checkout.start('signed',{role:'Cliente',provider:'mercadopago'})).checkoutUrl)
 assert.equal((await checkout.start('signed',{role:'Cliente',provider:'mercadopago'})).checkoutUrl,null);assert.equal(dispatches,1)
 return {orderSignature:true,duplicateInbox:true,directSavedOrderLookup:true,authenticatedDispatch:true,repeatNoCharge:true}
}
