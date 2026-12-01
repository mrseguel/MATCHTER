// Ephemeral CI only. Read the same locked payment ledger used by both providers.
import {evaluateSandboxFees,makeSandboxFeeScope} from '../server/src/unifiedSandboxFees.js'
export function createCommonJourneyFeeProjection({db,scope,merchantId}){
 if(process.env.CI!=='true'||process.env.MATCHTER_EPHEMERAL_QA!=='true'||merchantId!=='9876')throw Error('Ephemeral QA required')
 scope=makeSandboxFeeScope(scope)
 return async(actor,id,current,{query=db,lock=false}={})=>{
 if(!current)return current
 const env=(await query.query('SELECT current_database() AS db,current_user AS role')).rows[0]
 if(env.db!=='matchter_qa'||env.role!=='matchter_auth_app'||id!==scope.contractId||![scope.owners.client,scope.owners.provider].includes(actor.id)||current.agreementVersion!==scope.agreementVersion||current.revision!==scope.contractRevision||current.digest!==scope.digest||current.terms?.paymentMode!=='direct'||current.terms.serviceFee?.amount!==scope.amountCLP)throw Error('Unexpected QA scope')
 if(lock)for(const owner of Object.values(scope.owners).sort())await query.query("SELECT pg_advisory_xact_lock(hashtextextended('sandbox-fee:'||$1::text||':'||$2::text,0))",[id,owner])
 const rows=(await query.query(`SELECT a.owner_profile_id,a.provider,a.amount_clp,a.id,c.checkout_id,p.payment_id,c.merchant_id,o.status,o.observed_at,
 EXISTS(SELECT 1 FROM matchter.sandbox_notification_inbox i WHERE i.provider=c.provider AND i.merchant_id=c.merchant_id AND i.resource_id=c.checkout_id AND i.state='processed') AS notified
 FROM matchter.sandbox_payment_attempts a JOIN matchter.sandbox_payment_slots s ON s.attempt_id=a.id AND s.request_id=a.request_id AND s.owner_profile_id=a.owner_profile_id
 JOIN matchter.sandbox_checkout_bindings c ON c.attempt_id=a.id AND c.provider=a.provider AND c.merchant_id=$6
 JOIN matchter.sandbox_payment_bindings p ON p.attempt_id=a.id AND p.provider=c.provider AND p.merchant_id=c.merchant_id
 JOIN LATERAL (SELECT status,observed_at FROM matchter.sandbox_payment_observations WHERE attempt_id=a.id ORDER BY sequence DESC LIMIT 1)o ON true
 WHERE a.request_id=$1 AND a.owner_profile_id=ANY($2::uuid[]) AND a.agreement_version=$3 AND a.contract_revision=$4 AND a.contract_digest=$5 AND a.environment='sandbox' AND a.currency='CLP'`,[id,Object.values(scope.owners),scope.agreementVersion,scope.contractRevision,scope.digest,merchantId])).rows
 const observations=rows.map(r=>({contractId:id,agreementVersion:scope.agreementVersion,contractRevision:scope.contractRevision,digest:scope.digest,side:r.owner_profile_id===scope.owners.client?'client':'provider',ownerId:r.owner_profile_id,provider:r.provider,merchantId:r.merchant_id,resourceId:r.checkout_id,reference:r.id,amountCLP:r.amount_clp,currency:'CLP',environment:'sandbox',realPayment:false,status:r.status,bound:r.payment_id===r.checkout_id,notified:r.notified,observedAt:new Date(r.observed_at).toISOString()}))
 const v=evaluateSandboxFees(scope,observations,{mode:'isolated_test'})
 return {...current,serviceFeePaidAt:v.client.paidAt,providerFeePaidAt:v.provider.paidAt,providerFeeMode:v.provider.paidAt?'upfront':null,providerFeeStageNo:null,sandboxFeeVerification:{client:v.client.status,provider:v.provider.status,realPayment:false},sandboxFeeProviders:{client:v.client.provider,provider:v.provider.provider}}
 }
}
