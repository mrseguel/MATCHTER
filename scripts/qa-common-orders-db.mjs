// End-to-end HTTP QA, exclusively on an empty local PostgreSQL service in CI.
import assert from 'node:assert/strict'
import {randomUUID,createHash,createHmac} from 'node:crypto'
import {request} from 'node:http'
// Native fetch rewrites Host; use the actual HTTP client to exercise the host/origin gate.
function fetch(url,options={}){return new Promise((resolve,reject)=>{
 const req=request(url,{method:options.method||'GET',headers:options.headers||{}},res=>{
  let body='';res.setEncoding('utf8');res.on('data',chunk=>body+=chunk);res.on('end',()=>resolve({status:res.statusCode,json:async()=>JSON.parse(body)}));res.on('error',reject)
 });req.on('error',reject);req.setTimeout(15000,()=>req.destroy(Error('QA HTTP timeout')));req.end(options.body)
})}
import {readFile,readdir} from 'node:fs/promises'
import express from 'express'
import pg from 'pg'
import {generateKeyPair,SignJWT} from 'jose'
import {createSandboxNotificationInbox} from '../server/src/sandboxNotificationInbox.js'
import {createSandboxProviderTransport} from '../server/src/sandboxProviderTransport.js'
import {createSandboxPaymentWorker} from '../server/src/sandboxPaymentWorker.js'
import {createSandboxReconciliation} from '../server/src/sandboxPaymentReconciliation.js'
import {createSandboxPaymentAttempts} from '../server/src/sandboxPaymentAttempts.js'
import {createSandboxPaymentLab} from '../server/src/sandboxPaymentLab.js'
import {createSandboxCheckoutRouter,createSandboxCheckoutService} from '../server/src/sandboxAuthenticatedCheckout.js'
import {buildProjectDocument} from '../client/src/features/auth/projectDocumentPdf.js'
import {dossierQuote} from '../server/src/projectDocuments.js'
import {buildWalletReceipt} from '../client/src/features/auth/walletReceiptPdf.js'
import {verifyOrdersSelector} from './qa-orders-selector.mjs'
import {evaluateSandboxFees,makeSandboxFeeScope} from '../server/src/unifiedSandboxFees.js'
import {createAuthRouter} from '../server/src/authPreviewRoutes.js'
import {createIdentityVerifier,createAccountService} from '../server/src/identityAccounts.js'
import {createProfilesService} from '../server/src/accountProfiles.js'
import {createSwipeService} from '../server/src/swipeService.js'
import {createCommonJourneyFeeProjection} from './qa-common-journey-projection.mjs'
import {createMessagesService} from '../server/src/messagesService.js'
import {createPaymentAvailabilityService} from '../server/src/paymentAvailabilityService.js'
import {createMediationService} from '../server/src/mediationService.js'
import {createCaseNotices} from '../server/src/caseNotices.js'
import {createInspectorAdministration} from '../server/src/caseAdministration.js'
import {createInspectionService} from '../server/src/inspectionService.js'
const {Pool}=pg
if(process.env.MATCHTER_EPHEMERAL_QA!=='true'||process.env.CI!=='true')throw Error('Only isolated CI database allowed')
const admin=new Pool({host:'127.0.0.1',port:5432,database:'matchter_qa',user:'postgres',password:'qa_local_only'})
let db,server
const issuer='https://qa.invalid',roles=['Cliente','Maestro o contratista','Profesional','Profesional','Profesional']
const names=['client','provider','inspector','alternative','mediator']
const origin='https://qa.invalid'
let checks=0
try{
 const existing=await admin.query("SELECT to_regnamespace('matchter') AS schema")
 assert.equal(existing.rows[0].schema,null,'Must be a fresh database')
 await admin.query("CREATE ROLE matchter_auth_app LOGIN PASSWORD 'qa_app_local_only'; CREATE SCHEMA matchter; GRANT USAGE ON SCHEMA matchter TO matchter_auth_app; CREATE TABLE matchter.accounts(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),auth_issuer text NOT NULL,auth_subject text NOT NULL,role text NOT NULL CHECK(role IN ('Cliente','Maestro o contratista','Profesional','Empresa')),UNIQUE(auth_issuer,auth_subject)); GRANT SELECT(id,auth_issuer,auth_subject,role),INSERT(auth_issuer,auth_subject,role) ON matchter.accounts TO matchter_auth_app")
 for(const file of (await readdir('server/db')).filter(n=>/^0(0[3-9]|1[0-8])_.*\.sql$/.test(n)).sort())await admin.query(await readFile('server/db/'+file,'utf8'))
 await admin.query(await readFile('docs/migrations/019-025_fresh_qa.sql','utf8'))
 await admin.query(await readFile('docs/migrations/026_case_completion.draft.sql','utf8'))
 await admin.query(await readFile('docs/migrations/027_sandbox_payment_attempts.draft.sql','utf8'))
 await admin.query(await readFile('docs/migrations/028_sandbox_payment_reconciliation.draft.sql','utf8'))
 await admin.query(await readFile('docs/migrations/029_sandbox_notification_inbox.draft.sql','utf8'))
 await admin.query(await readFile('docs/migrations/030_sandbox_orders_inbox.draft.sql','utf8'))
 db=new Pool({host:'127.0.0.1',port:5432,database:'matchter_qa',user:'matchter_auth_app',password:'qa_app_local_only'})
 const {privateKey,publicKey}=await generateKeyPair('EdDSA')
 const verifyIdentity=createIdentityVerifier({issuer,audience:issuer,jwksUrl:issuer+'/.well-known/jwks.json',algorithms:['EdDSA']},publicKey)
 const paymentAvailability=createPaymentAvailabilityService({db,verifyIdentity})
 const service={caseNotices:createCaseNotices({db,verifyIdentity}),inspectorAdmin:createInspectorAdministration({db,verifyIdentity}),...createAccountService({db,verifyIdentity}),profiles:createProfilesService({db,verifyIdentity}),swipe:createSwipeService({db,verifyIdentity}),paymentAvailability,messages:createMessagesService({db,verifyIdentity,paymentModeForNewContract:paymentAvailability.modeForNewContract,claimsEnabled:true,walletEnabled:true}),mediation:createMediationService({db,verifyIdentity,inspectionsEnabled:true,evidenceEnabled:true}),inspections:createInspectionService({db,verifyIdentity,attachmentsEnabled:true})}
 const app=express();app.use(express.json({limit:'1mb'}));app.use('/api/auth-preview',createAuthRouter({MATCHTER_AUTH_TEST_ORIGIN:origin,MATCHTER_NEON_AUTH_URL:'https://qa.neon.tech/auth',MATCHTER_STAGE_CLAIMS_ENABLED:'true',MATCHTER_MEDIATION_ENABLED:'true',MATCHTER_INSPECTIONS_ENABLED:'true',MATCHTER_INSPECTION_ATTACHMENTS_ENABLED:'true',MATCHTER_CASE_COMPLETION_ENABLED:'true',MATCHTER_WALLET_HISTORY_ENABLED:'true'},{service}))
 server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve))
 const base='http://127.0.0.1:'+server.address().port+'/api/auth-preview'
 const actors={}
 for(let i=0;i<names.length;i++)actors[names[i]]={role:roles[i],token:await new SignJWT({emailVerified:true}).setProtectedHeader({alg:'EdDSA'}).setIssuer(issuer).setAudience(issuer).setSubject(names[i]).setIssuedAt().setExpirationTime('10m').sign(privateKey)}
 async function call(who,path,body,expected=200,query={}){
  const a=actors[who],url=base+path+'?'+new URLSearchParams({role:a.role,...query})
  const response=await fetch(url,{method:body?'POST':'GET',headers:{host:'qa.invalid',authorization:'Bearer '+a.token,...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify({role:a.role,...body})}:{})})
  const value=await response.json()
  assert.equal(response.status,expected,who+' '+path+': '+JSON.stringify(value).slice(0,300));checks++
  return value
 }
 for(const n of names){
  const a=actors[n],account=await call(n,'/onboard',{})
  const profiles=await call(n,'/profiles')
  a.accountId=account.id;a.profileId=profiles.profiles.find(p=>p.role===a.role).id
 }
 await admin.query('INSERT INTO matchter.mediation_administrators(account_id) VALUES($1)',[actors.mediator.accountId])
 await admin.query('INSERT INTO matchter.inspector_administrators(account_id) VALUES($1)',[actors.mediator.accountId])
 await admin.query('INSERT INTO matchter.payment_administrators(account_id) VALUES($1)',[actors.mediator.accountId])
 for(const n of ['inspector','alternative'])await admin.query('INSERT INTO matchter.inspector_registry(profile_id,display_name,specialty,service_area,enabled,verified_at) VALUES($1,$2,$3,$4,true,now())',[actors[n].profileId,'QA '+n,'Inspección','Temuco prueba'])
 await call('client','/admin/payments',null,403)
 const policy=await call('mediator','/admin/payments')
 assert.equal(policy.verifiedCustody,false);assert.equal(policy.availability,'direct-only')
 await call('mediator','/admin/payments',{availability:'both',revision:policy.revision,role:undefined},409)
 // No SQL shortcut to an accepted Match: use the existing authenticated API.
 const card={displayName:'Prestador QA',city:'Temuco',specialty:'Carpintería',bio:'Perfil ficticio de integración',workMode:'Independiente'}
 await call('provider','/swipe/publish',{card})
 const cards=await call('client','/swipe/cards',null,200,{city:'Temuco',search:'Carpintería'})
 assert.equal(cards.cards.length,1);assert.equal(cards.cards[0].id,actors.provider.profileId)
 await call('client','/swipe/favorite',{targetId:actors.provider.profileId,saved:true})
 assert.equal((await call('client','/swipe/favorites')).cards.length,1)
 const details={projectTitle:'Obra QA',description:'Remodelación ficticia para verificar el recorrido completo.',specifications:'Dos etapas de prueba',location:'Temuco',budget:100000,antecedents:'Datos privados de prueba'}
 const invitation={targetId:actors.provider.profileId,details}
 const first=await call('client','/swipe/invite',invitation)
 assert.equal(first.request.status,'pending');assert.equal(first.duplicate,false)
 const requestId=first.request.id
 const repeat=await call('client','/swipe/invite',invitation)
 assert.equal(repeat.request.id,requestId);assert.equal(repeat.duplicate,true)
 assert.equal((await call('client','/messages')).threads.length,0)
 assert.equal((await call('provider','/messages')).threads.length,0)
 await call('client','/messages/send',{requestId,clientMessageId:randomUUID(),body:'No debe enviarse antes de aceptar'},404)
 assert.equal((await call('alternative','/swipe/requests')).requests.length,0)
 await call('alternative','/swipe/respond',{requestId,decision:'accepted'},409)
 const incoming=await call('provider','/swipe/requests')
 assert.equal(incoming.requests[0].id,requestId);assert.equal(incoming.requests[0].direction,'incoming');assert.deepEqual(incoming.requests[0].details,details)
 const accepted=await call('provider','/swipe/respond',{requestId,decision:'accepted'})
 assert.equal(accepted.match.requestId,requestId)
 await call('provider','/swipe/respond',{requestId,decision:'accepted'},409)
 for(const who of ['client','provider'])assert.equal((await call(who,'/messages')).threads.filter(x=>x.id===requestId).length,1)
 await call('alternative','/messages/history',null,404,{requestId})
 const textBody={requestId,clientMessageId:randomUUID(),body:'Hola, coordinemos los trabajos de prueba.'}
 const message=await call('client','/messages/send',textBody)
 assert.equal((await call('client','/messages/send',textBody)).message.id,message.message.id)
 const peerHistory=await call('provider','/messages/history',null,200,{requestId})
 assert.equal(peerHistory.messages.length,1);assert.equal(peerHistory.messages[0].body,textBody.body);assert.equal(peerHistory.messages[0].me,false)
 const quote=await call('client','/messages/send',{requestId,clientMessageId:randomUUID(),request:{kind:'quote',note:'Cotización ficticia'}})
 await call('client','/messages/send',{requestId,clientMessageId:randomUUID(),request:{kind:'quote',note:'No duplicar'}},409)
 await call('provider','/messages/coordination',{requestId,messageId:quote.message.id,expectedRevision:0,action:'quote',amount:100000,detail:'Materiales y ejecución de dos etapas de prueba.'})
 const visitDate=new Date(Date.now()+7*86400000).toISOString().slice(0,10)
 const visit=await call('provider','/messages/send',{requestId,clientMessageId:randomUUID(),request:{kind:'visit',note:'Visita técnica ficticia',date:visitDate,time:'12:00'}})
 await call('provider','/messages/coordination',{requestId,messageId:visit.message.id,expectedRevision:0,action:'accept'},409)
 const scheduled=await call('client','/messages/coordination',{requestId,messageId:visit.message.id,expectedRevision:0,action:'accept'})
 assert.equal(scheduled.cards[visit.message.id].status,'Visita agendada')
 assert.equal(scheduled.cards[quote.message.id].quote.amount,100000)
 console.log('MATCHTER_MATCH_CHAT_COORDINATION_QA_OK')
 const data={title:'Obra de prueba',scope:'Trabajos ficticios para validar el circuito.',start:'2026-12-01',end:'2026-12-31',totalAmount:100000,stages:[['Preparación','2026-12-15',40000,40],['Terminaciones','2026-12-31',60000,60]]}
 await call('client','/messages/agreement',{requestId,action:'propose',expectedVersion:0,data})
 await call('provider','/messages/agreement',{requestId,action:'confirm',expectedVersion:1})
 const chosen=await call('client','/messages/contract',{requestId,action:'choose',agreementVersion:1,expectedRevision:0,mode:'simple'})
 const contract=chosen.contract;assert.equal(contract.terms.paymentMode,'direct')
 const signature={requestId,action:'confirm',agreementVersion:1,expectedRevision:contract.revision,digest:contract.digest,accepted:true,identityDemo:true,identityChecks:{front:true,back:true,selfie:true}}
 await call('client','/messages/contract',{...signature,identityChecks:{front:true,back:true,selfie:false}},400)
 await call('client','/messages/contract',signature);await call('provider','/messages/contract',signature)
 const scope=makeSandboxFeeScope({contractId:requestId,agreementVersion:1,contractRevision:contract.revision,digest:contract.digest,amountCLP:contract.terms.serviceFee.amount,owners:{client:actors.client.profileId,provider:actors.provider.profileId}})
 const sandboxFeeProjection=createCommonJourneyFeeProjection({db,scope,merchantId:'9876'})
 // QA fixture grants, not purchases or verified payments. Only the CI administrator writes.
 await admin.query("CREATE TABLE matchter.qa_document_grants(request_id uuid NOT NULL,agreement_version integer NOT NULL,contract_revision integer NOT NULL,digest text NOT NULL,owner_id uuid NOT NULL,stage_no integer NOT NULL CHECK(stage_no BETWEEN 0 AND 50),PRIMARY KEY(request_id,agreement_version,contract_revision,digest,owner_id,stage_no)); GRANT SELECT ON matchter.qa_document_grants TO matchter_auth_app")
 const projectDocumentGrant=async(q,g)=>(await q.query('SELECT 1 FROM matchter.qa_document_grants WHERE request_id=$1 AND agreement_version=$2 AND contract_revision=$3 AND digest=$4 AND owner_id=$5 AND stage_no=$6',[g.requestId,g.agreementVersion,g.contractRevision,g.digest,g.ownerId,g.stageNo])).rows.length===1
 service.messages=createMessagesService({db,verifyIdentity,paymentModeForNewContract:paymentAvailability.modeForNewContract,claimsEnabled:true,walletEnabled:true,sandboxFeeProjection,sandboxWalletProjection:sandboxFeeProjection,projectOverviewMode:'isolated_test',projectDocumentGrant})
 const stage={requestId,agreementVersion:1,contractRevision:contract.revision,digest:contract.digest,stageNo:1,accepted:true}
 const movementId=requestId+':1:'+contract.revision+':service_fee'
 const documentQuery={requestId,agreementVersion:1,contractRevision:contract.revision,digest:contract.digest}
 const docs=(who,kind='index',expected=200,extra={})=>call(who,'/messages/projects/documents',null,expected,{...documentQuery,kind,...extra})
 assert.deepEqual([1,2,10,11,20,21,50].map(n=>dossierQuote(n)),[4990,7990,7990,12990,12990,19990,19990])
 for(let n=1;n<=50;n++){assert.equal(dossierQuote(n),n===1?4990:n<=10?7990:n<=20?12990:19990);for(let stage=1;stage<=n;stage++)assert.equal(dossierQuote(n,stage),4990)}
 for(const args of [[0],[51],[10,11],[10,-1],[1.5],[10,1.5]])assert.throws(()=>dossierQuote(...args))
 console.log('MATCHTER_DOSSIER_PRICING_QA_OK '+JSON.stringify({complete:[4990,7990,12990,19990],boundaries:[1,10,20,50],all50StageCounts:true,individualStageQuotes:1275,realPayment:false}))
 for(const who of ['client','provider']){
 const index=await docs(who);assert.equal(index.contract.downloadAllowed,true);assert.ok(index.dossier.every(d=>!d.downloadAllowed&&!d.availableForPurchase))
 const signed=await docs(who,'contract');const raw=Buffer.from(buildProjectDocument(signed)).toString('latin1');assert.ok(raw.startsWith('%PDF-')&&raw.includes('SIN VALIDEZ LEGAL')&&raw.includes(contract.digest));assert.deepEqual(signed.contract.terms,contract.terms)
 await docs(who,'dossier',403);await docs(who,'receipt',409,{movementId})
 }
 await docs('alternative','index',404);await docs('alternative','contract',404)
 await docs('client','contract',409,{digest:'b'.repeat(64)})
 await db.query("SELECT 1 FROM matchter.qa_document_grants")
 await assert.rejects(db.query("INSERT INTO matchter.qa_document_grants VALUES($1,1,$2,$3,$4,1)",[requestId,contract.revision,contract.digest,actors.client.profileId]),e=>e.code==='42501')
 const projectOf=async who=>{const response=await call(who,'/messages/projects');assert.equal(response.demo,true);assert.equal(response.realPaymentsEnabled,false);assert.equal(response.projects.length,1);return response.projects[0]}
 assert.deepEqual((await call('alternative','/messages/projects')).projects,[])
 for(const who of ['client','provider']){const x=await projectOf(who);assert.equal(x.requestId,requestId);assert.equal(x.status,'formalizing');assert.equal(x.physicalProgress,0);assert.equal(x.feesVerified,false)}
 for(const who of ['client','provider']){
  const wallet=await call(who,'/messages/wallet');assert.equal(wallet.movements.length,1);assert.equal(wallet.movements[0].status,'pending_demo');assert.equal(wallet.movements[0].amountCLP,scope.amountCLP)
  await call(who,'/messages/wallet/receipt',null,409,{movementId})
 }
 await call('alternative','/messages/wallet/receipt',null,404,{movementId})
 await call('provider','/messages/stages',{...stage,action:'start'},409)
 assert.equal((await call('client','/messages/workflow',null,200,{requestId})).stagesAvailable,false)

 // Use the actual signed contract amount, not a hard-coded UI price.
 const amount=contract.terms.serviceFee.amount
 const merchantId='9876',applicationId='12345',secret='fixture-webhook-secret',kId='abc123def456',mId='ORDTSTFIXTURECOMMON1234567890'
 const credentials={khipu:{environment:'sandbox',merchantId,secret:'fixture-khipu',webhookSecret:secret},mercadopago:{environment:'sandbox',merchantId,secret:'fixture-mp',webhookSecret:secret,applicationId}}
 const external=new Map(),calls=[]
 const lab=createSandboxPaymentLab({mode:'isolated_test',mpProtocol:'orders_v1',db,verifyIdentity,credentials,origin,fixtureFetch:async(url,opts)=>{
  calls.push({url,method:opts.method})
  if(opts.method==='POST'){
   const payload=JSON.parse(opts.body),reference=payload.transaction_id||payload.external_reference
   assert.equal((await db.query('SELECT state FROM matchter.sandbox_payment_attempt_events WHERE attempt_id=$1 ORDER BY sequence DESC LIMIT 1',[reference])).rows[0].state,'creation_unknown')
   if(url==='https://payment-api.khipu.com/v3/payments'){
    assert.equal(payload.amount,amount)
    external.set(kId,{payment_id:kId,receiver_id:9876,transaction_id:reference,currency:'CLP',amount:String(amount),status:'pending',status_detail:'pending',out_of_date_conciliation:false})
    return Response.json({payment_id:kId,payment_url:'https://khipu.com/payment/info/'+kId})
   }
   assert.equal(url,'https://api.mercadopago.com/v1/orders');assert.equal(opts.headers['X-Idempotency-Key'],reference);assert.equal(payload.total_amount,String(amount))
   external.set(mId,{id:mId,external_reference:reference,type:'online',processing_mode:'manual',currency:'CLP',country_code:'CHL',total_amount:String(amount),total_paid_amount:'0',status:'created',status_detail:'created',created_date:new Date().toISOString(),checkout_url:'https://www.mercadopago.cl/checkout/v1/redirect?order_id='+mId,expiration_time:'P1D'})
   return Response.json({id:mId},{status:201})
  }
  assert.equal(opts.method,'GET')
  const id=url.split('/').at(-1);assert.ok(external.has(id),'Unbound external resource');return Response.json(external.get(id))
 }})
 const checkout=createSandboxCheckoutService({mode:'isolated_test',attempts:lab.attempts,worker:lab.worker})
 app.use('/api/qa-checkout',createSandboxCheckoutRouter({mode:'isolated_test',origin,service:checkout}))
 // Separate raw-body listener for signed notifications; existing app parser remains untouched.
 const notices=express();notices.use('/hook',lab.router);const receiver=notices.listen(0,'127.0.0.1')
 try{
 await new Promise(resolve=>receiver.once('listening',resolve))
 const paymentBase='http://127.0.0.1:'+server.address().port+'/api/qa-checkout'
 const req=(who,path,body)=>fetch(paymentBase+path,{method:body?'POST':'GET',headers:{host:'qa.invalid',authorization:'Bearer '+actors[who].token,...(body?{origin,'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})
 const baseAttempt={requestId,agreementVersion:1,contractRevision:contract.revision,digest:contract.digest,role:'Cliente',submissionId:randomUUID(),provider:'khipu'}
 assert.equal((await req('client','/start',{...baseAttempt,amountCLP:1})).status,400)
 assert.equal((await req('alternative','/start',{...baseAttempt,role:'Profesional'})).status,404)
 const race=await Promise.all(['khipu','mercadopago'].map(provider=>req('client','/start',{...baseAttempt,provider,submissionId:randomUUID()})))
 assert.deepEqual(race.map(r=>r.status).sort(),[200,409])
 const c=await race.find(r=>r.status===200).json()
 const other=c.provider==='khipu'?'mercadopago':'khipu'
 const pReq={...baseAttempt,role:actors.provider.role,provider:other,submissionId:randomUUID()}
 const p=await verifyOrdersSelector({actor:actors.provider,context:pReq,amount,submissionId:pReq.submissionId,provider:other,base:paymentBase,http:fetch})
 const again=await req('provider','/start',pReq);assert.equal(again.status,200);assert.equal((await again.json()).checkoutUrl,null)
 assert.equal(calls.filter(x=>x.method==='POST').length,2)
 assert.equal((await req('provider','/status?role='+encodeURIComponent(actors.provider.role)+'&attemptId='+c.attemptId)).status,404)
 const k=external.get(kId),m=external.get(mId)
 external.set(kId,{...k,status:'done',status_detail:'normal'})
 external.set(mId,{...m,status:'processed',status_detail:'accredited',total_paid_amount:String(amount),transactions:{payments:[{status:'processed',status_detail:'accredited',paid_amount:String(amount)}]}})
 const stamp=String(Date.now()),kRaw=JSON.stringify({payment_id:kId,receiver_id:9876,amount:1}),mRaw=JSON.stringify({type:'order',live_mode:false,application_id:applicationId,user_id:merchantId,action:'order.processed',data:{id:mId.toLowerCase(),amount:1}})
 const ks='t='+stamp+',s='+createHmac('sha256',secret).update(stamp+'.').update(kRaw).digest('base64')
 const mr='fixture-order-event',ms='ts='+stamp+',v1='+createHmac('sha256',secret).update('id:'+mId.toLowerCase()+';request-id:'+mr+';ts:'+stamp+';').digest('hex')
 const hook=(provider,raw,headers,query='')=>fetch('http://127.0.0.1:'+receiver.address().port+'/hook/'+provider+query,{method:'POST',headers:{host:'qa.invalid','content-type':'application/json',...headers},body:raw})
 assert.equal((await hook('mercadopago',mRaw,{'x-signature':'bad','x-request-id':mr},'?data.id='+mId.toLowerCase())).status,400)
 for(let n=0;n<2;n++){
 assert.equal((await hook('khipu',kRaw,{'x-khipu-signature':ks})).status,200)
 assert.equal((await hook('mercadopago',mRaw,{'x-signature':ms,'x-request-id':mr},'?data.id='+mId.toLowerCase())).status,200)
 }
 const one=await lab.inbox.processOne();assert.equal(one.state,'processed')
 const oneWallet=await Promise.all(['client','provider'].map(who=>call(who,'/messages/wallet')))
 assert.deepEqual(oneWallet.map(w=>w.movements[0].status).sort(),['pending_demo','recorded_demo'])
 await call('provider','/messages/stages',{...stage,action:'start'},409)
 assert.equal((await call('client','/messages/workflow',null,200,{requestId})).stagesAvailable,false)
 const second=await lab.inbox.processOne();assert.equal(second.state,'processed')
 assert.equal((await lab.inbox.processOne()).processed,false)
 const state=(await db.query("SELECT a.owner_profile_id,a.provider,a.amount_clp,a.id,c.checkout_id,o.status,o.observed_at,EXISTS(SELECT 1 FROM matchter.sandbox_notification_inbox i WHERE i.provider=c.provider AND i.merchant_id=c.merchant_id AND i.resource_id=c.checkout_id AND i.state='processed') AS notified FROM matchter.sandbox_payment_attempts a JOIN matchter.sandbox_checkout_bindings c ON c.attempt_id=a.id JOIN matchter.sandbox_payment_bindings p ON p.attempt_id=a.id AND p.provider=c.provider AND p.merchant_id=c.merchant_id AND p.payment_id=c.checkout_id JOIN LATERAL (SELECT status,observed_at FROM matchter.sandbox_payment_observations WHERE attempt_id=a.id ORDER BY sequence DESC LIMIT 1)o ON true WHERE a.request_id=$1",[requestId])).rows
 assert.equal(state.length,2);assert.ok(state.every(x=>x.status==='verified_test'&&x.notified===true))
 const observations=state.map(x=>({...scope,side:x.owner_profile_id===scope.owners.client?'client':'provider',ownerId:x.owner_profile_id,provider:x.provider,merchantId,resourceId:x.checkout_id,reference:x.id,amountCLP:x.amount_clp,currency:'CLP',environment:'sandbox',realPayment:false,status:x.status,bound:true,notified:x.notified,observedAt:new Date(x.observed_at).toISOString()}))
 assert.equal(evaluateSandboxFees(scope,observations,{mode:'isolated_test'}).bothFeesVerified,true)
 assert.equal((await db.query('SELECT count(*)::int AS n FROM matchter.sandbox_notification_inbox')).rows[0].n,2)
 assert.equal((await db.query('SELECT count(*)::int AS n FROM matchter.sandbox_payment_observations')).rows[0].n,2)
 // Wallet uses the same verified evidence, not a separate payment flag.
 const receipts={}
 for(const who of ['client','provider']){
  const wallet=await call(who,'/messages/wallet'),movement=wallet.movements[0]
  assert.equal(wallet.movements.length,1);assert.equal(movement.status,'recorded_demo');assert.equal(movement.sandboxProvider,who==='client'?c.provider:p.provider);assert.equal(movement.amountCLP,amount);assert.equal(movement.id,movementId)
  const receipt=await call(who,'/messages/wallet/receipt',null,200,{movementId});assert.equal(receipt.realPayment,false);assert.equal(receipt.taxDocument,false);assert.deepEqual(receipt.movement,movement)
  assert.deepEqual(await call(who,'/messages/wallet/receipt',null,200,{movementId}),receipt)
  const pdf=Buffer.from(buildWalletReceipt(receipt)).toString('latin1');assert.ok(pdf.startsWith('%PDF-')&&pdf.includes('NO ACREDITA UN PAGO REAL')&&pdf.includes(receipt.reference)&&pdf.includes(movement.sandboxProvider==='khipu'?'Khipu':'Mercado Pago'))
  receipts[who]=receipt.reference
 }
 assert.notEqual(receipts.client,receipts.provider)
 for(const who of ['client','provider']){assert.equal((await docs(who,'receipt',200,{movementId})).reference,receipts[who]);assert.equal((await docs(who)).receipts[0].downloadAllowed,true)}
 // Verified contract fees do not grant dossier access.
 await docs('client','dossier',403);await docs('provider','dossier',403)
 await admin.query('INSERT INTO matchter.qa_document_grants VALUES($1,1,$2,$3,$4,1)',[requestId,contract.revision,contract.digest,actors.client.profileId])
 assert.equal((await docs('client')).dossier.find(d=>d.stageNo===1).downloadAllowed,true)
 await docs('client','dossier',403,{stageNo:2});await docs('client','dossier',403)
 await docs('provider','dossier',403,{stageNo:1})
 await call('alternative','/messages/wallet/receipt',null,404,{movementId})
 // Both verified obligations unlock only direct physical tracking, not payment custody.
 const ready=await call('client','/messages/workflow',null,200,{requestId})
 assert.equal(ready.stagesAvailable,true)
 assert.equal((await projectOf('client')).status,'in_progress')
 assert.equal((await projectOf('provider')).feesVerified,true)
 assert.equal(ready.events.filter(e=>e.id.endsWith(':service-fee')||e.id.endsWith(':provider-fee')).length,2)
 await call('client','/messages/review',null,409,{requestId})
 await call('client','/messages/stages',{...stage,action:'start'},403)
 await call('provider','/messages/stages',{...stage,stageNo:2,action:'start'},409)
 await call('provider','/messages/stages',{...stage,action:'start'})
 const retry=await call('provider','/messages/stages',{...stage,action:'start'})
 assert.equal(retry.stages[0].history.length,1)
 await call('provider','/messages/stages',{...stage,action:'progress',progressPercent:50})
 for(const who of ['client','provider'])assert.equal((await projectOf(who)).physicalProgress,20)
 await call('provider','/messages/stages',{...stage,action:'progress',progressPercent:25},409)
 await call('client','/messages/stages',{...stage,action:'accept'},409)
 await call('provider','/messages/stages',{...stage,action:'deliver'})
 const firstStage=await call('client','/messages/stages',{...stage,action:'accept'})
 assert.equal(firstStage.currentStage,2);assert.equal(firstStage.financialCustody,false)
 assert.equal((await projectOf('client')).physicalProgress,40);assert.equal((await projectOf('provider')).acceptedStages,1)
 await call('provider','/messages/stages',{...stage,stageNo:2,action:'start'})
 await call('provider','/messages/stages',{...stage,stageNo:2,action:'progress',progressPercent:75})
 await call('provider','/messages/stages',{...stage,stageNo:2,action:'deliver'})
 await call('provider','/messages/stages',{...stage,stageNo:2,action:'accept'},403)
 const finished=await call('client','/messages/stages',{...stage,stageNo:2,action:'accept'})
 assert.equal(finished.complete,true);assert.equal(finished.financialCustody,false)
 for(const who of ['client','provider']){const x=await projectOf(who);assert.equal(x.status,'completed');assert.equal(x.physicalProgress,100);assert.equal(x.acceptedStages,2)}
 const stageDoc=await docs('client','dossier',200,{stageNo:1})
 assert.equal(stageDoc.stages.length,1);assert.equal(stageDoc.stages[0].stageNo,1);assert.equal(stageDoc.stages[0].history.length,4)
 assert.ok(Buffer.from(buildProjectDocument(stageDoc)).toString('latin1').includes('SIN VALIDEZ LEGAL'))
 await admin.query('INSERT INTO matchter.qa_document_grants VALUES($1,1,$2,$3,$4,0)',[requestId,contract.revision,contract.digest,actors.provider.profileId])
 const fullDoc=await docs('provider','dossier');assert.equal(fullDoc.stages.length,2);assert.equal(fullDoc.ownReceipts.length,1);assert.equal(fullDoc.ownReceipts[0].sandboxProvider,p.provider)
 await docs('client','dossier',403)
 await docs('alternative','dossier',404)
 const review={requestId,agreementVersion:1,contractRevision:contract.revision,digest:contract.digest,score:5,comment:'Calificación ficticia de cierre',expectedRevision:0}
 await call('provider','/messages/review',review,403)
 assert.equal((await call('client','/messages/review',review)).review.score,5)
 const seen=await call('provider','/messages/review',null,200,{requestId})
 assert.equal(seen.review.score,5);assert.equal(seen.review.editable,false)
 for(const who of ['client','provider']){
 const w=await call(who,'/messages/workflow',null,200,{requestId})
 assert.equal(w.complete,true);assert.equal(w.events.filter(e=>e.id.startsWith('workflow:d:')).length,8)
 assert.equal(w.events.filter(e=>e.id.startsWith('workflow:review:')).length,1)
 }
 await call('alternative','/messages/stages',null,404,{requestId})
 const noFinancialWrites=(await db.query("SELECT service_fee_demo_paid_at IS NULL AND provider_fee_demo_paid_at IS NULL AS untouched,(SELECT count(*)::int FROM matchter.project_stage_demos WHERE request_id=$1) AS protected_stages FROM matchter.project_contract_demos WHERE request_id=$1",[requestId])).rows[0]
 assert.deepEqual(noFinancialWrites,{untouched:true,protected_stages:0})
 console.log('MATCHTER_FULL_JOURNEY_QA_OK '+JSON.stringify({realMatchApi:true,privateChat:true,quote:true,visitScheduled:true,bothSignatures:true,mixedFees:true,stages:2,physicalEvents:8,review:true,financialCustody:false,realPayment:false}))
 external.set(mId,{...external.get(mId),status:'refunded',status_detail:'refunded'})
 const nextRequest='fixture-refund-event',sig='ts='+stamp+',v1='+createHmac('sha256',secret).update('id:'+mId.toLowerCase()+';request-id:'+nextRequest+';ts:'+stamp+';').digest('hex')
 assert.equal((await hook('mercadopago',mRaw,{'x-signature':sig,'x-request-id':nextRequest},'?data.id='+mId.toLowerCase())).status,200)
 assert.equal((await lab.inbox.processOne()).state,'review')
 const mpAttempt=c.provider==='mercadopago'?c:p
 assert.equal((await lab.attempts.read('Bearer '+actors[c.provider==='mercadopago'?'client':'provider'].token,{role:c.provider==='mercadopago'?'Cliente':actors.provider.role,attemptId:mpAttempt.attemptId})).reconciliationStatus,'review')
 assert.equal(calls.filter(x=>x.method==='POST').length,2)
 const reviewed=c.provider==='mercadopago'?'client':'provider',unaffected=reviewed==='client'?'provider':'client'
 const rw=await call(reviewed,'/messages/wallet')
 assert.equal(rw.movements[0].status,'review_demo');assert.equal(rw.movements[0].recordedAt,null)
 await call(reviewed,'/messages/wallet/receipt',null,409,{movementId})
 assert.equal((await call(unaffected,'/messages/wallet')).movements[0].status,'recorded_demo')
 assert.equal((await call(unaffected,'/messages/wallet/receipt',null,200,{movementId})).reference,receipts[unaffected])
 assert.equal((await db.query('SELECT count(*)::int n FROM matchter.project_direct_stage_events WHERE request_id=$1',[requestId])).rows[0].n,8)
 for(const who of ['client','provider']){const x=await projectOf(who);assert.equal(x.status,'completed');assert.equal(x.physicalProgress,100);assert.equal(x.financialReview,true);assert.equal(x.feesVerified,false);assert.equal(x.financialCustody,false)}
 await docs(reviewed,'receipt',409,{movementId});assert.equal((await docs(unaffected,'receipt',200,{movementId})).reference,receipts[unaffected]);assert.equal((await docs(reviewed,'contract')).contract.digest,contract.digest)
 console.log('MATCHTER_PROJECT_DOCUMENTS_QA_OK '+JSON.stringify({signedContractBoth:true,contractPdf:true,ownReceipt:true,stageGrant:true,fullGrant:true,unpaidBlocked:true,thirdPartyBlocked:true,refundReceiptBlocked:true,realPayment:false}))
 console.log('MATCHTER_PROJECT_OVERVIEW_QA_OK '+JSON.stringify({privateLists:true,formalizing:true,weightedProgress:true,completionPreserved:true,financialReviewSeparate:true,realPayment:false}))
 console.log('MATCHTER_SHARED_WALLET_QA_OK '+JSON.stringify({bothPendingInitially:true,oneFeeIntermediate:true,bothReceipts:true,privateDistinctPdf:true,refundReview:true,otherReceiptUnchanged:true,physicalHistoryPreserved:true,realPayment:false}))
 console.log('MATCHTER_COMMON_ORDERS_DB_QA_OK '+JSON.stringify({signedSessions:2,approvedSelectorAuthenticated:true,concurrentReservation:true,providerPosts:2,verifiedFees:2,duplicateNotifications:false,refundReview:true,realPayment:false}))
 }finally{await new Promise(resolve=>receiver.close(resolve))}
}finally{if(server)await new Promise(resolve=>server.close(resolve));if(db)await db.end();await admin.end()}
