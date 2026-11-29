import {validateStageMessageScope} from './stageMessageScope.js'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const fail=message=>{throw Object.assign(new Error(message),{status:400})}
export const MAX_STAGE_EVIDENCE=20
export function validateStageEvidenceCommand(b){
 if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!['role','requestId','stage','evidenceId','description','attachment'].includes(k))||typeof b.evidenceId!=='string'||!uuid.test(b.evidenceId)||typeof b.description!=='string'||b.description.length>500||!b.attachment||typeof b.attachment!=='object'||Array.isArray(b.attachment)||Object.keys(b.attachment).some(k=>!['filename','mediaType','base64'].includes(k)))fail('Evidencia no válida')
 const stage=validateStageMessageScope(b.stage);if(!stage)fail('Selecciona una etapa')
 return {stage,evidenceId:b.evidenceId.toLowerCase(),description:b.description.trim(),attachment:b.attachment}
}
export function sameStageEvidence(saved,command,file,actorId){
 return saved.stageNo===command.stage.stageNo&&saved.agreementVersion===command.stage.agreementVersion&&saved.contractRevision===command.stage.contractRevision&&saved.uploaderId===actorId&&saved.description===command.description&&saved.filename===file.filename&&saved.mediaType===file.mediaType&&saved.sha256===file.sha256
}
