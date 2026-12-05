import {AuthError} from './identityAccounts.js'
import {assertPreferenceLink,nextSandboxStatus} from './sandboxPaymentReconciliation.js'
import {verifyProviderPayment} from './paymentProviderContracts.js'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const fail=(status,message)=>{throw new AuthError(status,message)}
// QA only, exact approved order and authenticated actor. No live grant writer.
export function createPersistentDossierSandboxCheckout({mode,db,transport,merchantId,allowedOrderId}={}){
 if(mode!=='isolated_test'||!uuid.test(allowedOrderId||'')||!/^\d{1,20}$/.test(merchantId||'')||!db?.connect||!transport?.createCheckout||!transport?.readPayment)throw Error('Isolated dossier checkout required')
 async function tx(fn){const q=await db.connect();try{await q.query('BEGIN');const result=await fn(q);await q.query('COMMIT');return result}catch(e){try{await q.query('ROLLBACK')}catch{}throw e}finally{q.release()}}
 async function load(q,actor,id){
  if(id!==allowedOrderId||!actor?.id)fail(404,'Orden de prueba no disponible')
  const r=(await q.query("SELECT o.id,o.kind,o.amount_clp,o.currency,o.stage_count,o.state,o.environment,o.selected_provider FROM matchter.dossier_test_orders o JOIN matchter.swipe_requests s ON s.id=o.request_id WHERE o.id=$1 AND o.profile_id=$2 AND s.status='accepted' AND (s.sender_profile_id=$2 OR s.recipient_profile_id=$2) FOR UPDATE OF o",[id,actor.id])).rows[0]
  if(!r||r.state!=='reserved'||r.environment!=='sandbox'||r.selected_provider!=='mercadopago'||r.currency!=='CLP'||r.kind!=='dossier'||r.stage_count!==3||r.amount_clp!==7990)fail(409,'La reserva de prueba no coincide')
  return {provider:'mercadopago',environment:'sandbox',reference:r.id,amountCLP:r.amount_clp,merchantId,purpose:r.kind}
 }
 async function ledger(q,id){return (await q.query('SELECT * FROM matchter.dossier_sandbox_checkouts WHERE order_id=$1 FOR UPDATE',[id])).rows[0]}
 function view(r){if(r&&r.merchant_id!==merchantId)fail(409,'La cuenta de prueba cambió');return {status:r?.payment_status||r?.state||'not_started',checkoutUrl:r?.state==='checkout_created'&&!r.payment_status?r.checkout_url:null,environment:'sandbox',realPayment:false,downloadGranted:false}}
 return Object.freeze({
  async start(actor,id){
   const claim=await tx(async q=>{const order=await load(q,actor,id),existing=await ledger(q,id);if(existing)return {existing};await q.query("INSERT INTO matchter.dossier_sandbox_checkouts(order_id,merchant_id,state) VALUES($1,$2,'creation_unknown')",[id,merchantId]);return {order}})
   if(claim.existing)return view(claim.existing)
   // An ambiguous network outcome remains locked: no duplicate automatic dispatch.
   const {checkout}=await transport.createCheckout(claim.order)
   if(checkout?.provider!=='mercadopago'||checkout.environment!=='sandbox'||typeof checkout.checkoutId!=='string'||!checkout.checkoutId)fail(409,'Preferencia no verificada')
   const u=new URL(checkout.checkoutUrl)
   if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||!['sandbox.mercadopago.cl','sandbox.mercadopago.com'].includes(u.hostname))fail(409,'Enlace de pago no válido')
   return tx(async q=>{await load(q,actor,id);const prior=await ledger(q,id);if(prior?.state!=='creation_unknown'||prior.merchant_id!==merchantId)fail(409,'Registro cambió');return view((await q.query("UPDATE matchter.dossier_sandbox_checkouts SET state='checkout_created',checkout_id=$2,checkout_url=$3 WHERE order_id=$1 RETURNING *",[id,checkout.checkoutId,u.href])).rows[0])})
  },
  async status(actor,id){return tx(async q=>{await load(q,actor,id);return view(await ledger(q,id))})},
  async verify(actor,id,paymentId){
   if(typeof paymentId!=='string'||!/^\d{1,20}$/.test(paymentId))fail(400,'Identificador inválido')
   const {order,c}=await tx(async q=>{const order=await load(q,actor,id),c=await ledger(q,id);if(c?.state!=='checkout_created'||c.merchant_id!==merchantId)fail(409,'Preferencia no vinculada');return {order,c}})
   const verified=await transport.readPayment(order,c.checkout_id,paymentId)
   assertPreferenceLink(order,c.checkout_id,paymentId,verified.response,verified.options?.merchantOrder)
   const observation=verifyProviderPayment(order,c.checkout_id,verified.response,{paymentId})
   return tx(async q=>{await load(q,actor,id);const prior=await ledger(q,id);if(prior?.checkout_id!==c.checkout_id||prior.merchant_id!==merchantId)fail(409,'Preferencia cambió');const state=prior.payment_id&&prior.payment_id!==paymentId?'review':nextSandboxStatus(prior.payment_status,observation.status);return view((await q.query('UPDATE matchter.dossier_sandbox_checkouts SET payment_id=COALESCE(payment_id,$2),payment_status=$3,observed_at=now() WHERE order_id=$1 RETURNING *',[id,paymentId,state])).rows[0])})
  }
 })
}
