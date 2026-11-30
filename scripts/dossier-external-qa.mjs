// Fixed synthetic obligation. Private Preview only. Never use the functional user's order.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import pg from 'pg'
import {prepareDossierSandboxCheckout,reconcileDossierSandbox} from '../server/src/dossierSandboxCheckout.js'
import {createSandboxProviderTransport} from '../server/src/sandboxProviderTransport.js'
import {createKhipuDemoBankGuard} from '../server/src/khipuDemoBankGuard.js'
import {probeKhipu} from './khipu-sandbox-probe.mjs'
const reference='28d6ea2e-2041-4cf1-8dad-399d26b84265',mode='isolated_test',provider='khipu',merchantId='533557',providers=[provider]
const project={id:'dossier-external-qa-v1',clientProfileId:'synthetic-client',providerProfileId:'synthetic-provider',stageCount:3,agreementVersion:1,contractRevision:1,formal:true,final:false,acceptedStages:[]}
const phaseArg=process.argv[2],log=(event,extra={})=>console.log('DOSSIER_EXTERNAL_QA '+JSON.stringify({event,provider,environment:'sandbox',realPayment:false,downloadGranted:false,...extra}))
let pool,lock,phase='configuration'
try{
 assert.ok(['--prepare','--create','--reconcile'].includes(phaseArg))
 assert.equal(process.env.VERCEL_ENV,'preview')
 const origin='https://'+process.env.VERCEL_URL
 assert.match(origin,/^https:\/\/matchter-beta-[a-z0-9-]+\.vercel\.app$/)
 const dburl=new URL(process.env.MATCHTER_PAYMENT_QA_DATABASE_URL)
 assert.equal(dburl.protocol,'postgresql:');assert.equal(decodeURIComponent(dburl.username),'matchter_payment_qa_app');assert.equal(dburl.pathname,'/matchter_payment_qa');assert.match(dburl.hostname,/^[a-z0-9.-]+\.neon\.tech$/);dburl.searchParams.set('sslmode','verify-full')
 pool=new pg.Pool({connectionString:dburl.href,max:2,connectionTimeoutMillis:10000,statement_timeout:10000})
 phase='database'
 const scope=(await pool.query("SELECT current_database() AS database,current_user AS role,rolcreatedb OR rolcreaterole OR rolsuper OR rolbypassrls AS elevated FROM pg_roles WHERE rolname=current_user")).rows[0]
 assert.deepEqual(scope,{database:'matchter_payment_qa',role:'matchter_payment_qa_app',elevated:false})
 lock=await pool.connect();assert.equal((await lock.query("SELECT pg_try_advisory_lock(hashtextextended('dossier-external-qa-v1',0)) AS locked")).rows[0].locked,true)
 log('isolated_database_verified')
 phase='bank_preflight'
 const key=process.env.KHIPU_API_KEY,preflight=await probeKhipu({key})
 assert.equal(preflight.status,'demo_banks_only');assert.equal(preflight.bankCount,1)
 log('demo_bank_verified')
 const {order}=prepareDossierSandboxCheckout({project,actor:{profileId:project.clientProfileId},grants:[],selection:'full',expectedPrice:7990,reference,provider,merchants:{khipu:merchantId},origin})
 assert.equal(order.amountCLP,7990);assert.equal(order.kind,'dossier');assert.equal(order.realPayment,false);assert.equal(order.downloadGranted,false)
 phase='reservation'
 await lock.query('INSERT INTO matchter.dossier_external_qa(reference,provider,merchant_id,kind,amount_clp,scope_id) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(reference) DO NOTHING',[reference,provider,merchantId,order.kind,order.amountCLP,order.scopeId])
 let row=(await lock.query('SELECT * FROM matchter.dossier_external_qa WHERE reference=$1',[reference])).rows[0]
 assert.ok(row);assert.equal(row.provider,provider);assert.equal(row.merchant_id,merchantId);assert.equal(row.kind,order.kind);assert.equal(row.amount_clp,order.amountCLP);assert.equal(row.scope_id,order.scopeId);assert.equal(row.environment,'sandbox')
 log('persistent_reservation_verified',{amountCLP:row.amount_clp,state:row.state})
 await mkdir('dist/payment-test-return',{recursive:true})
 const head='<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>MATCHTER QA</title>'
 await writeFile('dist/payment-test-return/index.html',head+'<h1>Prueba de expediente</h1><p>El retorno no confirma un pago. Se verificará con la API del proveedor.</p>')
 const transport=createSandboxProviderTransport({mode,providers,credentials:{khipu:{environment:'sandbox',merchantId,secret:key}},origin,fetchImpl:createKhipuDemoBankGuard({fetchImpl:globalThis.fetch,merchantId,developerAccountConfirmed:true})})
 if(phaseArg==='--prepare'){
  assert.equal(row.state,'reserved');await writeFile('dist/index.html',head+'<h1>Reserva ficticia validada</h1><p>No se creó ningún cobro.</p>');log('ready_for_checkout')
 }else{
  if(phaseArg==='--create'&&row.state==='reserved'){
   phase='dispatch'
   const reserved=await lock.query("UPDATE matchter.dossier_external_qa SET state='creation_unknown' WHERE reference=$1 AND state='reserved' RETURNING reference",[reference]);assert.equal(reserved.rowCount,1)
   // Persist ambiguous state BEFORE POST. Never repeat after unknown outcome.
   const result=await transport.createCheckout(order)
   assert.equal(result.checkout.environment,'sandbox')
   phase='binding'
   const bound=await lock.query("UPDATE matchter.dossier_external_qa SET state='checkout_created',checkout_id=$2,checkout_url=$3 WHERE reference=$1 AND state='creation_unknown' RETURNING reference",[reference,result.checkout.checkoutId,result.checkout.checkoutUrl]);assert.equal(bound.rowCount,1)
   row=(await lock.query('SELECT * FROM matchter.dossier_external_qa WHERE reference=$1',[reference])).rows[0]
  }
  phase='reconcile';assert.equal(row.state,'checkout_created')
  const actual=await transport.readPayment(order,row.checkout_id)
  const result=reconcileDossierSandbox({order,checkoutResponse:{payment_id:row.checkout_id,payment_url:row.checkout_url},paymentResponse:actual.response,previous:row.status||undefined})
  assert.equal(result.downloadGranted,false)
  await lock.query('UPDATE matchter.dossier_external_qa SET status=$2,payment_id=$3 WHERE reference=$1 AND state=\'checkout_created\'',[reference,result.status,row.checkout_id])
  const url=new URL(row.checkout_url);assert.equal(url.protocol,'https:');assert.ok(['khipu.com','app.khipu.com'].includes(url.hostname))
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const html=head+'<h1>MATCHTER – Expediente de prueba</h1><p>$7.990 CLP ficticios. Exclusivamente DemoBank. No ingreses datos bancarios reales.</p><p>Estado verificado: '+result.status+'</p>'+(result.status==='pending'&&phaseArg==='--create'?'<p><a rel="noreferrer" href="'+escape(url.href)+'">Abrir pago de prueba en Khipu</a></p>':'')+'<p>No se otorgan derechos de descarga ni se procesa dinero real.</p>'
  await writeFile('dist/index.html',html)
  log('checkout_verified',{amountCLP:order.amountCLP,state:result.status})
 }
}catch(e){console.error('DOSSIER_EXTERNAL_QA_FAILED '+JSON.stringify({phase,code:typeof e?.code==='string'&&/^[0-9A-Z_]{1,30}$/.test(e.code)?e.code:'CHECK_FAILED'}));process.exitCode=1}
finally{if(lock){try{await lock.query("SELECT pg_advisory_unlock(hashtextextended('dossier-external-qa-v1',0))")}catch{}lock.release()}if(pool)await pool.end()}
