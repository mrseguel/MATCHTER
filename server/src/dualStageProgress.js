// Independent append-only declarations. Delivery/acceptance remain lifecycle events.
import {createHash} from 'node:crypto'
import {AuthError} from './identityAccounts.js'
import {validateInspectionAttachment,MAX_INSPECTION_ATTACHMENT_BYTES} from './inspectionAttachment.js'
import {MAX_STAGE_EVIDENCE} from './stageEvidencePolicy.js'
const fail=(status,message)=>{throw new AuthError(status,message)}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const validPercent=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100&&Math.abs(n*100-Math.round(n*100))<1e-7
const fields='id,stage_no AS "stageNo",side,progress_percent::float8 AS "progressPercent",previous_id AS "previousId",previous_percent::float8 AS "previousPercent",comment,reason,recorded_at AS "at",actor_profile_id AS "actorId",payload_hash AS "payloadHash"'
const scope=(id,a,c)=>[id,a.version,c.revision]
export function validateEstimate(b){
 if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!['role','requestId','action','agreementVersion','contractRevision','digest','stageNo','accepted','progressPercent','entryId','expectedPreviousId','comment','reason','attachments'].includes(k))||b.action!=='estimate'||b.accepted!==true||!Number.isSafeInteger(b.stageNo)||b.stageNo<1||b.stageNo>50||!Number.isSafeInteger(b.agreementVersion)||b.agreementVersion<1||!Number.isSafeInteger(b.contractRevision)||b.contractRevision<1||typeof b.digest!=='string'||!/^[a-f0-9]{64}$/.test(b.digest)||!validPercent(b.progressPercent)||typeof b.entryId!=='string'||!uuid.test(b.entryId)||!(b.expectedPreviousId===null||typeof b.expectedPreviousId==='string'&&uuid.test(b.expectedPreviousId))||typeof b.comment!=='string'||b.comment.length>1500||typeof b.reason!=='string'||b.reason.length>1500||!Array.isArray(b.attachments)||b.attachments.length>5)fail(400,'Registro de avance no válido')
 const attachments=b.attachments.map(f=>{if(!f||typeof f!=='object'||Object.keys(f).some(k=>!['id','filename','mediaType','base64'].includes(k))||typeof f.id!=='string'||!uuid.test(f.id))fail(400,'Archivo no válido');try{return {id:f.id.toLowerCase(),...validateInspectionAttachment(f)}}catch(e){fail(400,e.message)}})
 if(new Set(attachments.map(f=>f.id)).size!==attachments.length||attachments.reduce((n,f)=>n+f.bytes.length,0)>MAX_INSPECTION_ATTACHMENT_BYTES)fail(400,'Los archivos de un registro no pueden superar en conjunto 500 KB')
 const result={entryId:b.entryId.toLowerCase(),expectedPreviousId:b.expectedPreviousId?.toLowerCase()??null,stageNo:b.stageNo,progressPercent:b.progressPercent,comment:b.comment.trim(),reason:b.reason.trim(),attachments}
 result.payloadHash=createHash('sha256').update(JSON.stringify({...result,attachments:attachments.map(({bytes,...f})=>f)})).digest('hex')
 return result
}
export function estimateProjection(stages,entries){
 return stages.map(stage=>{const rows=entries.filter(e=>e.stageNo===stage.stageNo),client=rows.filter(e=>e.side==='client').at(-1)||null,provider=rows.filter(e=>e.side==='provider').at(-1)||null;return {...stage,progressPercent:client&&provider&&client.progressPercent===provider.progressPercent?client.progressPercent:null,estimates:{client,provider},estimateHistory:rows}})
}
export function progressTotals(stages){
 const weighted=stages.length>0&&stages.every(t=>Number.isFinite(t.physicalPercent)&&t.physicalPercent>0)&&Math.abs(stages.reduce((sum,t)=>sum+t.physicalPercent,0)-100)<.00001
 return Object.fromEntries(['client','provider'].map(side=>[side,weighted&&stages.every(t=>validPercent(t.estimates?.[side]?.progressPercent))?Math.round(stages.reduce((n,t)=>n+t.physicalPercent*t.estimates[side].progressPercent/100,0)*100)/100:null]))
}
export function validateEstimateTransition({state,entries,side,command}){
 if(!['client','provider'].includes(side))fail(403,'Perfil no autorizado')
 const stage=state.stages.find(t=>t.stageNo===command.stageNo)
 if(!stage)fail(400,'La etapa no existe en el contrato')
 if(stage.acceptedAt)fail(409,'La etapa ya fue recibida conforme')
 if(!stage.startedAt||state.currentStage!==stage.stageNo)fail(409,'Primero registra el inicio de esta etapa')
 const latest=entries.filter(x=>x.side===side&&x.stageNo===stage.stageNo).at(-1)||null
 if((latest?.id??null)!==command.expectedPreviousId)fail(409,'Tu porcentaje cambió. Consulta el último registro antes de modificarlo.')
 if(latest&&command.progressPercent<latest.progressPercent&&!command.reason)fail(400,'Indica el motivo de la disminución del avance')
 return latest
}
async function entriesFor(q,id,a,c){
 const args=scope(id,a,c),rows=(await q.query("SELECT "+fields.split(',').map(f=>'p.'+f).join(',')+", COALESCE((SELECT jsonb_agg(jsonb_build_object('id',f.id,'filename',f.filename,'mediaType',f.media_type,'size',octet_length(f.bytes),'sha256',f.sha256) ORDER BY f.created_at,f.id) FROM matchter.project_stage_evidence f WHERE f.progress_entry_id=p.id AND f.request_id=p.request_id AND f.agreement_version=p.agreement_version AND f.contract_revision=p.contract_revision),'[]'::jsonb) AS attachments FROM matchter.project_stage_progress_entries p WHERE p.request_id=$1 AND p.agreement_version=$2 AND p.contract_revision=$3 ORDER BY p.entry_no",args)).rows
 return rows

}
const publicEntry=({actorId,payloadHash,...e})=>e
export async function withDualProgress(q,id,a,c,state){
 const entries=(await entriesFor(q,id,a,c)).map(publicEntry),stages=estimateProjection(state.stages,entries)
 return {...state,dualProgress:true,stages,progressBySide:progressTotals(stages)}
}
export async function appendDualProgress(q,actor,id,a,c,side,b,state){
 if(b.agreementVersion!==a.version||b.contractRevision!==c.revision||b.digest!==c.digest)fail(409,'El contrato no coincide')
 const command=validateEstimate(b),entries=await entriesFor(q,id,a,c),existing=entries.find(x=>x.id===command.entryId)
 if(existing){if(existing.actorId!==actor.id||existing.side!==side||existing.payloadHash!==command.payloadHash)fail(409,'El identificador corresponde a otro registro');return withDualProgress(q,id,a,c,state)}
 const latest=validateEstimateTransition({state,entries,side,command}),args=scope(id,a,c)
 if(command.attachments.length){const count=(await q.query('SELECT count(*)::int AS count FROM matchter.project_stage_evidence WHERE request_id=$1 AND agreement_version=$2 AND contract_revision=$3 AND stage_no=$4',[...args,b.stageNo])).rows[0].count;if(count+command.attachments.length>MAX_STAGE_EVIDENCE)fail(409,'Límite de archivos de prueba de esta etapa alcanzado')}
 const saved=(await q.query('INSERT INTO matchter.project_stage_progress_entries(id,request_id,agreement_version,contract_revision,stage_no,actor_profile_id,side,progress_percent,previous_id,previous_percent,comment,reason,payload_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id',[command.entryId,...args,command.stageNo,actor.id,side,command.progressPercent,latest?.id??null,latest?.progressPercent??null,command.comment,command.reason,command.payloadHash])).rows[0]
 if(!saved)fail(409,'No se guardó el avance')
 for(const f of command.attachments)await q.query('INSERT INTO matchter.project_stage_evidence(id,request_id,agreement_version,contract_revision,stage_no,uploader_profile_id,filename,media_type,description,bytes,sha256,progress_entry_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',[f.id,...args,command.stageNo,actor.id,f.filename,f.mediaType,command.comment.slice(0,500),f.bytes,f.sha256,command.entryId])
 return withDualProgress(q,id,a,c,state)
}
