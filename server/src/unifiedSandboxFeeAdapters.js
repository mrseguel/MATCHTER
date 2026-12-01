// Translate trusted server-side evidence into the common contract scope.
// Never expose these adapters as public APIs. Inputs must come from scoped database readers.
import {makeSandboxFeeScope,evaluateSandboxFees} from './unifiedSandboxFees.js'
const scopeFields=(scope,side)=>({contractId:scope.contractId,ownerId:scope.owners[side],agreementVersion:scope.agreementVersion,contractRevision:scope.contractRevision,digest:scope.digest,side,environment:'sandbox',currency:'CLP',realPayment:false})
export function normalizeKhipuFee(scope,row){
 scope=makeSandboxFeeScope(scope)
 if(!row||!['client','provider'].includes(row.side)||row.ownerId!==scope.owners[row.side]||typeof row.attemptId!=='string'||typeof row.checkoutId!=='string')throw Error('Khipu QA binding mismatch')
 return {...scopeFields(scope,row.side),provider:'khipu',merchantId:'533557',resourceId:row.checkoutId,reference:row.attemptId,amountCLP:row.amount,status:row.status,bound:row.bound===true,notified:row.notified===true,observedAt:row.observedAt?new Date(row.observedAt).toISOString():null}
}
export function normalizeMercadoPagoFees(scope,projection){
 scope=makeSandboxFeeScope(scope)
 if(projection?.sandboxOnly!==true||projection.state?.contract_id!==scope.contractId||projection.state.stage_progress_changed!==false||!Array.isArray(projection.receipts)||!Array.isArray(projection.events)||projection.receipts.length!==projection.events.length)throw Error('MP QA scope mismatch')
 return projection.receipts.map(r=>{
 if(!['client','provider'].includes(r.side)||r.contract_id!==scope.contractId||r.provider!=='mercadopago'||r.environment!=='sandbox'||r.currency!=='CLP'||r.real_payment!==false||r.tax_document!==false||!/^matchter-qa-[a-z0-9-]+$/.test(r.external_reference))throw Error('MP QA receipt mismatch')
 const events=projection.events.filter(e=>e.contract_id===scope.contractId&&e.side===r.side&&e.event_id==='qa-contract-fee:'+r.order_id&&e.receipt_reference===r.receipt_reference&&e.amount_clp===r.amount_clp&&e.currency==='CLP'&&e.status==='verified_test'&&e.real_payment===false)
 if(events.length!==1)throw Error('MP QA event mismatch')
 return {...scopeFields(scope,r.side),provider:'mercadopago',merchantId:'3886213261',resourceId:r.order_id,reference:r.external_reference,amountCLP:r.amount_clp,status:'verified_test',bound:true,notified:true,observedAt:new Date(r.first_verified_at).toISOString()}
 })
}
export function assessMpQaUnifiedFees(projection){
 // Exact synthetic contract only; identity and revision are fixed by the QA actor bindings.
 const scope=makeSandboxFeeScope({contractId:'qa-mp-contract-001',agreementVersion:1,contractRevision:1,digest:'a'.repeat(64),amountCLP:4990,owners:{client:'mp-qa-fixture-client',provider:'mp-qa-fixture-provider'}})
 return evaluateSandboxFees(scope,normalizeMercadoPagoFees(scope,projection),{mode:'isolated_test'})
}
