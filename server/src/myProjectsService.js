import {AuthError} from './identityAccounts.js'
import {readWorkflow} from './projectWorkflow.js'
import {readStageDemo} from './projectStageDemo.js'
import {projectListSummary} from './myProjectsSummary.js'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export async function readMyProjects(db,actor,query={},options={}){
 const cursor=query.before||null
 if(cursor!==null&&(typeof cursor!=='string'||!uuid.test(cursor)))throw new AuthError(400,'Cursor no válido')
 const tx=await db.connect()
 try{
  await tx.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  const eligible="r.status='accepted' AND (r.sender_profile_id=$1 OR r.recipient_profile_id=$1) AND EXISTS (SELECT 1 FROM matchter.project_agreement_versions a WHERE a.request_id=r.id)"
  if(cursor&&!((await tx.query('SELECT r.id FROM matchter.swipe_requests r WHERE '+eligible+' AND r.id=$2',[actor.id,cursor])).rows[0]))throw new AuthError(404,'Proyecto no disponible')
  const rows=(await tx.query(`SELECT r.id,r.details->>'publicProjectId' AS "publicProjectId",r.details->>'projectTitle' AS title,r.created_at AS "createdAt",
   CASE WHEN r.sender_profile_id=$1 THEN COALESCE(c.display_name,'Prestador') ELSE 'Cliente' END AS "peerName",
   CASE WHEN r.sender_profile_id=$1 THEN p.role ELSE 'Cliente' END AS "peerRole",
   CASE WHEN r.sender_profile_id=$1 THEN r.recipient_profile_id ELSE NULL END AS "peerProfileId"
   FROM matchter.swipe_requests r JOIN matchter.account_profiles p ON p.id=r.recipient_profile_id
   LEFT JOIN matchter.swipe_cards c ON c.profile_id=r.recipient_profile_id
   WHERE ${eligible} AND ($2::uuid IS NULL OR (r.created_at,r.id)<(SELECT created_at,id FROM matchter.swipe_requests WHERE id=$2))
   ORDER BY r.created_at DESC,r.id DESC LIMIT 11`,[actor.id,cursor])).rows
  const page=rows.slice(0,10),ids=page.map(r=>r.id)
  let grants=[],grantsAvailable=false
  if(ids.length){
   // A missing optional migration must not abort the read-only transaction.
   await tx.query('SAVEPOINT project_grants')
   try{
    grants=(await tx.query(`SELECT DISTINCT ON (request_id,kind,scope_id,source_key) request_id::text AS "projectId",profile_id::text AS "profileId",kind,scope_id AS "scopeId",status
    FROM matchter.project_document_entitlements WHERE profile_id=$1 AND request_id=ANY($2::uuid[])
    ORDER BY request_id,kind,scope_id,source_key,entitlement_id DESC`,[actor.id,ids])).rows.map(g=>({...g,verified:true}))
    grantsAvailable=true
   }catch(e){await tx.query('ROLLBACK TO SAVEPOINT project_grants');if(!['42P01','42501'].includes(e.code))throw e}
   await tx.query('RELEASE SAVEPOINT project_grants')
  }
  const projects=[]
  for(const row of page){
   const workflow=await readWorkflow(tx,actor,row.id,{modalityV3Enabled:options.modalityV3Enabled===true})
   const tracking=workflow.stagesAvailable?await readStageDemo(tx,actor,row.id):null
   projects.push(projectListSummary({row:{...row,createdAt:new Date(row.createdAt).toISOString()},actor,workflow,tracking,grants,grantsAvailable,...options}))
  }
  await tx.query('COMMIT')
  return {projects,hasMore:rows.length>10,nextCursor:rows.length>10?page.at(-1).id:null}
 }catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}
 finally{tx.release()}
}
