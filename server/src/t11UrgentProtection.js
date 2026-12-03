import {AuthError} from './identityAccounts.js'
import {lockT11Pair} from './t11WriteGuards.js'
import {readWorkflow} from './projectWorkflow.js'
// Internal functions; do not expose or enable until direct/urgent protection across scopes, grants, notice delivery and UI are validated.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function validateUrgentActivation(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['requestId','operationId'].includes(k))||typeof body.requestId!=='string'||typeof body.operationId!=='string'||!uuid.test(body.requestId)||!uuid.test(body.operationId))throw new AuthError(400,'Solicitud de protección no válida');
 return {requestId:body.requestId.toLowerCase(),operationId:body.operationId.toLowerCase()};
}
export function validateInitialStatement(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['requestId','caseId','reason','facts','desiredSolution','attested'].includes(k))||typeof body.requestId!=='string'||typeof body.caseId!=='string'||!uuid.test(body.requestId)||!uuid.test(body.caseId))throw new AuthError(400,'Declaración no válida');
 const reasons=['harassment','verbal_abuse','threats','discrimination','abandonment','contract_breach','quality','payment','deadlines','incomplete_work','other'];
 const facts=typeof body.facts==='string'?body.facts.trim():'',desiredSolution=typeof body.desiredSolution==='string'?body.desiredSolution.trim():'';
 if(!reasons.includes(body.reason)||!facts||[...facts].length>4000||!desiredSolution||[...desiredSolution].length>1000||body.attested!==true)throw new AuthError(400,'Completa y confirma tu versión de los hechos');
 return {requestId:body.requestId.toLowerCase(),caseId:body.caseId.toLowerCase(),reason:body.reason,facts,desiredSolution};
}
export async function activateUrgentWithDependencies({db,actor,body,readWorkflow,lockPair}){
 const {requestId,operationId}=validateUrgentActivation(body);
 if(!actor||typeof actor.id!=='string'||!uuid.test(actor.id)||!['Cliente','Maestro o contratista','Profesional','Empresa'].includes(actor.role))throw new AuthError(403,'Perfil no autorizado');
 const key='urgent:'+actor.id.toLowerCase()+':'+operationId;
 const tx=await db.connect();
 try{
  await tx.query('BEGIN');
  const {ownAccount,peerAccount,peerProfileId}=await lockPair(tx,actor,requestId);
  const {rows:[retry]}=await tx.query(`SELECT c.id,c.status FROM matchter.t11_claim_cases c JOIN matchter.t11_case_events e ON e.case_id=c.id WHERE c.request_id=$1 AND e.actor_profile_id=$2 AND e.event_key=$3`,[requestId,actor.id,key]);
  if(retry){await tx.query('COMMIT');return {caseId:retry.id,status:retry.status,replayed:true,refreshRequired:true};}
  let {rows:[c]}=await tx.query("SELECT id,status FROM matchter.t11_claim_cases WHERE request_id=$1 AND closed_at IS NULL",[requestId]);
  const {rows:[pause]}=await tx.query("SELECT case_id AS \"caseId\",disposition FROM matchter.t11_project_pauses WHERE request_id=$1 AND (ended_at IS NULL OR disposition='closed_by_controversy') ORDER BY started_at DESC LIMIT 1",[requestId]);
  const existing=!!c;
  if(!c){
   const workflow=await readWorkflow(tx,actor,requestId);
   if(!workflow?.stagesAvailable||workflow.complete!==false||pause)throw new AuthError(409,'No hay un proyecto activo para abrir este expediente; consulta la opción de protección sin proyecto activo');
   c=(await tx.query("INSERT INTO matchter.t11_claim_cases(request_id,opened_by_profile_id,client_operation_id,status) VALUES($1,$2,gen_random_uuid(),'responses') RETURNING id,status",[requestId,actor.id])).rows[0];
  }else if(pause&&pause.caseId!==c.id){
   throw new AuthError(409,'El expediente requiere revisión de su estado antes de continuar');
  }
  // No fabricated initial declaration. Keep existing statements and phase unchanged.
  await tx.query("INSERT INTO matchter.t11_project_pauses(case_id,request_id) VALUES($1,$2) ON CONFLICT(case_id) DO NOTHING",[c.id,requestId]);
  await tx.query("INSERT INTO matchter.t11_account_blocks(blocker_account_id,blocked_account_id,origin_request_id,case_id) VALUES($1,$2,$3,$4) ON CONFLICT(blocker_account_id,blocked_account_id) WHERE lifted_at IS NULL DO NOTHING",[ownAccount,peerAccount,requestId,c.id]);
  await tx.query("INSERT INTO matchter.t11_case_events(case_id,actor_profile_id,event_key,event_type) VALUES($1,$2,$3,'urgent_protection_activated')",[c.id,actor.id,key]);
  if(!existing)await tx.query("INSERT INTO matchter.t11_case_events(case_id,actor_profile_id,event_key,event_type) VALUES($1,$2,'opened','case_opened_urgent'),($1,$2,'paused','tracking_paused')",[c.id,actor.id]);
  // Durable notices are queued, not asserted delivered. No statements or personal details included.
  await tx.query("INSERT INTO matchter.t11_case_notices(case_id,recipient_profile_id,event_key) VALUES($1,$2,$3),($1,$4,$3) ON CONFLICT(case_id,recipient_profile_id,event_key) DO NOTHING",[c.id,actor.id,key,peerProfileId]);
  const {rows}=await tx.query("SELECT profile_id AS \"profileId\" FROM matchter.t11_claim_declarations WHERE case_id=$1 AND profile_id IN ($2,$3)",[c.id,actor.id,peerProfileId]);
  const submitted=new Set(rows.map(r=>r.profileId));
  await tx.query('COMMIT');
  return {caseId:c.id,status:c.status,existingCase:existing,communicationRestricted:true,trackingPaused:true,noticesQueued:true,initialStatements:{ownPending:!submitted.has(actor.id),peerPending:!submitted.has(peerProfileId)}};
 }catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}
}
export async function submitInitialWithDependencies({db,actor,body,lockPair}){
 const d=validateInitialStatement(body);
 if(!actor||typeof actor.id!=='string'||!uuid.test(actor.id)||!['Cliente','Maestro o contratista','Profesional','Empresa'].includes(actor.role))throw new AuthError(403,'Perfil no autorizado');
 const tx=await db.connect();
 try{
  await tx.query('BEGIN');
  const {peerProfileId}=await lockPair(tx,actor,d.requestId);
  const {rows:[c]}=await tx.query("SELECT id,status FROM matchter.t11_claim_cases WHERE id=$1 AND request_id=$2 FOR UPDATE",[d.caseId,d.requestId]);
  if(!c)throw new AuthError(404,'Expediente no disponible');
  const {rows:[prior]}=await tx.query('SELECT reason,facts,desired_solution AS "desiredSolution" FROM matchter.t11_claim_declarations WHERE case_id=$1 AND profile_id=$2',[c.id,actor.id]);
  if(prior){
   if(prior.reason!==d.reason||prior.facts!==d.facts||prior.desiredSolution!==d.desiredSolution)throw new AuthError(409,'La declaración original se conserva; utiliza el procedimiento de aclaración');
   await tx.query('COMMIT');return {caseId:c.id,status:c.status,replayed:true};
  }
  if(!['presentation','responses'].includes(c.status))throw new AuthError(409,'Solicita al equipo la incorporación de tus antecedentes en la fase vigente');
  await tx.query("INSERT INTO matchter.t11_claim_declarations(case_id,profile_id,reason,facts,desired_solution,attested) VALUES($1,$2,$3,$4,$5,true)",[c.id,actor.id,d.reason,d.facts,d.desiredSolution]);
  const key='initial-declaration:'+actor.id;
  await tx.query("INSERT INTO matchter.t11_case_events(case_id,actor_profile_id,event_key,event_type) VALUES($1,$2,$3,'initial_declaration_submitted')",[c.id,actor.id,key]);
  await tx.query("INSERT INTO matchter.t11_case_notices(case_id,recipient_profile_id,event_key) VALUES($1,$2,$3)",[c.id,peerProfileId,key]);
  const {rows:[state]}=await tx.query("SELECT count(*)::int AS submitted FROM matchter.t11_claim_declarations WHERE case_id=$1 AND profile_id IN ($2,$3)",[c.id,actor.id,peerProfileId]);
  if(!state||![1,2].includes(state.submitted))throw new AuthError(503,'No se pudo confirmar el estado de las declaraciones');
  // Advance only to gathering evidence, never to a finding or automatic economic settlement.
  const status=state.submitted===2?'evidence':'responses';
  if(c.status!==status)await tx.query("UPDATE matchter.t11_claim_cases SET status=$2 WHERE id=$1",[c.id,status]);
  await tx.query('COMMIT');return {caseId:c.id,status,submitted:true,bothSubmitted:state.submitted===2};
 }catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}
}
export const activateT11UrgentProtection=({db,actor,body})=>activateUrgentWithDependencies({db,actor,body,readWorkflow,lockPair:lockT11Pair});
export const submitT11InitialStatement=({db,actor,body})=>submitInitialWithDependencies({db,actor,body,lockPair:lockT11Pair});
