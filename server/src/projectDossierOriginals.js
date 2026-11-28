import {createHash} from 'node:crypto'
export function parseDossierFileId(value){
 if(typeof value!=='string')return null;
 const m=/^(claim|inspection)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(value);
 return m&&['claim','inspection'].includes(m[1])?{kind:m[1],id:m[2].toLowerCase()}:null;
}
// Only fixed SQL sources. Original files must already be shared within the case.
const sources={
 claim:{category:'evidencias',from:'matchter.claim_attachments f JOIN matchter.stage_claims c ON c.id=f.claim_id',extra:'',enabled:o=>o.claimsEnabled&&o.claimEvidenceEnabled},
 inspection:{category:'inspeccion',from:'matchter.inspection_attachments f JOIN matchter.inspection_orders o ON o.id=f.order_id JOIN matchter.stage_claims c ON c.id=o.claim_id JOIN matchter.inspection_awards a ON a.order_id=o.id AND a.claim_id=c.id AND a.cancelled_at IS NULL',extra:'',enabled:o=>o.claimsEnabled&&o.inspectionsEnabled&&o.inspectionFilesEnabled}
}
const cols='f.id,f.filename,f.media_type AS "mediaType",octet_length(f.bytes) AS size,f.sha256,f.created_at AS "createdAt",c.stage_no AS "stageNo",c.agreement_version AS "agreementVersion",c.contract_revision AS "contractRevision"'
export async function listDossierOriginals(q,projectId,options={}){
 const files=[]
 let truncated=false
 for(const [kind,source] of Object.entries(sources)){
  if(!source.enabled(options))continue
  const rows=(await q.query('SELECT '+cols+' FROM '+source.from+' WHERE c.request_id=$1 ORDER BY f.created_at,f.id LIMIT 3001',[projectId])).rows
  if(rows.length>3000)truncated=true
  for(const r of rows.slice(0,3000))files.push({...r,id:kind+'-'+r.id,projectId,visibility:'shared',category:source.category,createdAt:new Date(r.createdAt).toISOString()})
 }
 return {files,truncated,available:!!(sources.claim.enabled(options)||sources.inspection.enabled(options))}
}
// The caller MUST independently authorize project membership and dossier download
// on every invocation, within the same read-only transaction as this file lookup.
export async function readDossierOriginal(q,projectId,fileId,options={}){
 const parsed=parseDossierFileId(fileId)
 if(!parsed)return null
 const source=sources[parsed.kind]
 if(!source.enabled(options))return null
 const f=(await q.query('SELECT '+cols+',f.bytes FROM '+source.from+' WHERE c.request_id=$1 AND f.id=$2',[projectId,parsed.id])).rows[0]
 if(!f)return null
 if(!Buffer.isBuffer(f.bytes)||f.bytes.length!==f.size||f.size<1||f.size>512000||createHash('sha256').update(f.bytes).digest('hex')!==f.sha256)throw Error('El original no coincide con su registro de integridad')
 const {bytes,...metadata}=f
 return {...metadata,id:parsed.kind+'-'+f.id,base64:bytes.toString('base64')}
}
