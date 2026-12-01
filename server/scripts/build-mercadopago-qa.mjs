import {ordersInboxSelfTest} from '../src/sandboxOrdersInbox.test.js'
import {ordersTransportSelfTest} from '../src/sandboxMpOrders.test.js'
import {unifiedFeesSelfTest} from '../src/unifiedSandboxFees.test.js'
import {secondCreationSelfTest} from './create-second-mp-qa-order.mjs'
import {secondOrderSelfTest} from '../src/mercadoPagoQaSecondOrder.test.js'
import {readSecondBinding} from '../src/mercadoPagoQaSecondOrder.js'
import {verifyMpQaAuthenticatedReads} from '../src/mercadoPagoQaAuthenticatedRead.test.js'
import {verifyMpQaPresentation} from '../src/mercadoPagoQaPresentation.test.js'
import {readQaContractFeeProjection} from '../src/mercadoPagoQaContractProjection.js'
import {ledgerSelfTest} from '../src/mercadoPagoQaLedger.test.js'
import {ledgerReadiness} from '../src/mercadoPagoQaLedger.js'
import {webhookSelfTest} from '../src/mercadoPagoOrderWebhook.test.js'
import {selfTest as probeTest} from './mercadopago-sandbox-probe.mjs'
import {selfTest as ordersTest} from './mercadopago-orders-qa.mjs'
import {assess,lookupExisting,publicStatus,qaEnabled} from '../src/mercadoPagoQaRedirect.js'
import assert from 'node:assert/strict'
const id='ORDTST01M8N6B2PAACBR1K5ST32V8M0Q'
const url='https://www.mercadopago.cl/checkout/v1/redirect?order_id='+id+'&sandbox=true'
const o={id,external_reference:'matchter-qa-contract-4990-20261129-01',currency:'CLP',country_code:'CHL',type:'online',processing_mode:'manual',total_amount:'4990',status:'created',checkout_url:url,expiration_time:'P1D',created_date:'2026-11-30T02:00:00Z'}
const now=Date.parse('2026-11-30T02:10:00Z')
try{
 await probeTest();await ordersTest();await webhookSelfTest();await ledgerSelfTest();await secondOrderSelfTest();await secondCreationSelfTest();unifiedFeesSelfTest();console.log('MATCHTER_ORDERS_TRANSPORT_QA_OK '+JSON.stringify(await ordersTransportSelfTest()));console.log('MATCHTER_ORDERS_INBOX_QA_OK '+JSON.stringify(await ordersInboxSelfTest()))
 assert.equal(assess(o,now).checkoutUrl,url)
 assert.equal(publicStatus(assess(o,now)).checkoutUrl,undefined)
 for(const change of [{id:'ORD123'},{live_mode:true},{total_amount:'1'},{total_paid_amount:'4990'},{transactions:{payments:[{}]}},{status:'processed'},{status_detail:'accredited'},{checkout_url:'https://example.com/?order_id='+id},{checkout_url:url+'&order_id='+id},{checkout_url:url+'&access_token=fixture'},{created_date:'2026-11-28T00:00:00Z'}])assert.equal(assess({...o,...change},now).checkoutUrl,undefined)
 assert.equal(qaEnabled({VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'feat/mercadopago-connectivity-qa'}),false)
 console.log('MP_QA_ORIGINAL_REDIRECT_SELF_TEST_OK')
 if(qaEnabled()){
 await ledgerReadiness();console.log('MP_QA_LEDGER_DB_READINESS_OK')
 const binding=await readSecondBinding()
 console.log('MP_QA_SECOND_SLOT_READY '+JSON.stringify({bound:!!binding}))
 const projection=await readQaContractFeeProjection()
 console.log('MATCHTER_UNIFIED_FEE_QA_OK '+JSON.stringify(unifiedFeesSelfTest(projection)))
 assert.equal(projection.state.client_fee_status,'verified_test')
 const paid=projection.state.provider_fee_status==='verified_test'
 assert.equal(projection.state.provider_fee_status,paid?'verified_test':'pending')
 assert.equal(projection.state.both_fees_verified,paid)
 assert.equal(projection.receipts.length,paid?2:1)
 assert.equal(projection.events.length,paid?2:1)
 console.log('MP_QA_PRESENTATION_OK '+JSON.stringify(verifyMpQaPresentation(projection,process.env)))
 console.log('MP_QA_CONTRACT_PROJECTION_OK '+JSON.stringify({receipts:projection.receipts.length,events:projection.events.length,bothFeesVerified:projection.state.both_fees_verified,stageProgressChanged:projection.state.stage_progress_changed}))
 console.log('MP_QA_AUTH_BINDING_OK '+JSON.stringify(await verifyMpQaAuthenticatedReads(projection,process.env)))
 const outcome=await lookupExisting()
 console.log('MP_QA_LOOKUP '+JSON.stringify(publicStatus(outcome)))
 if(outcome.status!=='test_payment_confirmed')throw Error('baseline not verified')
 if(binding){
 const second=await lookupExisting(process.env,binding)
 console.log('MP_QA_SECOND_LOOKUP '+JSON.stringify(publicStatus(second)))
 if(paid)assert.equal(second.status,'test_payment_confirmed')
 }
 }
}catch{console.error('MP_QA_LOOKUP_FAILED');process.exitCode=1}
