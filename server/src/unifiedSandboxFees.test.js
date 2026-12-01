import assert from 'node:assert/strict'
import {makeSandboxFeeScope,evaluateSandboxFees} from './unifiedSandboxFees.js'
import {normalizeKhipuFee,normalizeMercadoPagoFees,assessMpQaUnifiedFees} from './unifiedSandboxFeeAdapters.js'
import {projectSandboxFees} from './sandboxContractFeeProjection.js'
export function unifiedFeesSelfTest(projection){
 const scope=makeSandboxFeeScope({contractId:'qa-mixed-contract',agreementVersion:2,contractRevision:3,digest:'b'.repeat(64),amountCLP:4990,owners:{client:'qa-client',provider:'qa-provider'}})
 const at='2026-12-01T12:00:00.000Z',k=normalizeKhipuFee(scope,{side:'client',ownerId:'qa-client',attemptId:'a1111111-1111-4111-8111-111111111111',checkoutId:'demotest1234',amount:4990,status:'verified_test',bound:true,notified:true,observedAt:at})
 const r={contract_id:scope.contractId,side:'provider',provider:'mercadopago',environment:'sandbox',currency:'CLP',real_payment:false,tax_document:false,order_id:'ORDTSTFIXTUREMIXED123456789',external_reference:'matchter-qa-mixed-provider',amount_clp:4990,receipt_reference:'demo-provider',first_verified_at:at}
 const e={contract_id:scope.contractId,side:'provider',event_id:'qa-contract-fee:'+r.order_id,receipt_reference:r.receipt_reference,amount_clp:4990,currency:'CLP',status:'verified_test',real_payment:false}
 const [m]=normalizeMercadoPagoFees(scope,{sandboxOnly:true,state:{contract_id:scope.contractId,stage_progress_changed:false},receipts:[r],events:[e]})
 const assess=(rows)=>evaluateSandboxFees(scope,rows,{mode:'isolated_test'})
 const mixed=assess([k,m])
 assert.equal(mixed.bothFeesVerified,true);assert.equal(mixed.client.provider,'khipu');assert.equal(mixed.provider.provider,'mercadopago')
 assert.equal(mixed.financialCustody,false);assert.equal(mixed.contractFormalizedByPayment,false);assert.equal(mixed.stageProgressChanged,false)
 assert.deepEqual(assess([k,k,m,m]),mixed)
 assert.equal(assess([k]).bothFeesVerified,false)
 assert.equal(assess([k,{...m,notified:false}]).bothFeesVerified,false)
 assert.equal(assess([k,{...m,amountCLP:2990}]).provider.status,'review')
 assert.equal(assess([k,{...m,status:'review'}]).provider.status,'review')
 assert.equal(assess([k,m,{...m,provider:'khipu',resourceId:'another12345',merchantId:'533557',reference:'different-attempt'}]).provider.status,'review')
 const sameResource={...m,side:'client',ownerId:scope.owners.client}
 assert.equal(assess([sameResource,m]).bothFeesVerified,false)
 assert.equal(assess([k,m,{...m,status:'declined'}]).provider.status,'review')
 for(const patch of [{environment:'production'},{realPayment:true},{contractRevision:4},{digest:'c'.repeat(64)},{contractId:'another'},{ownerId:'other'},{currency:'USD'}])assert.throws(()=>assess([k,{...m,...patch}]))
 assert.throws(()=>evaluateSandboxFees(scope,[k,m],{mode:'production'}))
 // Preserve the existing Khipu projection on a valid Khipu fixture; no old runtime changes.
 const old=projectSandboxFees({terms:{paymentMode:'direct',serviceFee:{version:2,amount:4990}}},[{side:'client',status:'verified_test',amount:4990,bound:true,notified:true,observedAt:at}])
 assert.equal(old.serviceFeePaidAt,assess([k]).client.paidAt.replace('.000Z','Z'));assert.equal(old.providerFeePaidAt,null)
 if(projection){
 const actual=assessMpQaUnifiedFees(projection)
 assert.equal(actual.bothFeesVerified,true);assert.equal(actual.client.provider,'mercadopago');assert.equal(actual.provider.provider,'mercadopago')
 }
 return {mixedProviders:true,duplicatesSafe:true,competingAttemptsBlocked:true,revisionBound:true,reviewBlocksFee:true,actualMercadoPagoBoth:!!projection,realPayment:false}
}
