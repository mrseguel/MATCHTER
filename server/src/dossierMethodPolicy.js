import {sameDossierReservation} from './dossierReservationPolicy.js'
const providers=new Set(['khipu','mercadopago']);
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export function validateDossierMethod(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['role','requestId','orderId','provider','selection','expectedPrice','agreementVersion','contractRevision'].includes(k))||!providers.has(body.provider)||typeof body.orderId!=='string'||!uuid.test(body.orderId)||!Number.isSafeInteger(body.expectedPrice)||body.expectedPrice<1||![body.agreementVersion,body.contractRevision].every(n=>Number.isSafeInteger(n)&&n>0)||body.selection!=='full'&&(!Number.isSafeInteger(body.selection)||body.selection<1||body.selection>50))throw Error('Medio de pago u orden no válidos');
 return body.provider;
}
export function matchDossierMethodOrder(existing,order,body){return !!existing&&existing.id===body.orderId&&existing.environment==='sandbox'&&existing.state==='reserved'&&sameDossierReservation(existing,order)&&existing.amountCLP===body.expectedPrice&&existing.agreementVersion===body.agreementVersion&&existing.contractRevision===body.contractRevision;}
