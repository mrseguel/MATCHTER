import {matchesDossierStage} from './dossierStageScope.js'
import {createHash} from 'node:crypto'
export function parseDossierFileId(value){
 if(typeof value!=='string')return null;
 const m=/^(claim|inspection|payment|stage)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(value);
 return m&&['claim','inspection','payment','stage'].includes(m[1])?{kind:m[1],id:m[2].toLowerCase()}:null;
}
// Only fixed SQL sources. Original files must already be shared within the case.
const sources={
 stage:{category:'evidencias',from:'matchter.project_stage_evidence f',scopeAlias:'f',extra:'',metadata:',f.description,f.uploader_profile_id AS "uploaderId"',enabled:o=>o.stageEvidenceEnabled===true},
 payment:{category:'pagos',from:'matchter.project_direct_stage_receipts f',scopeAlias:'f',extra:" AND EXISTS (SELECT 1 FROM matchter.project_direct_stage_payment_events e WHERE e.request_id=f.request_id AND e.agreement_version=f.agreement_version AND e.contract_revision=f.contract_revision AND e.stage_no=f.stage_no AND e.action='attach' AND e.payload->>'attachmentId'=f.id::text AND e.payload->>'sha256'=f.sha256)",enabled:o=>o.directStagePaymentsEnabled===true},
 claim:{category:'evidencias',from:'matchter.claim_attachments f JOIN matchter.stage_claims c ON c.id=f.claim_id',extra:'',enabled:o=>o.claimsEnabled&&o.claimEvidenceEnabled},
 inspection:{category:'inspeccion',from:'matchter.inspection_attachments f JOIN matchter.inspection_orders o ON o.id=f.order_id JOIN matchter.stage_claims c ON c.id=o.claim_id JOIN matchter.inspection_awards a ON a.order_id=o.id AND a.claim_id=c.id AND a.cancelled_at IS NULL',extra:'',enabled:o=>o.claimsEnabled&&o.inspectionsEnabled&&o.inspectionFilesEnabled}
}
const cols=a=>'f.id,f.filename,f.media_type AS "mediaType",octet_length(f.bytes) AS size,f.sha256,f.created_at AS "createdAt",'+a+'.stage_no AS "stageNo",'+a+'.agreement_version AS "agreementVersion",'+a+'.contract_revision AS "contractRevision"'
export async function listDossierOriginals(q,projectId,options={}){
 const files=[]
 const scope=options.stageScope,args=scope?[projectId,scope.agreementVersion,scope.contractRevision,scope.stageNo]:[projectId]
 let truncated=false
 for(const [kind,source] of Object.entries(sources)){
  if(!source.enabled(options))continue
  const a=source.scopeAlias||'c',where=scope?' AND '+a+'.agreement_version=$2 AND '+a+'.contract_revision=$3 AND '+a+'.stage_no=$4':'';
  const rows=(await q.query('SELECT '+cols(a)+(source.metadata||'')+' FROM '+source.from+' WHERE '+a+'.request_id=$1'+where+source.extra+' ORDER BY f.created_at,f.id LIMIT 3001',args)).rows
  if(rows.length>3000)truncated=true
  for(const r of rows.slice(0,3000))if(!scope||matchesDossierStage(r,scope))files.push({...r,id:kind+'-'+r.id,projectId,visibility:'shared',category:source.category,createdAt:new Date(r.createdAt).toISOString()})
 }
 return {files,truncated,available:Object.values(sources).some(source=>source.enabled(options))}
}
// The caller MUST independently authorize project membership and dossier download
// on every invocation, within the same read-only transaction as this file lookup.
export async function readDossierOriginal(q,projectId,fileId,options={}){
 const parsed=parseDossierFileId(fileId)
 if(!parsed)return null
 const source=sources[parsed.kind]
 if(!source.enabled(options))return null
 const a=source.scopeAlias||'c',scope=options.stageScope,where=scope?' AND '+a+'.agreement_version=$3 AND '+a+'.contract_revision=$4 AND '+a+'.stage_no=$5':'',args=scope?[projectId,parsed.id,scope.agreementVersion,scope.contractRevision,scope.stageNo]:[projectId,parsed.id]
 const f=(await q.query('SELECT '+cols(a)+(source.metadata||'')+',f.bytes FROM '+source.from+' WHERE '+a+'.request_id=$1 AND f.id=$2'+where+source.extra,args)).rows[0]
 if(!f||scope&&!matchesDossierStage(f,scope))return null
 if(!Buffer.isBuffer(f.bytes)||f.bytes.length!==f.size||f.size<1||f.size>512000||createHash('sha256').update(f.bytes).digest('hex')!==f.sha256)throw Error('El original no coincide con su registro de integridad')
 const {bytes,...metadata}=f
 return {...metadata,id:parsed.kind+'-'+f.id,base64:bytes.toString('base64')}
}
