import {readWorkflow} from './projectWorkflow.js'
import {AuthError} from './identityAccounts.js'
/** Explicit QA-only read model, never writes status or duplicates the event ledger. */
export async function listProjectOverviews(db,actor,{sandboxFeeProjection,mode}={}){
 if(mode!=='isolated_test'||typeof sandboxFeeProjection!=='function')throw new AuthError(404,'Mis proyectos aún no disponible')
 const tx=await db.connect()
 try{
 await tx.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
 const guard=(await tx.query('SELECT current_database() AS db,current_user AS role')).rows[0]
 if(guard.db!=='matchter_qa'||guard.role!=='matchter_auth_app')throw Error('Ephemeral QA required')
 const matches=(await tx.query(`SELECT r.id,r.details->>'projectTitle' AS title FROM matchter.swipe_requests r
 WHERE r.status='accepted' AND (($2='Cliente' AND r.sender_profile_id=$1) OR ($2<>'Cliente' AND r.recipient_profile_id=$1))
 ORDER BY r.responded_at DESC,r.id LIMIT 31`,[actor.id,actor.role])).rows
 const projects=[]
 for(const match of matches.slice(0,30)){
 const w=await readWorkflow(tx,actor,match.id,{sandboxFeeProjection,includePhysicalOverview:true})
 const x=w.physicalOverview
 // Only current agreements are projected; pending negotiations are not displayed as active works.
 if(!w.agreement||!w.agreement.confirmed?.client||!w.agreement.confirmed?.provider)continue
 const data=w.agreement.data
 const finance=x?.financial
 const status=x?.receivedConforme?'completed':w.stagesAvailable?'in_progress':'formalizing'
 projects.push({requestId:match.id,title:data.title||match.title,amountCLP:data.totalAmount,currency:'CLP',agreementVersion:w.agreement.version,contractRevision:w.contract?.revision??null,contractMode:w.contract?.mode??null,paymentMode:x?'direct':null,status,physicalProgress:x?.progressPercent??0,totalStages:data.stages.length,acceptedStages:x?.completedStages??0,financialReview:!!finance&&Object.values(finance).includes('review'),feesVerified:!!finance&&Object.values(finance).every(v=>v==='verified_test'),next:w.next,financialCustody:false,demo:true})
 }
 await tx.query('COMMIT')
 return {projects,hasMore:matches.length>30,demo:true,realPaymentsEnabled:false}
 }catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}
}
