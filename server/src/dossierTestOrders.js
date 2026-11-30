import {AuthError} from './identityAccounts.js'
import {contractContext} from './projectContractDemo.js'
import {stageReady,readStageDemo} from './projectStageDemo.js'
import {readDocumentGrants} from './documentEntitlements.js'
import {validateDossierMethod,matchDossierMethodOrder} from './dossierMethodPolicy.js'
import {dossierReservation,sameDossierReservation} from './dossierReservationPolicy.js'
const fail=(status,message)=>{throw new AuthError(status,message)}
const fields='id,request_id::text AS "projectId",profile_id::text AS "profileId",kind,scope_id AS "scopeId",amount_clp AS "amountCLP",currency,stage_count AS "stageCount",agreement_version AS "agreementVersion",contract_revision AS "contractRevision",environment,state,selected_provider AS "selectedProvider",created_at AS "createdAt"'
const publicOrder=row=>{const {profileId,...order}=row;return {...order,realPayment:false,downloadGranted:false,demo:true}}
async function transaction(db,fn){const tx=await db.connect();try{await tx.query('BEGIN');const result=await fn(tx);await tx.query('COMMIT');return result}catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}}
async function reservationDecision(q,actor,id,body){
  const {agreement,current}=await contractContext(q,actor,id,true);
  if(!stageReady(current)||agreement.version!==body.agreementVersion||current.revision!==body.contractRevision)fail(409,'El contrato cambió; actualiza la oferta');
  const tracking=await readStageDemo(q,actor,id);
  if(tracking.digest!==current.digest||tracking.agreementVersion!==agreement.version||tracking.contractRevision!==current.revision)fail(409,'El contrato cambió');
  const p=(await q.query("SELECT id::text AS id,sender_profile_id::text AS \"clientProfileId\",recipient_profile_id::text AS \"providerProfileId\" FROM matchter.swipe_requests WHERE id=$1 AND status='accepted'",[id])).rows[0];
  if(!p)fail(404,'Proyecto no disponible');
  const acceptedStages=tracking.stages.filter(s=>tracking.paymentMode==='direct'?!!s.acceptedAt:!!(s.deliveredAt&&s.releasedAt)).map(s=>s.stageNo);
  const project={...p,stageCount:tracking.stages.length,acceptedStages,agreementVersion:agreement.version,contractRevision:current.revision,formal:true,final:tracking.complete===true&&acceptedStages.length===tracking.stages.length};
  const grants=await readDocumentGrants(q,id,actor.id);
  let decision;try{decision=dossierReservation({project,actor:{profileId:actor.id},grants,selection:body.selection,expectedPrice:body.expectedPrice})}catch(e){if([400,403,409].includes(e.status))fail(e.status,e.message);throw e}
 return decision;
}
export async function reserveDossierTestOrder(db,actor,id,body){
 if(!body||Object.keys(body).some(k=>!['role','requestId','selection','expectedPrice','agreementVersion','contractRevision'].includes(k))||!Number.isSafeInteger(body.expectedPrice)||body.expectedPrice<1||!Number.isSafeInteger(body.agreementVersion)||!Number.isSafeInteger(body.contractRevision))fail(400,'Solicitud de compra no válida');
 return transaction(db,async q=>{
  const decision=await reservationDecision(q,actor,id,body);
  if(decision.alreadyIncluded)return {alreadyIncluded:true,demo:true,realPayment:false};
  const o=decision.order;
  const existing=(await q.query('SELECT '+fields+" FROM matchter.dossier_test_orders WHERE request_id=$1 AND profile_id=$2 AND scope_id=$3 AND state='reserved'",[id,actor.id,o.scopeId])).rows[0];
  if(existing){if(!sameDossierReservation(existing,o))fail(409,'Existe una orden de prueba anterior; cancélala antes de cotizar de nuevo');return {order:publicOrder(existing)}}
  const row=(await q.query('INSERT INTO matchter.dossier_test_orders(request_id,profile_id,kind,scope_id,amount_clp,stage_count,agreement_version,contract_revision) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING '+fields,[id,actor.id,o.kind,o.scopeId,o.amountCLP,o.stageCount,o.agreementVersion,o.contractRevision])).rows[0];
  if(!row)fail(409,'No se pudo preparar la orden');return {order:publicOrder(row)}
 })
}
export async function cancelDossierTestOrder(db,actor,id,body){
 if(!body||Object.keys(body).some(k=>!['role','requestId','orderId'].includes(k))||typeof body.orderId!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.orderId))fail(400,'Orden no válida');
 return transaction(db,async q=>{
  // Lock project and verify participant without requiring the original revision to remain current.
  const p=(await q.query("SELECT id FROM matchter.swipe_requests WHERE id=$1 AND status='accepted' AND (sender_profile_id=$2 OR recipient_profile_id=$2) FOR UPDATE",[id,actor.id])).rows[0];if(!p)fail(404,'Proyecto no disponible');
  const row=(await q.query("UPDATE matchter.dossier_test_orders SET state='cancelled' WHERE id=$1 AND request_id=$2 AND profile_id=$3 AND state='reserved' RETURNING "+fields,[body.orderId,id,actor.id])).rows[0];
  if(!row){const prior=(await q.query('SELECT '+fields+" FROM matchter.dossier_test_orders WHERE id=$1 AND request_id=$2 AND profile_id=$3 AND state='cancelled'",[body.orderId,id,actor.id])).rows[0];if(!prior)fail(404,'Orden no disponible');return {order:publicOrder(prior)}}
  return {order:publicOrder(row)}
 })
}
export async function listDossierTestOrders(db,actor,id){
 const p=(await db.query("SELECT id FROM matchter.swipe_requests WHERE id=$1 AND status='accepted' AND (sender_profile_id=$2 OR recipient_profile_id=$2)",[id,actor.id])).rows[0];if(!p)fail(404,'Proyecto no disponible');
 const rows=(await db.query('SELECT '+fields+" FROM matchter.dossier_test_orders WHERE request_id=$1 AND profile_id=$2 AND state='reserved' ORDER BY created_at DESC LIMIT 51",[id,actor.id])).rows;return {orders:rows.slice(0,50).map(publicOrder),truncated:rows.length>50,demo:true,realPayment:false}
}

// Select a method for an existing sandbox reservation. Never dispatch a provider or grant access.
export async function selectDossierTestMethod(db,actor,id,body){
 try{validateDossierMethod(body)}catch(e){fail(400,e.message)}
 return transaction(db,async q=>{
  const decision=await reservationDecision(q,actor,id,body);
  if(decision.alreadyIncluded)return {alreadyIncluded:true,demo:true,realPayment:false};
  const existing=(await q.query('SELECT '+fields+" FROM matchter.dossier_test_orders WHERE id=$1 AND request_id=$2 AND profile_id=$3 AND state='reserved' FOR UPDATE",[body.orderId,id,actor.id])).rows[0];
  if(!existing)fail(404,'Orden de prueba no disponible');
  if(!matchDossierMethodOrder(existing,decision.order,body))fail(409,'La orden cambió; actualiza la oferta');
  const row=(await q.query("UPDATE matchter.dossier_test_orders SET selected_provider=$4 WHERE id=$1 AND request_id=$2 AND profile_id=$3 AND state='reserved' AND environment='sandbox' RETURNING "+fields,[body.orderId,id,actor.id,body.provider])).rows[0];
  if(!row)fail(409,'No se pudo guardar el medio de pago');
  return {order:publicOrder(row),checkoutCreated:false,paymentStatus:'not_started',demo:true,realPayment:false};
 });
}
