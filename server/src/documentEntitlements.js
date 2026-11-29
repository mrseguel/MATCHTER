import {documentPermissions} from './documentPermissions.js'
// Read-only authorization adapter. The latest decision is per source, not per scope.
// Independent active sources survive reversal of any other purchase. Never use HTTP grant claims.
export async function readDocumentGrants(q,projectId,profileId){
 const {rows}=await q.query(`SELECT DISTINCT ON (kind,scope_id,source_key) request_id::text AS "projectId",
 profile_id::text AS "profileId",kind,scope_id AS "scopeId",status
 FROM matchter.project_document_entitlements
 WHERE request_id=$1 AND profile_id=$2
 ORDER BY kind,scope_id,source_key,entitlement_id DESC`,[projectId,profileId])
 return rows.map(r=>({...r,verified:true}))
}
export async function caseExportAccess(q,{actor,caseRecord}){
 // Mediator access must already have passed independent case authorization.
 if(actor.mediator===true)return {view:true,download:true,print:true}
 const project={id:caseRecord.requestId,clientProfileId:caseRecord.senderId,providerProfileId:caseRecord.recipientId}
 if(![project.clientProfileId,project.providerProfileId].includes(actor.profileId))return {view:false,download:false,print:false}
 let grants
 try{grants=await readDocumentGrants(q,project.id,actor.profileId)}
 catch(e){
  // An unapplied migration or missing read grant must not unlock exports or disable case participation.
  if(['42P01','42501'].includes(e.code))return {view:false,download:false,print:false}
  throw e
 }
 return documentPermissions({actor,project,document:{id:caseRecord.id,projectId:project.id,type:'case-dossier',visibility:'shared'},grants})
}
