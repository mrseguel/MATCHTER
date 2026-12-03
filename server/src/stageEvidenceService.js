import {guardT11Write} from './t11WriteGuards.js'
import {createHash} from 'node:crypto'
import {AuthError} from './identityAccounts.js'
import {contractContext} from './projectContractDemo.js'
import {stageReady} from './projectStageDemo.js'
import {stageMessageMatchesContract} from './stageMessageScope.js'
import {validateInspectionAttachment,MAX_INSPECTION_ATTACHMENT_BYTES} from './inspectionAttachment.js'
import {validateStageEvidenceCommand,sameStageEvidence,MAX_STAGE_EVIDENCE} from './stageEvidencePolicy.js'
const fail=(status,message)=>{throw new AuthError(status,message)}
const cols='f.id,f.stage_no AS "stageNo",f.agreement_version AS "agreementVersion",f.contract_revision AS "contractRevision",f.uploader_profile_id AS "uploaderId",f.filename,f.media_type AS "mediaType",f.description,octet_length(f.bytes) AS size,f.sha256,f.created_at AS "createdAt"'
const publicRow=(r,actor)=>{const {uploaderId,...file}=r;return {...file,me:uploaderId===actor.id,createdAt:new Date(r.createdAt).toISOString(),demo:true}}
async function transaction(db,write,fn){const tx=await db.connect();try{await tx.query(write?'BEGIN':'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');const result=await fn(tx);await tx.query('COMMIT');return result}catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}}
async function context(q,actor,id,lock=false){const c=await contractContext(q,actor,id,lock);if(!stageReady(c.current))fail(409,'Primero formaliza el contrato de prueba');return c}
const scope=(id,c)=>[id,c.agreement.version,c.current.revision]
export async function listStageEvidence(db,actor,id){
 return transaction(db,false,async q=>{const c=await context(q,actor,id);const rows=(await q.query('SELECT '+cols+' FROM matchter.project_stage_evidence f WHERE f.request_id=$1 AND f.agreement_version=$2 AND f.contract_revision=$3 ORDER BY f.created_at,f.id LIMIT 1001',scope(id,c))).rows;return {demo:true,digest:c.current.digest,agreementVersion:c.agreement.version,contractRevision:c.current.revision,files:rows.slice(0,1000).map(r=>publicRow(r,actor)),truncated:rows.length>1000,maxBytes:MAX_INSPECTION_ATTACHMENT_BYTES,maxPerStage:MAX_STAGE_EVIDENCE}})
}
export async function addStageEvidence(db,actor,id,b,{t11GuardsEnabled=false}={}){
 let command,file;try{command=validateStageEvidenceCommand(b);file=validateInspectionAttachment(command.attachment)}catch(e){if(e.status===400)fail(400,e.message);throw e}
 return transaction(db,true,async q=>{await guardT11Write(q,actor,id,t11GuardsEnabled,{tracking:true});const c=await context(q,actor,id,true);if(!stageMessageMatchesContract(command.stage,c.agreement,c.current))fail(409,'La etapa o el contrato cambiaron');
 const args=scope(id,c);
 const prior=(await q.query('SELECT '+cols+' FROM matchter.project_stage_evidence f WHERE f.request_id=$1 AND f.agreement_version=$2 AND f.contract_revision=$3 AND f.id=$4',[...args,command.evidenceId])).rows[0];
 if(prior){if(!sameStageEvidence(prior,command,file,actor.id))fail(409,'El identificador corresponde a otra evidencia');return {file:publicRow(prior,actor)}}
 const count=(await q.query('SELECT count(*)::int AS count FROM matchter.project_stage_evidence WHERE request_id=$1 AND agreement_version=$2 AND contract_revision=$3 AND stage_no=$4',[...args,command.stage.stageNo])).rows[0].count;
 if(count>=MAX_STAGE_EVIDENCE)fail(409,'Límite inicial de evidencias de esta etapa alcanzado');
 const saved=(await q.query('INSERT INTO matchter.project_stage_evidence AS f(id,request_id,agreement_version,contract_revision,stage_no,uploader_profile_id,filename,media_type,description,bytes,sha256) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING '+cols,[command.evidenceId,...args,command.stage.stageNo,actor.id,file.filename,file.mediaType,command.description,file.bytes,file.sha256])).rows[0];
 if(!saved)fail(409,'No se guardó la evidencia');return {file:publicRow(saved,actor)}
 })
}
export async function readStageEvidenceFile(db,actor,id,evidenceId){
 return transaction(db,false,async q=>{const c=await context(q,actor,id);const f=(await q.query('SELECT '+cols+',f.bytes FROM matchter.project_stage_evidence f WHERE f.request_id=$1 AND f.agreement_version=$2 AND f.contract_revision=$3 AND f.id=$4',[...scope(id,c),evidenceId])).rows[0];if(!f)fail(404,'Evidencia no disponible');if(!Buffer.isBuffer(f.bytes)||f.bytes.length!==f.size||f.size<1||f.size>MAX_INSPECTION_ATTACHMENT_BYTES||createHash('sha256').update(f.bytes).digest('hex')!==f.sha256)fail(409,'El original no coincide con su registro de integridad');const {bytes,...metadata}=f;return {...publicRow(metadata,actor),base64:bytes.toString('base64')}})
}
