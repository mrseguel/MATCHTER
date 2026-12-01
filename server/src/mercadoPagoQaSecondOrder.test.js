import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {receiveOrderNotice} from './mercadoPagoOrderWebhook.js'
import {assess} from './mercadoPagoQaRedirect.js'
export async function secondOrderSelfTest(){
 const id='ORDTSTFIXTURESECOND1234567890',binding={orderId:id,externalReference:'matchter-qa-contract-4990-20261201-02',amountCLP:4990}
 const now=Date.now(),secret='test-fixture-not-real-secret',rid='qa-second-fixture'
 const env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feat/mercadopago-connectivity-qa',MERCADOPAGOTESTWEBHOOKSECRET:secret}
 const fixture={id,external_reference:binding.externalReference,currency:'CLP',country_code:'CHL',type:'online',processing_mode:'manual',total_amount:'4990',total_paid_amount:'4990',status:'processed',status_detail:'accredited',transactions:{payments:[{status:'processed',status_detail:'accredited',paid_amount:'4990'}]}}
 const sign='ts='+now+',v1='+createHmac('sha256',secret).update('id:'+id.toLowerCase()+';request-id:'+rid+';ts:'+now+';').digest('hex')
 let lookups=0,writes=0
 const args={env,now,query:{'data.id':id.toLowerCase(),type:'order'},headers:{'x-signature':sign,'x-request-id':rid},body:{type:'order',action:'order.processed',application_id:'7824558297497014',user_id:3886213261,live_mode:false,data:{id:id.toLowerCase(),total_paid_amount:100000}},resolveSecond:async()=>binding,lookupSecond:async(e,b)=>{assert.deepEqual(b,binding);lookups++;return assess(fixture,now,b)},persistSecond:async(r)=>{assert.equal(r.orderId,id);assert.equal(r.amountCLP,4990);return {inserted:++writes===1}},lookup:async()=>assert.fail('original lookup'),persist:async()=>assert.fail('original ledger')}
 assert.equal((await receiveOrderNotice(args)).status,'test_payment_recorded')
 assert.equal((await receiveOrderNotice(args)).status,'test_payment_already_recorded')
 assert.equal((await receiveOrderNotice({...args,resolveSecond:async()=>null})).reason,'unbound_order_id')
 assert.equal((await receiveOrderNotice({...args,headers:{}})).http,401)
 assert.equal((await receiveOrderNotice({...args,body:{...args.body,live_mode:true}})).http,401)
 assert.equal(lookups,2);assert.equal(writes,2)
 for(const patch of [{external_reference:'wrong'},{total_paid_amount:'1'},{live_mode:true},{id:'ORDTSTUNRELATED1234567890'}])assert.notEqual(assess({...fixture,...patch},now,binding).status,'test_payment_confirmed')
 console.log('MP_QA_SECOND_ORDER_SELF_TEST_OK')
}
