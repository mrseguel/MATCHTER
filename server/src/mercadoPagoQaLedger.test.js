import assert from 'node:assert/strict'
import {persistVerifiedQaPayment,ledgerConfigured} from './mercadoPagoQaLedger.js'
const env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feat/mercadopago-connectivity-qa',MERCADOPAGO_QA_DATABASE_URL:'postgresql://mp_qa_writer:fixture@ep-fixture.us-east-2.aws.neon.tech/matchter_mp_qa'}
const result={status:'test_payment_confirmed',sandboxOrderVerified:true,orderId:'ORDTST01M8N6B2PAACBR1K5ST32V8M0Q',amountCLP:4990}
export async function ledgerSelfTest(){
 let stored=null, commits=0, inserts=0
 const client=()=>({connect:async()=>{},end:async()=>{},query:async(sql,args)=>{
 if(sql.startsWith('SELECT current_database'))return {rows:[{db:'matchter_mp_qa',role:'mp_qa_writer',branch:'br-round-sea-b6mcx8ug'}]}
 if(sql.startsWith('INSERT')){if(stored)return {rowCount:0};const [provider,environment,order_id,external_reference,amount_clp,currency,status]=args;stored={provider,environment,order_id,external_reference,amount_clp,currency,status};inserts++;return {rowCount:1}}
 if(sql.startsWith('SELECT provider'))return {rows:[stored]}
 if(sql==='COMMIT')commits++
 return {rows:[]}
 }})
 assert.equal(ledgerConfigured(env),true)
 assert.equal(ledgerConfigured({...env,VERCEL_ENV:'production'}),false)
 assert.equal(ledgerConfigured({...env,MERCADOPAGO_QA_DATABASE_URL:env.MERCADOPAGO_QA_DATABASE_URL.replace('/matchter_mp_qa','/neondb')}),false)
 assert.deepEqual(await persistVerifiedQaPayment(result,env,client),{inserted:true})
 assert.deepEqual(await persistVerifiedQaPayment(result,env,client),{inserted:false})
 assert.equal(inserts,1);assert.equal(commits,2)
 await assert.rejects(persistVerifiedQaPayment({...result,amountCLP:100000},env,client))
 await assert.rejects(persistVerifiedQaPayment(result,{...env,VERCEL_ENV:'production'},client))
 assert.equal(inserts,1)
 console.log('MP_QA_LEDGER_SELF_TEST_OK')
}
