import pg from 'pg'
import {qaEnabled} from './mercadoPagoQaRedirect.js'
const {Client}=pg
const ID='ORDTST01M8N6B2PAACBR1K5ST32V8M0Q'
const REF='matchter-qa-contract-4990-20261129-01'
const DATABASE='matchter_mp_qa', ROLE='mp_qa_writer'
export function ledgerOptions(env=process.env){
 if(!qaEnabled(env))throw Error('ledger disabled')
 const u=new URL(env.MERCADOPAGO_QA_DATABASE_URL||'')
 if(!['postgres:','postgresql:'].includes(u.protocol)||!/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/i.test(u.hostname)||u.port&&u.port!=='5432'||u.pathname!=='/'+DATABASE||decodeURIComponent(u.username)!==ROLE||!u.password||u.hash)throw Error('qa database identity not verified')
 return {host:u.hostname,port:5432,database:DATABASE,user:ROLE,password:decodeURIComponent(u.password),ssl:{rejectUnauthorized:true},connectionTimeoutMillis:5000,statement_timeout:4000,query_timeout:6000}
}
export function ledgerConfigured(env=process.env){try{ledgerOptions(env);return true}catch{return false}}
const facts=['mercadopago','sandbox',ID,REF,4990,'CLP','accredited']
function verified(result){return result?.status==='test_payment_confirmed'&&result.sandboxOrderVerified===true&&result.orderId===ID&&result.amountCLP===4990}
async function checkIdentity(client){
 const r=await client.query('SELECT current_database() AS db, current_user AS role, current_setting('neon.branch_id',true) AS branch')
 if(r.rows.length!==1||r.rows[0].db!==DATABASE||r.rows[0].role!==ROLE||r.rows[0].branch!=='br-round-sea-b6mcx8ug')throw Error('qa database identity mismatch')
}
export async function ledgerReadiness(env=process.env){
 const client=new Client(ledgerOptions(env))
 try{
 await client.connect();await checkIdentity(client)
 const r=await client.query("SELECT has_table_privilege(current_user,'mp_qa.verified_payments','SELECT') AND has_table_privilege(current_user,'mp_qa.verified_payments','INSERT') AS ready")
 if(r.rows[0]?.ready!==true)throw Error('qa ledger privileges missing')
 await client.query('SELECT order_id FROM mp_qa.verified_payments LIMIT 0')
 return true
 }finally{await client.end().catch(()=>{})}
}
// Only called after a signed event and independent authenticated GET.
// No payload fields, personal data, card data, or real payment details are written.
export async function persistVerifiedQaPayment(result,env=process.env,makeClient=opts=>new Client(opts)){
 if(!verified(result))throw Error('provider payment not verified')
 const client=makeClient(ledgerOptions(env))
 let committed=false
 try{
 await client.connect();await checkIdentity(client)
 await client.query('BEGIN')
 const insert=await client.query('INSERT INTO mp_qa.verified_payments (provider,environment,order_id,external_reference,amount_clp,currency,status) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING RETURNING order_id',facts)
 const r=await client.query('SELECT provider,environment,order_id,external_reference,amount_clp,currency,status FROM mp_qa.verified_payments WHERE provider=$1 AND environment=$2 AND order_id=$3',facts.slice(0,3))
 const row=r.rows[0]
 if(r.rows.length!==1||!row||[row.provider,row.environment,row.order_id,row.external_reference,row.amount_clp,row.currency,row.status].some((v,i)=>v!==facts[i]))throw Error('qa ledger conflict')
 await client.query('COMMIT');committed=true
 return {inserted:insert.rowCount===1}
 }finally{
 if(!committed)await client.query('ROLLBACK').catch(()=>{})
 await client.end().catch(()=>{})
 }
}
