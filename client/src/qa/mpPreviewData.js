import data from './mpSnapshot.json'
import receiptReference from './mpReceiptReference.json'
export const requestId='b0200000-0000-4000-8000-000000000001'
export const movementId=requestId+':1:1:service_fee'
const title='Proyecto de prueba Mercado Pago',signedAt='2026-11-29T00:00:00.000Z'
if(data.sandboxOnly!==true||data.amountCLP!==4990||data.currency!=='CLP'||data.clientStatus!=='verified_test'||data.providerStatus!=='verified_test'||data.events!==2||!Number.isFinite(Date.parse(data.providerVerifiedAt))||!Number.isFinite(Date.parse(data.verifiedAt)))throw Error('Invalid QA snapshot')
const actorRole={client:'Cliente',provider:'Profesional'}
export function walletFor(side){
 if(!Object.hasOwn(actorRole,side))throw Error('Perfil ficticio no autorizado')
 const paid=true
 return {currency:'CLP',demo:true,realPaymentsEnabled:false,hasMore:false,movements:[{id:movementId,requestId,agreementVersion:1,contractRevision:1,projectTitle:title,kind:'service_fee',amountCLP:data.amountCLP,status:paid?'recorded_demo':'pending_demo',method:paid?'mercadopago_sandbox':null,provider:paid?'mercadopago':null,recordedAt:side==='client'?data.verifiedAt:data.providerVerifiedAt,contractDate:signedAt,demo:true,sandboxOnly:true}]}
}
export function receiptFor(side,id){
 if(!Object.hasOwn(actorRole,side)||id!==movementId)throw Error('Comprobante no disponible para este perfil ficticio')
 return {reference:receiptReference[side],role:actorRole[side],movement:walletFor(side).movements[0],currency:'CLP',demo:true,realPayment:false,taxDocument:false,notice:data.notice,provider:'mercadopago',sandboxOnly:true}
}
export function clientFor(side){
 const role=actorRole[side]
 if(!role)throw Error('Perfil ficticio no válido')
 return Object.freeze({qaReadOnly:true,qaRequest:async(path,requestedRole,query={})=>{
 if(requestedRole!==role)throw Error('Perfil no autorizado')
 if(path==='wallet')return walletFor(side)
 if(path==='wallet/receipt')return receiptFor(side,query.movementId)
 throw Error('Operación no disponible en esta vista de solo lectura')
 }})
}
export const workflowEvent={id:'workflow:c:1:1:service-fee',createdAt:data.verifiedAt,kind:'workflow',body:'Tarifa MATCHTER registrada',event:{title:'Tarifa MATCHTER registrada',detail:'$'+data.amountCLP.toLocaleString('es-CL')+' CLP · tarifa del cliente · Mercado Pago (prueba)',target:'contract',demo:true,sandboxOnly:true}}
export const workflowEvents=[workflowEvent,{...workflowEvent,id:'workflow:c:1:1:provider-fee',createdAt:data.providerVerifiedAt,event:{...workflowEvent.event,detail:'.toLocaleString('es-CL')+' CLP · tarifa del prestador · Mercado Pago (prueba)'}}]
export {data,actorRole}
+data.amountCLP.toLocaleString('es-CL')+' CLP · tarifa del prestador · Mercado Pago (prueba)'}}]
export {data,actorRole}
