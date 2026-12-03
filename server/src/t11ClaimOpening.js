// Internal T11 foundation. NOT exposed by any route until grants, every write guard, and end-to-end tests are complete.
import {AuthError} from './identityAccounts.js'
const reasons=Object.freeze(["harassment","verbal_abuse","threats","discrimination","abandonment","contract_breach","quality","payment","deadlines","incomplete_work","other"]);
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function validateT11Opening(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['requestId','operationId','reason','facts','desiredSolution','attested','block'].includes(k)))throw new AuthError(400,'Solicitud de reclamo no válida');
 if(!uuid.test(body.requestId||'')||!uuid.test(body.operationId||''))throw new AuthError(400,'Identificador no válido');
 const facts=typeof body.facts==='string'?body.facts.trim():'',desiredSolution=typeof body.desiredSolution==='string'?body.desiredSolution.trim():'';
 if(!reasons.includes(body.reason)||!facts||[...facts].length>4000||!desiredSolution||[...desiredSolution].length>1000||body.attested!==true||typeof body.block!=='boolean')throw new AuthError(400,'Completa los antecedentes y confirma tu declaración');
 return {requestId:body.requestId,operationId:body.operationId,reason:body.reason,facts,desiredSolution,attested:true,block:body.block};
}
export async function openT11Claim({db,actor,body,readWorkflow}){
 const input=validateT11Opening(body);
 if(!actor||!uuid.test(actor.id||'')||!['Cliente','Maestro o contratista','Profesional','Empresa'].includes(actor.role))throw new AuthError(403,'Perfil no autorizado');
 const tx=await db.connect();
 try {
  await tx.query('BEGIN');
  const matchSql=`SELECT r.id,r.sender_profile_id AS "senderId",r.recipient_profile_id AS "recipientId",s.account_id AS "senderAccount",p.account_id AS "recipientAccount",s.role AS "senderRole",p.role AS "recipientRole" FROM matchter.swipe_requests r JOIN matchter.account_profiles s ON s.id=r.sender_profile_id JOIN matchter.account_profiles p ON p.id=r.recipient_profile_id WHERE r.id=$1 AND r.status='accepted' AND (r.sender_profile_id=$2 OR r.recipient_profile_id=$2)`;
  const {rows:[first]}=await tx.query(matchSql,[input.requestId,actor.id]);
  if(!first)throw new AuthError(404,'Proyecto no disponible');
  const pair=[first.senderAccount,first.recipientAccount].sort();
  if(pair[0]===pair[1])throw new AuthError(403,'No puedes abrir un reclamo contra tu propia cuenta');
  // Every future blocking/send route must use the same account-pair lock, before request locks.
  await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",['t11:'+pair.join(':')]);
  const {rows:[m]}=await tx.query(matchSql+' FOR UPDATE OF r',[input.requestId,actor.id]);
  if(!m||m.senderAccount!==first.senderAccount||m.recipientAccount!==first.recipientAccount||m.senderId!==first.senderId||m.recipientId!==first.recipientId)throw new AuthError(409,'El proyecto cambió');
  const isSender=m.senderId===actor.id;
  if(actor.role!==(isSender?m.senderRole:m.recipientRole))throw new AuthError(403,'Perfil no autorizado');
  const own=isSender?m.senderAccount:m.recipientAccount,peer=isSender?m.recipientAccount:m.senderAccount,peerProfile=isSender?m.recipientId:m.senderId;
  const {rows:[retry]}=await tx.query(`SELECT c.id,c.request_id AS "requestId",c.status,d.reason,d.facts,d.desired_solution AS "desiredSolution",EXISTS(SELECT 1 FROM matchter.t11_case_events e WHERE e.case_id=c.id AND e.event_key='block-on-open') AS "blockRequested" FROM matchter.t11_claim_cases c JOIN matchter.t11_claim_declarations d ON d.case_id=c.id AND d.profile_id=c.opened_by_profile_id WHERE c.opened_by_profile_id=$1 AND c.client_operation_id=$2`,[actor.id,input.operationId]);
  if(retry){
   if(retry.requestId!==input.requestId||retry.reason!==input.reason||retry.facts!==input.facts||retry.desiredSolution!==input.desiredSolution||retry.blockRequested!==input.block)throw new AuthError(409,'El identificador corresponde a otra solicitud');
   await tx.query('COMMIT');return {caseId:retry.id,status:retry.status,replayed:true};
  }
  const {rows:[existing]}=await tx.query("SELECT id,status FROM matchter.t11_claim_cases WHERE request_id=$1 AND closed_at IS NULL",[input.requestId]);
  if(existing){await tx.query('COMMIT');return {caseId:existing.id,status:existing.status,existingCase:true,submitted:false};}
  const workflow=await readWorkflow(tx,actor,input.requestId);
  if(!workflow?.stagesAvailable||workflow.complete!==false)throw new AuthError(409,'No hay un contrato en ejecución para iniciar este reclamo');
  const {rows:[paused]}=await tx.query("SELECT id FROM matchter.t11_project_pauses WHERE request_id=$1 AND ended_at IS NULL",[input.requestId]);
  if(paused)throw new AuthError(409,'El proyecto mantiene una controversia pendiente de formalización');
  const {rows:[c]}=await tx.query("INSERT INTO matchter.t11_claim_cases(request_id,opened_by_profile_id,client_operation_id,status) VALUES($1,$2,$3,'responses') RETURNING id,status",[input.requestId,actor.id,input.operationId]);
  await tx.query("INSERT INTO matchter.t11_claim_declarations(case_id,profile_id,reason,facts,desired_solution,attested) VALUES($1,$2,$3,$4,$5,true)",[c.id,actor.id,input.reason,input.facts,input.desiredSolution]);
  await tx.query("INSERT INTO matchter.t11_project_pauses(case_id,request_id) VALUES($1,$2)",[c.id,input.requestId]);
  await tx.query("INSERT INTO matchter.t11_case_events(case_id,actor_profile_id,event_key,event_type) VALUES($1,$2,'opened','case_opened'),($1,$2,'paused','tracking_paused')",[c.id,actor.id]);
  if(input.block){
   await tx.query("INSERT INTO matchter.t11_account_blocks(blocker_account_id,blocked_account_id,origin_request_id,case_id) VALUES($1,$2,$3,$4) ON CONFLICT(blocker_account_id,blocked_account_id) WHERE lifted_at IS NULL DO NOTHING",[own,peer,input.requestId,c.id]);
   await tx.query("INSERT INTO matchter.t11_case_events(case_id,actor_profile_id,event_key,event_type) VALUES($1,$2,'block-on-open','block_requested_on_open')",[c.id,actor.id]);
  }
  await tx.query("INSERT INTO matchter.t11_case_notices(case_id,recipient_profile_id,event_key) VALUES($1,$2,'opened')",[c.id,peerProfile]);
  await tx.query('COMMIT');
  return {caseId:c.id,status:c.status,submitted:true,blockRequested:input.block,trackingPaused:true};
 }catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}
}
