// Isolated presentation adapter. Never accepts browser-supplied actor identity or a real contract.
// The caller must explicitly be a QA harness; no route is registered.
import {createHash} from 'node:crypto'
import {walletHistory} from './walletHistory.js'
import {workflowSnapshot} from './projectWorkflow.js'
import {qaEnabled} from './mercadoPagoQaRedirect.js'
const ID='qa-mp-contract-001', REQUEST='b0200000-0000-4000-8000-000000000001'
const TITLE='Proyecto de prueba Mercado Pago'
const AMOUNT=4990
const roles={client:'Cliente',provider:'Profesional'}
const ACTORS={client:'mp-qa-fixture-client',provider:'mp-qa-fixture-provider'}
const sideOf=actor=>Object.keys(ACTORS).find(s=>actor?.id===ACTORS[s]&&actor.role===roles[s])
const instant=v=>new Date(v).toISOString()
function validated(projection){
 if(projection?.sandboxOnly!==true||projection.state?.contract_id!==ID||projection.state.contract_formalized_by_payment!==false||projection.state.stage_progress_changed!==false||!Array.isArray(projection.receipts)||!Array.isArray(projection.events)||projection.receipts.length!==projection.events.length)throw Error('Invalid isolated projection')
 for(const side of ['client','provider']){
 const r=projection.receipts.filter(x=>x.side===side)
 if(r.length>1||projection.state[side+'_fee_status']!==(r.length?'verified_test':'pending'))throw Error('Invalid QA fee state')
 if(r.length){
 const x=r[0]
 if(x.contract_id!==ID||x.provider!=='mercadopago'||x.environment!=='sandbox'||x.amount_clp!==AMOUNT||x.currency!=='CLP'||x.real_payment!==false||x.tax_document!==false||!/^ORDTST[A-Z0-9]{10,50}$/.test(x.order_id)||!Number.isFinite(Date.parse(x.first_verified_at)))throw Error('Invalid QA receipt')
 const events=projection.events.filter(e=>e.side===side&&e.contract_id===ID)
 if(events.length!==1||events[0].receipt_reference!==x.receipt_reference||events[0].amount_clp!==AMOUNT||events[0].event_id!=='qa-contract-fee:'+x.order_id||events[0].real_payment!==false)throw Error('Invalid QA chat event')
 }
 }
 if(projection.state.both_fees_verified!==(projection.receipts.length===2))throw Error('Invalid QA bilateral gate')
 return projection
}
export function createMpQaPresentation({projection,env=process.env,mode}={}){
 if(!qaEnabled(env)||mode!=='isolated_readonly_fixture')throw Error('QA presentation disabled')
 const data=validated(projection)
 const getReceipt=side=>data.receipts.find(r=>r.side===side)
 // The signed agreement metadata is synthetic and intentionally labeled.
 // No user, request, signature or agreement records from the normal app are accessed.
 const signedAt='2026-11-29T00:00:00.000Z'
 const agreement={version:1,data:{title:TITLE,stages:[['Etapa ficticia','2026-12-30',100000,100]]},clientConfirmedAt:signedAt,providerConfirmedAt:signedAt}
 const c={agreementVersion:1,revision:1,mode:'simple',digest:'a'.repeat(64),terms:{paymentMode:'direct',serviceFee:{version:2,amount:AMOUNT}},clientSignedAt:signedAt,providerSignedAt:signedAt,serviceFeePaidAt:getReceipt('client')?.first_verified_at||null,providerFeePaidAt:getReceipt('provider')?.first_verified_at||null,providerFeeMode:getReceipt('provider')?'upfront':null}
 function actorSide(actor){const side=sideOf(actor);if(!side)throw Error('QA actor not authorized');return side}
 function wallet(actor){
 const side=actorSide(actor),r=getReceipt(side)
 const result=walletHistory([{requestId:REQUEST,agreementVersion:1,revision:1,createdAt:signedAt,projectTitle:TITLE,feeEligible:true,feeAmount:AMOUNT,feePaidAt:r?.first_verified_at||null,notaryEligible:false}])
 return {...result,movements:result.movements.map(m=>({...m,method:r?'mercadopago_sandbox':null,provider:r?'mercadopago':null,sandboxOnly:true}))}
 }
 function receipt(actor,movementId){
 const side=actorSide(actor),m=wallet(actor).movements.find(x=>x.id===movementId),r=getReceipt(side)
 if(!m||!r||m.status!=='recorded_demo')throw Error('QA receipt unavailable')
 const ref=createHash('sha256').update(JSON.stringify([actor.id,m.id,instant(m.recordedAt),m.amountCLP])).digest('hex').slice(0,24).toUpperCase()
 return {reference:'DEMO-'+ref,role:actor.role,movement:m,currency:'CLP',demo:true,realPayment:false,taxDocument:false,notice:r.notice,provider:'mercadopago',sandboxOnly:true}
 }
 function workflow(actor){
 const side=actorSide(actor)
 const result=workflowSnapshot({agreements:[agreement],contracts:[c],providerRole:roles.provider,side})
 // Use the existing workflow event IDs and presentation, not a second message.
 // No stage mutation or unlocking is available in this QA harness.
 return {...result,...(data.state.both_fees_verified?{next:{target:'contract',title:'Tarifas verificadas · revisión de prueba',waiting:true}}:{}),stagesAvailable:false,claimsAvailable:false,complete:false,sandboxOnly:true,events:result.events.map(e=>e.id==='workflow:c:1:1:service-fee'||e.id==='workflow:c:1:1:provider-fee'?{...e,event:{...e.event,detail:e.event.detail+' · Mercado Pago (prueba)',sandboxOnly:true}}:e)}
 }
 return {wallet,receipt,workflow}
}
export const mpQaFixtureActors=Object.freeze(Object.fromEntries(Object.entries(ACTORS).map(([side,id])=>[side,Object.freeze({id,role:roles[side]})])))
