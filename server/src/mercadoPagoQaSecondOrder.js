// A second order may be bound by the database administrator only, before checkout.
import pg from 'pg'
import {ledgerOptions} from './mercadoPagoQaLedger.js'
import {lookupExisting,qaEnabled} from './mercadoPagoQaRedirect.js'
const {Client}=pg
const REF='matchter-qa-contract-4990-20261201-02',CONTRACT='qa-mp-contract-001'
const ORDER=/^ORDTST[A-Z0-9]{10,50}$/
async function scope(c){
 const r=(await c.query("SELECT current_database() AS db,current_user AS role,current_setting('neon.branch_id',true) AS branch,has_table_privilege(current_user,'mp_qa.contract_fee_slots','UPDATE') AS mutable")).rows[0]
 if(r?.db!=='matchter_mp_qa'||r.role!=='mp_qa_writer'||r.branch!=='br-round-sea-b6mcx8ug'||r.mutable!==false)throw Error('QA scope mismatch')
}
async function bound(c){
 const r=(await c.query("SELECT order_id,external_reference,amount_clp FROM mp_qa.contract_fee_slots WHERE contract_id=$1 AND side='provider'",[CONTRACT])).rows
 if(r.length!==1)throw Error('QA fee slot missing')
 if(r[0].order_id===null&&r[0].external_reference===null)return null
 if(!ORDER.test(r[0].order_id)||r[0].external_reference!==REF||r[0].amount_clp!==4990)throw Error('QA provider binding mismatch')
 return Object.freeze({orderId:r[0].order_id,externalReference:REF,amountCLP:4990})
}
export async function readSecondBinding(env=process.env){
 const c=new Client(ledgerOptions(env))
 try{await c.connect();await scope(c);return await bound(c)}finally{await c.end().catch(()=>{})}
}
export async function persistSecondPayment(result,env=process.env){
 if(!qaEnabled(env)||result?.status!=='test_payment_confirmed'||result.sandboxOrderVerified!==true||result.amountCLP!==4990||!ORDER.test(result.orderId))throw Error('Unverified second payment')
 const c=new Client(ledgerOptions(env))
 try{
 await c.connect();await c.query('BEGIN');await scope(c)
 const binding=await bound(c)
 if(!binding||binding.orderId!==result.orderId)throw Error('Second payment not bound')
 const facts=['mercadopago','sandbox',binding.orderId,REF,4990,'CLP','accredited']
 const inserted=await c.query('INSERT INTO mp_qa.verified_payments(provider,environment,order_id,external_reference,amount_clp,currency,status) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING RETURNING order_id',facts)
 const rows=(await c.query('SELECT provider,environment,order_id,external_reference,amount_clp,currency,status FROM mp_qa.verified_payments WHERE provider=$1 AND environment=$2 AND order_id=$3',facts.slice(0,3))).rows
 const r=rows[0]
 if(rows.length!==1||[r.provider,r.environment,r.order_id,r.external_reference,r.amount_clp,r.currency,r.status].some((v,i)=>v!==facts[i]))throw Error('Second payment ledger conflict')
 await c.query('COMMIT')
 return {inserted:inserted.rowCount===1}
 }finally{await c.query('ROLLBACK').catch(()=>{});await c.end().catch(()=>{})}
}
export async function lookupSecondPayment(env,binding){return lookupExisting(env,binding)}
