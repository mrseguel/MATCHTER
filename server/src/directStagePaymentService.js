import {guardT11Write} from './t11WriteGuards.js'
import {createHash} from 'node:crypto'
import {AuthError} from './identityAccounts.js'
import {contractContext} from './projectContractDemo.js'
import {stageReady} from './projectStageDemo.js'
import {isDirectContract} from './directStageService.js'
import {directPaymentState,nextDirectPaymentEvent} from './directStagePaymentEvidence.js'
import {directPaymentCards} from './stagePaymentCards.js'
import {validateInspectionAttachment,MAX_INSPECTION_ATTACHMENT_BYTES} from './inspectionAttachment.js'
import {validPaymentCommand} from './directStagePaymentValidation.js'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const fail=(status,message)=>{throw new AuthError(status,message)}
const scope=(id,a,c)=>[id,a.version,c.revision]
async function context(q,actor,id,lock=false){
 const {side,agreement,current}=await contractContext(q,actor,id,lock)
 if(!stageReady(current)||!isDirectContract(current))fail(409,'Registro disponible solo para contratos directos formalizados de prueba')
 return {side,a:agreement,c:current}
}
async function eventsFor(q,id,a,c){
 const rows=(await q.query('SELECT payload,recorded_at AS "recordedAt" FROM matchter.project_direct_stage_payment_events WHERE request_id=$1 AND agreement_version=$2 AND contract_revision=$3 ORDER BY event_id',scope(id,a,c))).rows
 return rows.map(r=>({...r.payload,at:new Date(r.recordedAt).toISOString()}))
}
const view=(a,c,events)=>({demo:true,paymentMode:'direct',financialCustody:false,bankVerified:false,agreementVersion:a.version,contractRevision:c.revision,digest:c.digest,stages:directPaymentState(a,events),cards:directPaymentCards({agreement:a,contract:c,events}),maxAttachmentBytes:MAX_INSPECTION_ATTACHMENT_BYTES})
async function transaction(db,read,work){const tx=await db.connect();try{await tx.query(read?'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY':'BEGIN');const r=await work(tx);await tx.query('COMMIT');return r}catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}}
export async function readDirectStagePayments(db,actor,id){
 return transaction(db,true,async q=>{const {a,c}=await context(q,actor,id);return view(a,c,await eventsFor(q,id,a,c))})
}
export async function changeDirectStagePayment(db,actor,id,b,{t11GuardsEnabled=false}={}){
 if(!validPaymentCommand(b))fail(400,'Registro de pago no válido')
 return transaction(db,false,async q=>{
  await guardT11Write(q,actor,id,t11GuardsEnabled,{tracking:true})
  const {side,a,c}=await context(q,actor,id,true)
  if(b.agreementVersion!==a.version||b.contractRevision!==c.revision||b.digest!==c.digest)fail(409,'El contrato cambió; actualiza el proyecto')
  const events=await eventsFor(q,id,a,c)
  let original,attachment
  if(b.action==='attach'){
   try{
    if(!b.attachment||Object.keys(b.attachment).some(k=>!['filename','mediaType','base64'].includes(k)))fail(400,'Comprobante no válido')
    original=validateInspectionAttachment(b.attachment)
   }catch(e){if(e.status===400)fail(400,e.message);throw e}
   attachment={id:b.eventId.toLowerCase(),filename:original.filename,mediaType:original.mediaType,bytes:original.bytes.length,sha256:original.sha256}
  }
  let event
  try{event=nextDirectPaymentEvent({agreement:a,events,side,action:b.action,stageNo:b.stageNo,id:b.eventId.toLowerCase(),method:b.method,reportId:b.reportId,observation:b.observation,attachment})}
  catch(e){if([400,403,409].includes(e.status))fail(e.status,e.message);throw e}
  if(!event)return view(a,c,events)
  if(original){
   const count=events.filter(e=>e.stageNo===b.stageNo&&e.action==='attach').length
   if(count>=10)fail(409,'Máximo de diez comprobantes por etapa en esta prueba')
   await q.query('INSERT INTO matchter.project_direct_stage_receipts(id,request_id,agreement_version,contract_revision,stage_no,uploader_profile_id,filename,media_type,bytes,sha256) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',[attachment.id,...scope(id,a,c),b.stageNo,actor.id,original.filename,original.mediaType,original.bytes,original.sha256])
  }
  const saved=(await q.query('INSERT INTO matchter.project_direct_stage_payment_events(request_id,agreement_version,contract_revision,stage_no,actor_profile_id,event_key,action,payload) VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb) RETURNING recorded_at AS "recordedAt"',[...scope(id,a,c),b.stageNo,actor.id,event.id,event.action,JSON.stringify(event)])).rows[0]
  if(!saved)fail(409,'No se pudo guardar el registro')
  events.push({...event,at:new Date(saved.recordedAt).toISOString()})
  return view(a,c,events)
 })
}
export async function readDirectStageReceipt(db,actor,id,receiptId){
 if(typeof receiptId!=='string'||!uuid.test(receiptId))fail(400,'Comprobante no válido')
 return transaction(db,true,async q=>{
  const {a,c}=await context(q,actor,id)
  const f=(await q.query('SELECT f.id,f.stage_no AS "stageNo",f.filename,f.media_type AS "mediaType",f.bytes,f.sha256,f.created_at AS "createdAt" FROM matchter.project_direct_stage_receipts f WHERE f.request_id=$1 AND f.agreement_version=$2 AND f.contract_revision=$3 AND f.id=$4 AND EXISTS (SELECT 1 FROM matchter.project_direct_stage_payment_events e WHERE e.request_id=f.request_id AND e.agreement_version=f.agreement_version AND e.contract_revision=f.contract_revision AND e.stage_no=f.stage_no AND e.action=\'attach\' AND e.payload->>\'attachmentId\'=f.id::text)',[...scope(id,a,c),receiptId])).rows[0]
  if(!f)fail(404,'Comprobante no disponible')
  if(!Buffer.isBuffer(f.bytes)||!f.bytes.length||f.bytes.length>MAX_INSPECTION_ATTACHMENT_BYTES||createHash('sha256').update(f.bytes).digest('hex')!==f.sha256)fail(409,'El comprobante no coincide con su registro')
  const {bytes,...metadata}=f
  return {...metadata,size:bytes.length,base64:bytes.toString('base64')}
 })
}
