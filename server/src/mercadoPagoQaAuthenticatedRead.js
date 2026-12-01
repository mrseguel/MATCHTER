// Internal QA service. No public routes, real accounts, or production credentials.
import pg from 'pg'
import {AuthError} from './identityAccounts.js'
import {qaEnabled} from './mercadoPagoQaRedirect.js'
import {ledgerOptions} from './mercadoPagoQaLedger.js'
import {readQaContractFeeProjection} from './mercadoPagoQaContractProjection.js'
import {createMpQaPresentation} from './mercadoPagoQaPresentation.js'
const {Client}=pg
const ISSUER='https://payment-qa.invalid', CONTRACT='qa-mp-contract-001'
const REQUEST='b0200000-0000-4000-8000-000000000001', DIGEST='a'.repeat(64)
const deny=()=>{throw new AuthError(403,'Perfil de prueba no autorizado')}
export async function resolveQaActor(identity,env=process.env){
 if(!qaEnabled(env)||identity?.issuer!==ISSUER||!['mp-qa-v1-client','mp-qa-v1-provider'].includes(identity.subject))deny()
 const client=new Client(ledgerOptions(env))
 try{
 await client.connect();await client.query('BEGIN READ ONLY')
 const scope=(await client.query("SELECT current_database() AS db,current_user AS role,current_setting('neon.branch_id',true) AS branch,has_table_privilege(current_user,'mp_qa.contract_actor_bindings','UPDATE') AS mutable")).rows[0]
 if(scope?.db!=='matchter_mp_qa'||scope.role!=='mp_qa_writer'||scope.branch!=='br-round-sea-b6mcx8ug'||scope.mutable!==false)throw Error('QA binding scope mismatch')
 const rows=(await client.query('SELECT actor_id,role,side,request_id,agreement_version,contract_revision,contract_digest FROM mp_qa.contract_actor_bindings WHERE auth_issuer=$1 AND auth_subject=$2 AND contract_id=$3',[identity.issuer,identity.subject,CONTRACT])).rows
 const row=rows[0],side=identity.subject==='mp-qa-v1-client'?'client':'provider'
 if(rows.length!==1||row.side!==side||row.actor_id!=='mp-qa-fixture-'+side||row.role!==(side==='client'?'Cliente':'Profesional')||row.request_id!==REQUEST||row.agreement_version!==1||row.contract_revision!==1||row.contract_digest!==DIGEST)deny()
 await client.query('COMMIT')
 return Object.freeze({id:row.actor_id,role:row.role,requestId:row.request_id,agreementVersion:row.agreement_version,contractRevision:row.contract_revision,digest:row.contract_digest})
 }finally{await client.query('ROLLBACK').catch(()=>{});await client.end().catch(()=>{})}
}
export function createMpQaAuthenticatedReadService({env=process.env,verifyIdentity,readProjection=readQaContractFeeProjection}={}){
 if(!qaEnabled(env)||typeof verifyIdentity!=='function')throw Error('QA authenticated service disabled')
 async function read(header,operation,query={}){
 const identity=await verifyIdentity(header)
 const actor=await resolveQaActor(identity,env)
 if(query.role!==actor.role)deny()
 const allowed={wallet:['role'],receipt:['role','movementId'],workflow:['role','requestId','agreementVersion','contractRevision','digest']}[operation]
 if(!allowed||Object.keys(query).some(k=>!allowed.includes(k)))deny()
 if(operation==='receipt'&&query.movementId!==actor.requestId+':'+actor.agreementVersion+':'+actor.contractRevision+':service_fee')deny()
 if(operation==='workflow'&&(query.requestId!==actor.requestId||query.agreementVersion!==actor.agreementVersion||query.contractRevision!==actor.contractRevision||query.digest!==actor.digest))deny()
 const p=createMpQaPresentation({projection:await readProjection(env),env,mode:'isolated_readonly_fixture'})
 if(operation==='wallet')return p.wallet(actor)
 if(operation==='receipt'){try{return p.receipt(actor,query.movementId)}catch{throw new AuthError(404,'Comprobante no disponible')}}
 return p.workflow(actor)
 }
 return Object.freeze({read})
}
