import {assessMpQaUnifiedFees} from './unifiedSandboxFeeAdapters.js'
import pg from 'pg'
import {ledgerOptions} from './mercadoPagoQaLedger.js'
const {Client}=pg
const CONTRACT='qa-mp-contract-001'
export async function readQaContractFeeProjection(env=process.env,makeClient=opts=>new Client(opts)){
 const client=makeClient(ledgerOptions(env))
 try{
 await client.connect()
 await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
 const scope=(await client.query("SELECT current_database() AS db,current_user AS role,current_setting('neon.branch_id',true) AS branch,has_table_privilege(current_user,'mp_qa.contract_fee_slots','UPDATE') AS can_modify_slots")).rows[0]
 if(scope?.db!=='matchter_mp_qa'||scope.role!=='mp_qa_writer'||scope.branch!=='br-round-sea-b6mcx8ug'||scope.can_modify_slots!==false)throw Error('QA contract projection scope mismatch')
 const state=(await client.query('SELECT * FROM mp_qa.contract_fee_state WHERE contract_id=$1',[CONTRACT])).rows
 const receipts=(await client.query('SELECT * FROM mp_qa.contract_fee_receipts WHERE contract_id=$1 ORDER BY side',[CONTRACT])).rows
 const events=(await client.query('SELECT * FROM mp_qa.contract_fee_chat_events WHERE contract_id=$1 ORDER BY side',[CONTRACT])).rows
 if(state.length!==1||state[0].contract_formalized_by_payment!==false||state[0].stage_progress_changed!==false||receipts.length!==events.length)throw Error('QA projection inconsistent')
 for(const side of ['client','provider']){
 const matched=receipts.filter(r=>r.side===side), cards=events.filter(r=>r.side===side)
 if(matched.length>1||cards.length!==matched.length||state[0][side+'_fee_status']!==(matched.length?'verified_test':'pending'))throw Error('QA side projection inconsistent')
 if(matched.length){
 const r=matched[0],e=cards[0]
 if(r.real_payment!==false||r.tax_document!==false||r.amount_clp!==4990||r.currency!=='CLP'||r.environment!=='sandbox'||r.provider!=='mercadopago'||e.real_payment!==false||e.event_type!=='contract_service_fee'||e.status!=='verified_test'||e.amount_clp!==r.amount_clp||e.currency!==r.currency||e.receipt_reference!==r.receipt_reference||e.event_id!=='qa-contract-fee:'+r.order_id)throw Error('QA receipt mismatch')
 }
 }
 if(state[0].both_fees_verified!==(receipts.length===2))throw Error('QA bilateral fee gate mismatch')
 await client.query('COMMIT')
 const projection={state:state[0],receipts,events,sandboxOnly:true}
 const unifiedFeeVerification=assessMpQaUnifiedFees(projection)
 if(unifiedFeeVerification.bothFeesVerified!==state[0].both_fees_verified||unifiedFeeVerification.client.status!==state[0].client_fee_status||unifiedFeeVerification.provider.status!==state[0].provider_fee_status)throw Error('Unified fee gate mismatch')
 return {...projection,unifiedFeeVerification}
 }finally{await client.query('ROLLBACK').catch(()=>{});await client.end().catch(()=>{})}
}
