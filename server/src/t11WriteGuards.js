import {AuthError} from './identityAccounts.js'
// QA-only guard. Acquire pair lock before request lock; callers must use the same transaction for writes.
export async function lockT11Pair(tx,actor,requestId){
 const sql=`SELECT r.id,r.sender_profile_id AS "senderId",r.recipient_profile_id AS "recipientId",s.account_id AS "senderAccount",p.account_id AS "recipientAccount",s.role AS "senderRole",p.role AS "recipientRole" FROM matchter.swipe_requests r JOIN matchter.account_profiles s ON s.id=r.sender_profile_id JOIN matchter.account_profiles p ON p.id=r.recipient_profile_id WHERE r.id=$1 AND r.status='accepted' AND (r.sender_profile_id=$2 OR r.recipient_profile_id=$2)`;
 const {rows:[first]}=await tx.query(sql,[requestId,actor.id]);
 if(!first)throw new AuthError(404,'Conversación no disponible');
 const pair=[first.senderAccount,first.recipientAccount].sort();
 if(pair[0]===pair[1])throw new AuthError(403,'Cuenta no autorizada');
 await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",['t11:'+pair.join(':')]);
 const {rows:[m]}=await tx.query(sql+' FOR UPDATE OF r',[requestId,actor.id]);
 if(!m||['senderId','recipientId','senderAccount','recipientAccount'].some(k=>m[k]!==first[k]))throw new AuthError(409,'El proyecto cambió');
 const sender=m.senderId===actor.id;
 if(actor.role!==(sender?m.senderRole:m.recipientRole))throw new AuthError(403,'Perfil no autorizado');
 return {pair,ownAccount:sender?m.senderAccount:m.recipientAccount,peerAccount:sender?m.recipientAccount:m.senderAccount,peerProfileId:sender?m.recipientId:m.senderId};
}
export async function guardT11Write(tx,actor,requestId,enabled,{communication=false,tracking=false}={}){
 if(!enabled)return;
 const {pair}=await lockT11Pair(tx,actor,requestId);
 if(communication){
  const {rows:[r]}=await tx.query(`SELECT EXISTS(SELECT 1 FROM matchter.t11_account_blocks WHERE lifted_at IS NULL AND ((blocker_account_id=$1 AND blocked_account_id=$2) OR (blocker_account_id=$2 AND blocked_account_id=$1))) AS blocked`,pair);
  if(!r||typeof r.blocked!=='boolean')throw new AuthError(503,'No se pudo verificar el bloqueo');
  if(r.blocked)throw new AuthError(409,'La comunicación privada está restringida');
 }
 if(tracking){
  const {rows:[r]}=await tx.query(`SELECT EXISTS(SELECT 1 FROM matchter.t11_project_pauses WHERE request_id=$1 AND (ended_at IS NULL OR disposition='closed_by_controversy')) AS paused`,[requestId]);
  if(!r||typeof r.paused!=='boolean')throw new AuthError(503,'No se pudo verificar el seguimiento');
  if(r.paused)throw new AuthError(409,'Seguimiento pausado por controversia. Consulta el expediente formal.');
 }
}
export async function withT11GuardedWrite(db,actor,requestId,enabled,policy,write){
 if(!enabled)return write(db);
 const tx=await db.connect();
 try{await tx.query('BEGIN');await guardT11Write(tx,actor,requestId,true,policy);const result=await write(tx);await tx.query('COMMIT');return result}
 catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}
}
