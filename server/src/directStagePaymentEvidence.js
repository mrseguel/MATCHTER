// Direct-payment records are documentary only. Never initiate a transfer or infer custody.
const fail=(status,message)=>{throw Object.assign(new Error(message),{status})}
const validSides=new Set(['client','provider'])
const methods=new Set(['transfer','cash','other'])
const keyOk=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{8,100}$/.test(s)
const hashOk=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
export function directPaymentState(agreement,events=[]){
 return agreement.data.stages.map(([title,date,amount],i)=>{
  const stageNo=i+1,history=events.filter(e=>e.stageNo===stageNo)
  const report=history.filter(e=>e.action==='report').at(-1)||null
  const response=report?history.find(e=>['confirm','observe'].includes(e.action)&&e.reportId===report.id)||null:null
  const attachments=history.filter(e=>e.action==='attach').map(({id,attachmentId,filename,mediaType,bytes,sha256,side,at})=>({id,attachmentId,filename,mediaType,bytes,sha256,side,at}))
  return {stageNo,title,date,amount:Number(amount),status:!report?'pending':!response?'reported':response.action==='confirm'?'confirmed':'observed',report,response,attachments}
 })
}
// Caller must verify participant, exact signed contract revision/digest, direct mode,
// authorization of stored attachment, and hold the contract lock for persistence.
export function nextDirectPaymentEvent({agreement,events=[],side,action,stageNo,id,method,reportId,observation,attachment,now=new Date()}){
 if(!validSides.has(side))fail(403,'Solo los participantes pueden registrar información')
 if(!['report','confirm','observe','attach'].includes(action)||!Number.isSafeInteger(stageNo)||stageNo<1||!keyOk(id))fail(400,'Registro de pago no válido')
 const state=directPaymentState(agreement,events)[stageNo-1]
 if(!state)fail(400,'La etapa no existe en el contrato')
 if(action==='report'&&side!=='client'||['confirm','observe'].includes(action)&&side!=='provider')fail(403,'Acción reservada al perfil correspondiente')
 const base={id,stageNo,action,side,at:new Date(now).toISOString()}
 let event
 if(action==='report'){
  if(!methods.has(method)||!Number.isSafeInteger(state.amount)||state.amount<=0)fail(400,'Medio o monto no válido')
  event={...base,amount:state.amount,method}
 }else if(action==='attach'){
  if(!attachment||!keyOk(attachment.id)||!hashOk(attachment.sha256)||typeof attachment.filename!=='string'||!attachment.filename.trim()||attachment.filename.length>180||/[\\/\x00-\x1f\x7f]/.test(attachment.filename)||!['application/pdf','image/jpeg','image/png'].includes(attachment.mediaType)||!Number.isSafeInteger(attachment.bytes)||attachment.bytes<1||attachment.bytes>10*1024*1024)fail(400,'Comprobante no válido')
  event={...base,attachmentId:attachment.id,filename:attachment.filename,mediaType:attachment.mediaType,bytes:attachment.bytes,sha256:attachment.sha256}
 }else{
  if(!keyOk(reportId))fail(400,'Registro de pago de referencia no válido')
  if(action==='observe'&&(typeof observation!=='string'||!observation.trim()||observation.trim().length>1000))fail(400,'Indica una observación válida')
  event={...base,reportId,...(action==='observe'?{observation:observation.trim()}:{})}
 }
 const prior=events.find(e=>e.id===id)
 if(prior){
  const comparable=e=>JSON.stringify(Object.fromEntries(Object.entries(e).filter(([k])=>k!=='at').sort(([a],[b])=>a.localeCompare(b))))
  if(comparable(prior)===comparable(event))return null
  fail(409,'Identificador de registro ya utilizado')
 }
 if(action==='report'&&!['pending','observed'].includes(state.status))fail(409,'Ya existe un pago informado o confirmado')
 if(['confirm','observe'].includes(action)&&(state.status!=='reported'||state.report.id!==reportId))fail(409,'El pago informado cambió o ya fue respondido')
 if(action==='attach'&&state.attachments.some(a=>a.sha256===attachment.sha256))return null
 return event
}
