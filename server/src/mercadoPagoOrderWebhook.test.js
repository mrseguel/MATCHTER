import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {receiveOrderNotice} from './mercadoPagoOrderWebhook.js'
const id='ORDTST01M8N6B2PAACBR1K5ST32V8M0Q', now=1796007600000
const secret='fixture-secret-not-real-123', requestId='fixture-request'
const env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feat/mercadopago-connectivity-qa',MERCADOPAGOTESTWEBHOOKSECRET:secret}
const sign=(ts,idValue=id)=>'ts='+ts+',v1='+createHmac('sha256',secret).update('id:'+idValue.toLowerCase()+';request-id:'+requestId+';ts:'+ts+';').digest('hex')
const confirmed={status:'test_payment_confirmed',sandboxOrderVerified:true,orderId:id,amountCLP:4990}
export async function webhookSelfTest(){
 let calls=0, writes=0
 const args={env,now,query:{'data.id':id,type:'order'},headers:{'x-signature':sign(String(now)),'x-request-id':requestId},body:{type:'order',live_mode:false,application_id:'7824558297497014',user_id:3886213261,action:'order.processed',data:{id,total_paid_amount:'1'}},lookup:async()=>{calls++;return confirmed},persist:async(result)=>{assert.deepEqual(result,confirmed);return {inserted:++writes===1}}}
 const run=(changes={})=>receiveOrderNotice({...args,...changes})
 assert.deepEqual(await run(),{http:200,status:'test_payment_recorded'})
 assert.deepEqual(await run(),{http:200,status:'test_payment_already_recorded'})
 assert.equal(calls,2)
 assert.equal((await run({headers:{...args.headers,'x-signature':sign(String(now/1000))}})).http,200)
 assert.equal(calls,3)
 assert.equal((await run({query:{'data.id':id.toLowerCase()}})).http,200)
 assert.equal(calls,4)
 assert.equal((await run({headers:{}})).reason,'signature_missing_or_invalid')
 assert.equal((await run({body:{...args.body,user_id:'1'}})).reason,'body_seller')
 const invalid=[{query:{...args.query,'data.id':'ORDTSTOTHER123'}},{query:{...args.query,'data.id':[id,id]}},{headers:{...args.headers,'x-signature':sign(String(now-600000))}},{headers:{...args.headers,'x-signature':args.headers['x-signature']+',ts='+now}},{headers:{...args.headers,'x-request-id':'changed'}},{headers:{}},{body:{...args.body,live_mode:true}},{body:{...args.body,application_id:'1'}},{body:{...args.body,user_id:'1'}},{body:{...args.body,data:{id:'other'}}},{body:{...args.body,type:'payment'}}]
 for(const item of invalid)assert.equal((await run(item)).http,401)
 assert.equal((await run({env:{...env,VERCEL_ENV:'production'}})).http,404)
 assert.equal((await run({env:{...env,MERCADOPAGOTESTWEBHOOKSECRET:''}})).http,503)
 assert.equal(calls,4)
 assert.equal(writes,4)
 assert.deepEqual(await run({lookup:async()=>({...confirmed,status:'test_order_ready'})}),{http:200,status:'test_order_not_confirmed'})
 assert.equal((await run({lookup:async()=>({...confirmed,amountCLP:1})})).http,503)
 assert.equal((await run({lookup:async()=>({status:'lookup_failed'})})).http,503)
 assert.equal((await run({lookup:async()=>{throw Error('fixture')}})).http,503)
 assert.equal(writes,4)
 assert.deepEqual(await run({persist:async()=>{throw Error('fixture')}}),{http:503,status:'qa_ledger_write_failed'})
 console.log('MP_ORDER_WEBHOOK_QA_SELF_TEST_OK')
}
