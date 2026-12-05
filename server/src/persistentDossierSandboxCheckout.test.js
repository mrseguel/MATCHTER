import test from 'node:test'
import assert from 'node:assert/strict'
import {createPersistentDossierSandboxCheckout} from './persistentDossierSandboxCheckout.js'
const id='ecfe3114-a430-4320-86ce-8b28e1906db2', actor={id:'qa-owner'},merchantId='9876'
function fixture({fail=false}={}){
 let entry=null,calls=0
 const row={id,kind:'dossier',amount_clp:7990,currency:'CLP',stage_count:3,state:'reserved',environment:'sandbox',selected_provider:'mercadopago'}
 const q={release(){},async query(sql,args){
  if(['BEGIN','COMMIT','ROLLBACK'].includes(sql))return {rows:[]}
  if(sql.startsWith('SELECT o.id'))return {rows:args[1]===actor.id?[row]:[]}
  if(sql.startsWith('SELECT *'))return {rows:entry?[entry]:[]}
  if(sql.startsWith('INSERT INTO')){entry={merchant_id:args[1],state:'creation_unknown'};return {rows:[]}}
  if(sql.includes("SET state='checkout_created'")){entry={...entry,state:'checkout_created',checkout_id:args[1],checkout_url:args[2]};return {rows:[entry]}}
  if(sql.includes('SET payment_id')){entry={...entry,payment_id:args[1],payment_status:args[2]};return {rows:[entry]}}
  throw Error(sql)
 }}
 const transport={async createCheckout(order){calls++;assert.equal(order.amountCLP,7990);assert.equal(order.reference,id);assert.equal(order.purpose,'dossier');if(fail)throw Error('network');return {checkout:{provider:'mercadopago',environment:'sandbox',checkoutId:'preference',checkoutUrl:'https://sandbox.mercadopago.cl/checkout/pay'}}},async readPayment(order,checkoutId,paymentId){return {response:{id:paymentId,live_mode:false,collector_id:9876,external_reference:order.reference,currency_id:'CLP',transaction_amount:7990,status:'approved',status_detail:'accredited',payment_type_id:'credit_card',transaction_amount_refunded:0,order:{id:'123',type:'mercadopago'}},options:{merchantOrder:{id:'123',preference_id:checkoutId,external_reference:order.reference,collector:{id:9876},payments:[{id:paymentId}]}}}}}
 const service=createPersistentDossierSandboxCheckout({mode:'isolated_test',db:{connect:async()=>q},transport,merchantId,allowedOrderId:id})
 return {service,calls:()=>calls}
}
test('reuses the same reservation and checkout, verifies provider payment without real grant',async()=>{const f=fixture();assert.equal((await f.service.start(actor,id)).status,'checkout_created');assert.equal((await f.service.start(actor,id)).checkoutUrl,'https://sandbox.mercadopago.cl/checkout/pay');assert.equal(f.calls(),1);const result=await f.service.verify(actor,id,'12345');assert.equal(result.status,'verified_test');assert.equal(result.downloadGranted,false);assert.equal(result.realPayment,false);assert.equal((await f.service.verify(actor,id,'54321')).status,'review')})
test('ambiguous network result blocks resending; another profile cannot initiate',async()=>{const f=fixture({fail:true});await assert.rejects(f.service.start({id:'other'},id));await assert.rejects(f.service.start(actor,id),/network/);assert.equal((await f.service.start(actor,id)).status,'creation_unknown');assert.equal(f.calls(),1)})
