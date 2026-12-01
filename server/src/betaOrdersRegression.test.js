import test from 'node:test'
import assert from 'node:assert/strict'
import {ordersTransportSelfTest} from './sandboxMpOrders.test.js'
import {ordersInboxSelfTest} from './sandboxOrdersInbox.test.js'
import {mpOrderCreateSpec} from './sandboxMpOrders.js'
import {prepareDossierSandboxCheckout} from './dossierSandboxCheckout.js'
import {buildCheckoutRequest} from './paymentProviderContracts.js'
test('Orders v1: transport and worker isolated, retries and refunds',async()=>assert.equal((await ordersTransportSelfTest()).realPayment,false))
test('Orders signed inbox, saved binding and authenticated dispatch',async()=>assert.equal((await ordersInboxSelfTest()).repeatNoCharge,true))
test('retain prior dossier-specific legacy checkout, no Orders dossier dispatch yet',()=>{
 const base={provider:'mercadopago',environment:'sandbox',reference:'12345678-1234-4234-8234-123456789012',merchantId:'9876',amountCLP:12990}
 for(const purpose of ['dossier','stage-dossier']){
 const spec=buildCheckoutRequest({...base,purpose},'https://qa.invalid')
 assert.equal(spec.body.items[0].id,purpose==='dossier'?'matchter-dossier-test':'matchter-stage-dossier-test')
 assert.throws(()=>mpOrderCreateSpec({...base,purpose}))
 }
 assert.equal(typeof prepareDossierSandboxCheckout,'function')
 assert.equal(mpOrderCreateSpec({...base,purpose:'service-fee'}).body.total_amount,'12990')
})
