import {dossierReservation} from './dossierReservationPolicy.js'
import {sandboxMerchants} from './sandboxProviderSelection.js'
import {buildCheckoutRequest,readCheckoutResponse,verifyProviderPayment} from './paymentProviderContracts.js'
import {assertPreferenceLink,nextSandboxStatus} from './sandboxPaymentReconciliation.js'
// Pure QA only. Future persistent worker must load reservation and checkout from locked server rows.
export function prepareDossierSandboxCheckout({project,actor,grants,selection,expectedPrice,reference,provider,merchants,origin}){
 if(typeof reference!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(reference))throw Error('Invalid reserved reference');
 const decision=dossierReservation({project,actor,grants,selection,expectedPrice});
 if(decision.alreadyIncluded)return {alreadyIncluded:true,realPayment:false};
 const configured=sandboxMerchants(merchants,[provider]);
 const order={...decision.order,reference,provider,merchantId:configured[provider],purpose:decision.order.kind};
 return {order,checkoutRequest:buildCheckoutRequest(order,origin),realPayment:false};
}
export function reconcileDossierSandbox({order,checkoutResponse,paymentResponse,paymentId,merchantOrder,previous}){
 if(!order||!['dossier','stage-dossier'].includes(order.kind)||order.kind!==order.purpose||order.environment!=='sandbox'||order.realPayment!==false||order.downloadGranted!==false)throw Error('Isolated dossier checkout required');
 const checkout=readCheckoutResponse(order,checkoutResponse);
 if(order.provider==='mercadopago')assertPreferenceLink(order,checkout.checkoutId,paymentId,paymentResponse,merchantOrder);
 const verified=verifyProviderPayment(order,checkout.checkoutId,paymentResponse,{paymentId});
 return {reference:order.reference,kind:order.kind,scopeId:order.scopeId,profileId:order.profileId,amountCLP:order.amountCLP,provider:order.provider,status:nextSandboxStatus(previous,verified.status),environment:'sandbox',realPayment:false,downloadGranted:false};
}
