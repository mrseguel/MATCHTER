import {directPaymentState} from './directStagePaymentEvidence.js'
import {matchesDossierStage} from './dossierStageScope.js'
const paymentMethodLabels={transfer:'Transferencia',cash:'Efectivo',other:'Otro'}
const paymentEventTitles={report:'Pago externo informado por cliente',confirm:'Pago confirmado por contraparte',observe:'Observación al pago informado',attach:'Comprobante de pago adjuntado'}
// All rows must be selected by the authorized project query.
export function dossierPaymentHistory({agreement,revision,rows,scope=null,asOf}){
 const records=rows.filter(r=>Number.isInteger(r.stageNo)&&r.stageNo>=1&&r.stageNo<=50&&Number.isInteger(r.agreementVersion)&&Number.isInteger(r.contractRevision)&&(!scope||matchesDossierStage(r,scope))&&r.payload?.stageNo===r.stageNo&&r.payload.action===r.action&&r.payload.id===r.eventKey&&Object.hasOwn(paymentEventTitles,r.action)&&Number.isFinite(Date.parse(r.at))&&Date.parse(r.at)<=Date.parse(asOf));
 const events=records.map(r=>{const e=r.payload;return {kind:'payment',stageNo:r.stageNo,agreementVersion:r.agreementVersion,contractRevision:r.contractRevision,at:new Date(r.at).toISOString(),title:paymentEventTitles[r.action],detail:r.action==='report'?((paymentMethodLabels[e.method]||'Medio no indicado')+' · '+(Number.isSafeInteger(e.amount)?'$'+e.amount.toLocaleString('es-CL'):'Monto no registrado')):r.action==='observe'?(typeof e.observation==='string'?e.observation:''):r.action==='attach'?(typeof e.filename==='string'?e.filename:''):'Confirmación documental, no bancaria.',demo:true}});
 const current=records.filter(r=>r.agreementVersion===agreement.version&&r.contractRevision===revision).map(r=>({...r.payload,at:new Date(r.at).toISOString()}));
 const payments=Object.fromEntries(directPaymentState(agreement,current).filter(t=>t.report&&Number.isSafeInteger(t.report.amount)&&t.report.amount===t.amount&&Object.hasOwn(paymentMethodLabels,t.report.method)).map(t=>[t.stageNo,{source:'participant',status:t.status,amountCLP:t.report.amount,at:t.report.at,method:t.report.method,demo:true}]));
 return {events,payments,complete:records.length===rows.length}
}
