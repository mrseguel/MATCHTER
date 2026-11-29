import {dossierGrantEvent} from './dossierGrantEvent.js'
// Internal worker only. Not mounted by any application route, not connected to sandbox.
// db must be a separately provisioned privileged worker connection, never the app pool.
// Order creation and authenticated bank reconciliation are separate trusted services.
export function createDossierGrantWorker({db,mode}={}){
 if(mode!=='verified_live_reconciliation'||typeof db?.connect!=='function')throw Error('Dedicated reconciler required');
 return Object.freeze({async apply(orderId){
  if(typeof orderId!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(orderId))throw Error('Invalid order id');
  const q=await db.connect();
  try{
   await q.query('BEGIN');
   // Reconciler must acquire this same order lock before inserting observations.
   const row=(await q.query('SELECT id::text AS id,request_id::text AS "projectId",profile_id::text AS "profileId",kind,scope_id AS "scopeId",amount_clp AS "amountCLP",project_snapshot AS project,scope_snapshot AS scope FROM matchter.document_purchase_orders WHERE id=$1 FOR UPDATE',[orderId])).rows[0];
   if(!row)throw Error('Verified order unavailable');
   const obs=(await q.query('SELECT sequence,settlements FROM matchter.document_purchase_reconciliations WHERE order_id=$1 ORDER BY sequence DESC LIMIT 1',[orderId])).rows[0];
   if(!obs)throw Error('No authoritative reconciliation');
   // Derive the order from immutable SQL fields, not JSON supplied by a browser.
   const order={id:row.id,projectId:row.projectId,kind:row.kind,scopeId:row.scopeId,totalCLP:row.amountCLP,currency:'CLP',environment:'live',approved:true,contributions:[{id:row.id,profileId:row.profileId,amountCLP:row.amountCLP}]};
   if(row.project?.id!==row.projectId||!Array.isArray(obs.settlements))throw Error('Invalid stored snapshot');
   const member=(await q.query("SELECT sender_profile_id::text AS client,recipient_profile_id::text AS provider FROM matchter.swipe_requests WHERE id=$1 AND status='accepted'",[row.projectId])).rows[0];
   if(!member||member.client!==row.project.clientProfileId||member.provider!==row.project.providerProfileId||![member.client,member.provider].includes(row.profileId))throw Error('Order membership mismatch');
   const previous=(await q.query('SELECT source_sequence AS sequence,status FROM matchter.project_document_entitlements WHERE request_id=$1 AND profile_id=$2 AND kind=$3 AND scope_id=$4 AND source_key=$5 ORDER BY entitlement_id DESC LIMIT 1',[row.projectId,row.profileId,row.kind,row.scopeId,'purchase:'+row.id])).rows[0];
   const grant=dossierGrantEvent({order,project:row.project,scope:row.scope,settlements:obs.settlements,sequence:obs.sequence,previous});
   // Bind each authoritative external payment to at most one purchase. Conflicts fail closed.
   for(const s of obs.settlements){
    await q.query('INSERT INTO matchter.document_purchase_payment_bindings(provider,payment_id,order_id) VALUES($1,$2,$3) ON CONFLICT(provider,payment_id) DO NOTHING',[s.provider,s.paymentId,row.id]);
    const binding=(await q.query('SELECT order_id::text AS "orderId" FROM matchter.document_purchase_payment_bindings WHERE provider=$1 AND payment_id=$2',[s.provider,s.paymentId])).rows[0];
    if(binding?.orderId!==row.id)throw Error('Payment already bound to another order');
   }
   if(!grant.unchanged)await q.query('INSERT INTO matchter.project_document_entitlements(request_id,profile_id,kind,scope_id,status,source_key,source_sequence,verification_reference) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[grant.projectId,grant.profileId,grant.kind,grant.scopeId,grant.status,grant.sourceKey,grant.sequence,grant.verificationReference]);
   await q.query('COMMIT');return {orderId:row.id,status:grant.status,sequence:grant.sequence,alreadyApplied:grant.unchanged};
  }catch(e){try{await q.query('ROLLBACK')}catch{}throw e}finally{q.release()}
 }});
}
