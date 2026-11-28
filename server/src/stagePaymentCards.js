import {directPaymentState} from './directStagePaymentEvidence.js'
// Pure projection. Only participant-scoped, persisted records may reach this function.
// One card per stage and contract revision. No payment operation is initiated here.
const methodNames={transfer:'Transferencia bancaria',cash:'Efectivo',other:'Otro medio de pago'}
const date=v=>v?new Date(v).toISOString():null
const key=(agreement,contract,n)=>'workflow:stage-payment:'+agreement.version+':'+contract.revision+':'+n
export function directPaymentCards({agreement,contract,events=[]}){
 if(contract?.terms?.paymentMode!=='direct'||contract.agreementVersion!==agreement?.version)return []
 return directPaymentState(agreement,events).filter(s=>s.report).map(s=>{
  const title={reported:'Pago registrado',confirmed:'Pago recibido · Confirmado por el prestador',observed:'Pago registrado · Con observación'}[s.status]
  return {id:key(agreement,contract,s.stageNo),kind:'workflow',createdAt:date(events.find(e=>e.stageNo===s.stageNo&&e.action==='report')?.at||s.report.at),body:title,event:{type:'stage-payment',target:'stages',title,detail:'Etapa '+s.stageNo+' · '+s.title+' · '+methodNames[s.report.method],stageNo:s.stageNo,amount:s.amount,currency:'CLP',status:s.status,source:'participant',financialCustody:false,bankVerified:false,updatedAt:date(s.response?.at||s.report.at),attachments:s.attachments.map(({attachmentId,filename,mediaType})=>({attachmentId,filename,mediaType}))}}
 })
}
// Future integration contract: the caller must authenticate and reconcile provider events,
// verify contract/stage/reference/amount/currency, and privately persist the receipt.
// Never pass an unverified webhook, a client acceptance, or a sandbox payment as a real release.
export function protectedReleaseCards({agreement,contract,reconciledReleases=[]}){
 if(contract?.terms?.paymentMode!=='protected'||contract.agreementVersion!==agreement?.version)return []
 const seen=new Set()
 return reconciledReleases.filter(r=>{
  if(!r||r.environment!=='live'||r.status!=='released'||r.reconciled!==true||!r.releasedAt||!r.reference||r.agreementVersion!==agreement.version||r.contractRevision!==contract.revision||r.digest!==contract.digest||r.currency!=='CLP'||!r.receipt?.attachmentId||!r.receipt?.filename||!Number.isSafeInteger(r.stageNo)||r.stageNo<1||seen.has(r.stageNo))return false
  const stage=agreement.data.stages[r.stageNo-1]
  if(!stage||Number(stage[2])!==r.amount||!r.acceptedAt||!Number.isFinite(Date.parse(r.acceptedAt))||!Number.isFinite(Date.parse(r.releasedAt))||Date.parse(r.releasedAt)<Date.parse(r.acceptedAt))return false
  seen.add(r.stageNo);return true
 }).map(r=>({id:key(agreement,contract,r.stageNo),kind:'workflow',createdAt:date(r.releasedAt),body:'Pago liberado al prestador de servicios',event:{type:'stage-payment',target:'stages',title:'Pago liberado al prestador de servicios',detail:'Etapa '+r.stageNo+' · '+agreement.data.stages[r.stageNo-1][0],stageNo:r.stageNo,amount:r.amount,currency:r.currency,status:'released',source:'financial-provider',financialCustody:true,bankVerified:true,updatedAt:date(r.releasedAt),attachments:[{attachmentId:r.receipt.attachmentId,filename:r.receipt.filename,mediaType:r.receipt.mediaType}]}}))
}
