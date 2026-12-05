import express from 'express'
import pg from 'pg'
import {createCaseNotices} from './caseNotices.js'
import {createInspectorAdministration} from './caseAdministration.js'
import {createInspectionService} from './inspectionService.js'
import {createMediationService} from './mediationService.js'
import {createPaymentAvailabilityService} from './paymentAvailabilityService.js'
import {createMessagesService} from './messagesService.js'
import {createSwipeMediaService} from './swipeMediaService.js'
import {createSwipeService} from './swipeService.js'
import {createProfileDetailsService} from './profileDetails.js'
import {createProfilesService} from './accountProfiles.js'
import {createIdentityVerifier,createAccountService,AuthError} from './identityAccounts.js'

export function createAuthRouter(env=process.env, dependencies={}) {
  const router=express.Router()
  let service,pool
  // Only expose these routes on the explicitly approved protected integration alias.
  function configuredService(){
    if(service)return service
    const auth=new URL(env.MATCHTER_NEON_AUTH_URL)
    const jwks=new URL(env.MATCHTER_NEON_AUTH_JWKS_URL)
    if(auth.protocol!=='https:'||!auth.hostname.endsWith('.neon.tech')||jwks.href!==auth.href.replace(/\/$/,'')+'/.well-known/jwks.json')throw Error('Invalid Auth configuration')
    const dbUrl=new URL(env.MATCHTER_AUTH_DATABASE_URL)
    if(!['postgresql:','postgres:'].includes(dbUrl.protocol)||dbUrl.username!=='matchter_auth_app'||!dbUrl.hostname.endsWith('.neon.tech')||dbUrl.pathname!=='/neondb'||dbUrl.searchParams.get('sslmode')!=='require')throw Error('Invalid database configuration')
    for(const k of [...dbUrl.searchParams.keys()])if(['sslmode','sslcert','sslkey','sslrootcert','ssl','uselibpqcompat'].includes(k))dbUrl.searchParams.delete(k)
    pool=new pg.Pool({connectionString:dbUrl.href,ssl:{rejectUnauthorized:true},max:2,connectionTimeoutMillis:8000,idleTimeoutMillis:3000,statement_timeout:5000,application_name:'matchter-auth-preview'})
    pool.on('error',()=>console.error('Matchter auth pool error'))
    const verifyIdentity=createIdentityVerifier({issuer:auth.origin,audience:auth.origin,jwksUrl:jwks.href,algorithms:['EdDSA']})
    const paymentAvailability=env.MATCHTER_PAYMENT_POLICY_ENABLED==='true'?createPaymentAvailabilityService({db:pool,verifyIdentity}):null
    const mediation=env.MATCHTER_STAGE_CLAIMS_ENABLED==='true'&&env.MATCHTER_MEDIATION_ENABLED==='true'?createMediationService({db:pool,verifyIdentity,inspectionsEnabled:env.MATCHTER_INSPECTIONS_ENABLED==='true',evidenceEnabled:env.MATCHTER_CASE_COMPLETION_ENABLED==='true'}):null
    const inspections=mediation&&env.MATCHTER_INSPECTIONS_ENABLED==='true'?createInspectionService({db:pool,verifyIdentity,attachmentsEnabled:env.MATCHTER_INSPECTION_ATTACHMENTS_ENABLED==='true'}):null
    const caseCompletion=!!mediation&&!!inspections&&env.MATCHTER_CASE_COMPLETION_ENABLED==='true'
    service={caseNotices:caseCompletion?createCaseNotices({db:pool,verifyIdentity}):null,inspectorAdmin:caseCompletion?createInspectorAdministration({db:pool,verifyIdentity}):null,mediation,inspections,...createAccountService({db:pool,verifyIdentity}),profiles:createProfilesService({db:pool,verifyIdentity}),details:createProfileDetailsService({db:pool,verifyIdentity}),swipe:createSwipeService({db:pool,verifyIdentity}),swipeMedia:createSwipeMediaService({db:pool,verifyIdentity,t11GuardsEnabled:env.MATCHTER_T11_QA_GUARDS==='true'}),paymentAvailability,messages:createMessagesService({db:pool,verifyIdentity,modalityV3Enabled:env.MATCHTER_CLIENT_MODALITY_V3_QA_ENABLED==='true',t11GuardsEnabled:env.MATCHTER_T11_QA_GUARDS==='true',paymentModeForNewContract:paymentAvailability?.modeForNewContract,claimsEnabled:env.MATCHTER_STAGE_CLAIMS_ENABLED==='true',walletEnabled:env.MATCHTER_WALLET_HISTORY_ENABLED==='true',dossierEnabled:env.MATCHTER_PROJECT_DOSSIER_ENABLED==='true',mediationEnabled:!!mediation,inspectionsEnabled:!!inspections,zipEnabled:env.MATCHTER_PROJECT_DOSSIER_ZIP_ENABLED==='true',claimEvidenceEnabled:!!mediation&&env.MATCHTER_CASE_COMPLETION_ENABLED==='true',inspectionFilesEnabled:!!inspections&&env.MATCHTER_INSPECTION_ATTACHMENTS_ENABLED==='true',myProjectsEnabled:env.MATCHTER_MY_PROJECTS_ENABLED==='true',directStagePaymentsEnabled:env.MATCHTER_DIRECT_STAGE_PAYMENTS_QA_ENABLED==='true',stageMessagesEnabled:env.MATCHTER_STAGE_MESSAGES_QA_ENABLED==='true',stageEvidenceEnabled:env.MATCHTER_STAGE_EVIDENCE_QA_ENABLED==='true',dossierTestOrdersEnabled:env.MATCHTER_DOSSIER_TEST_ORDERS_ENABLED==='true'})}
    return service
  }
  router.use((req,res,next)=>{
    res.set('Cache-Control','no-store')
    const origin=env.MATCHTER_AUTH_TEST_ORIGIN
    if(!origin||req.get('host')!==new URL(origin).host)return res.status(404).json({message:'No disponible'})
    if(req.method==='POST'&&req.get('origin')!==origin)return res.status(403).json({message:'Origen no autorizado'})
    next()
  })
  router.get('/config',async(_req,res)=>{
    // Expose only a non-sensitive readiness flag for the beta deployment check.
    const modalityV3Enabled=env.MATCHTER_CLIENT_MODALITY_V3_QA_ENABLED==='true';
    let modalityV3Ready=false,dualStageProgressReady=false,projectNotificationsReady=false;
    if(modalityV3Enabled&&!dependencies.service){
      try{
        configuredService();
        const q=await pool.query("SELECT COALESCE(has_column_privilege(current_user,to_regclass('matchter.project_premium_interest_demos'),'request_id','SELECT'),false) AND COALESCE(has_column_privilege(current_user,to_regclass('matchter.project_premium_interest_demos'),'request_id','INSERT'),false) AND EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid=to_regclass('matchter.project_contract_demos') AND conname='contract_demo_service_fee_paid_check' AND pg_get_constraintdef(oid) LIKE '%service_fee_demo_paid_at >= client_signed_at%' AND pg_get_constraintdef(oid) LIKE '%service_fee_demo_paid_at >= provider_signed_at%') AS ready");
        modalityV3Ready=q.rows[0]?.ready===true;
        const tracking=await pool.query("SELECT bool_and(COALESCE(has_table_privilege(current_user,to_regclass(rel),'SELECT'),false) AND COALESCE(has_table_privilege(current_user,to_regclass(rel),'INSERT'),false)) AS ready FROM unnest(ARRAY['matchter.project_direct_stage_events','matchter.project_stage_progress_entries','matchter.project_stage_evidence']) AS rel");
        dualStageProgressReady=tracking.rows[0]?.ready===true&&env.MATCHTER_STAGE_EVIDENCE_QA_ENABLED==='true';
      }catch{console.error('Matchter modality readiness check failed')}
    }
    if(env.MATCHTER_PROJECT_NOTIFICATIONS_QA_ENABLED==='true'&&!dependencies.service){try{configuredService();const ready=await pool.query("SELECT bool_and(COALESCE(has_table_privilege(current_user,to_regclass(rel),'SELECT'),false)) AND COALESCE(has_column_privilege(current_user,to_regclass('matchter.project_notification_reads'),'notice_id','INSERT'),false) AND COALESCE(has_column_privilege(current_user,to_regclass('matchter.project_notification_reads'),'profile_id','INSERT'),false) AS ready FROM unnest(ARRAY['matchter.swipe_requests','matchter.swipe_messages','matchter.project_direct_stage_events','matchter.project_stage_progress_entries','matchter.project_continuity_notices','matchter.project_continuity_responses','matchter.project_documentary_closures','matchter.project_notification_reads']) AS rel");projectNotificationsReady=ready.rows[0]?.ready===true;}catch{console.error('Matchter notification readiness check failed')}}
    if(!env.MATCHTER_NEON_AUTH_URL)return res.status(503).json({message:'Autenticación no configurada'})
    return res.json({authUrl:env.MATCHTER_NEON_AUTH_URL,projectNotificationsEnabled:env.MATCHTER_PROJECT_NOTIFICATIONS_QA_ENABLED==='true'&&projectNotificationsReady,projectNotificationsReady,modalityV3Enabled,modalityV3Ready,dualStageProgressReady,myProjectsEnabled:env.MATCHTER_MY_PROJECTS_ENABLED==='true',walletHistoryEnabled:env.MATCHTER_WALLET_HISTORY_ENABLED==='true',stageClaimsEnabled:env.MATCHTER_STAGE_CLAIMS_ENABLED==='true',mediationEnabled:env.MATCHTER_STAGE_CLAIMS_ENABLED==='true'&&env.MATCHTER_MEDIATION_ENABLED==='true',inspectionsEnabled:env.MATCHTER_STAGE_CLAIMS_ENABLED==='true'&&env.MATCHTER_MEDIATION_ENABLED==='true'&&env.MATCHTER_INSPECTIONS_ENABLED==='true',caseCompletionEnabled:env.MATCHTER_STAGE_CLAIMS_ENABLED==='true'&&env.MATCHTER_MEDIATION_ENABLED==='true'&&env.MATCHTER_INSPECTIONS_ENABLED==='true'&&env.MATCHTER_CASE_COMPLETION_ENABLED==='true',inspectionAttachmentsEnabled:env.MATCHTER_STAGE_CLAIMS_ENABLED==='true'&&env.MATCHTER_MEDIATION_ENABLED==='true'&&env.MATCHTER_INSPECTIONS_ENABLED==='true'&&env.MATCHTER_INSPECTION_ATTACHMENTS_ENABLED==='true'})
  })
  const handle=fn=>async(req,res)=>{
    if(!/^Bearer [A-Za-z0-9._-]{20,8192}$/.test(req.get('authorization')||''))return res.status(401).json({message:'Identidad no autenticada'})
    try{const svc=dependencies.service||configuredService();return res.json(await fn(svc,req))}
    catch(error){if(error instanceof AuthError)return res.status(error.status).json({message:error.message});console.error('Matchter auth request failed');return res.status(503).json({message:'Autenticación temporalmente no disponible'})}
  }
  const paymentAdmin=s=>{if(!s.paymentAvailability)throw new AuthError(404,'Configuración no disponible');return s.paymentAvailability}
  const mediation=s=>{if(!s.mediation)throw new AuthError(404,'Mediación aún no disponible');return s.mediation}
  const inspections=s=>{if(!s.inspections)throw new AuthError(404,'Inspecciones aún no disponibles');return s.inspections}
  const completion=(s,key)=>{if(!s[key])throw new AuthError(404,'Módulo aún no disponible');return s[key]}
  router.get('/messages/case-notices',handle((s,r)=>completion(s,'caseNotices').get(r.get('authorization'),r.query)))
  router.post('/messages/case-notices/read',handle((s,r)=>completion(s,'caseNotices').read(r.get('authorization'),r.body)))
  router.get('/admin/inspectors/access',handle((s,r)=>completion(s,'inspectorAdmin').access(r.get('authorization'))))
  router.get('/admin/inspectors',handle((s,r)=>completion(s,'inspectorAdmin').list(r.get('authorization'))))
  router.post('/admin/inspectors',handle((s,r)=>completion(s,'inspectorAdmin').save(r.get('authorization'),r.body)))
  router.get('/messages/mediation/evidence',handle((s,r)=>mediation(s).evidence(r.get('authorization'),r.query)))
  router.get('/messages/mediation/evidence-file',handle((s,r)=>mediation(s).evidenceFile(r.get('authorization'),r.query)))
  router.post('/messages/mediation/evidence',handle((s,r)=>mediation(s).addEvidence(r.get('authorization'),r.body)))
  router.get('/admin/mediation/evidence',handle((s,r)=>mediation(s).evidence(r.get('authorization'),r.query,true)))
  router.get('/admin/mediation/evidence-file',handle((s,r)=>mediation(s).evidenceFile(r.get('authorization'),r.query,true)))
  router.get('/messages/inspections',handle((s,r)=>inspections(s).caseView(r.get('authorization'),r.query)))
  router.post('/messages/inspections/select',handle((s,r)=>inspections(s).select(r.get('authorization'),r.body)))
  router.get('/messages/inspections/inbox',handle((s,r)=>inspections(s).inbox(r.get('authorization'),r.query)))
  router.get('/messages/inspections/attachments',handle((s,r)=>inspections(s).attachments(r.get('authorization'),r.query)))
  router.get('/messages/inspections/attachment',handle((s,r)=>inspections(s).attachment(r.get('authorization'),r.query)))
  router.post('/messages/inspections/attachments',handle((s,r)=>inspections(s).addAttachment(r.get('authorization'),r.body)))
  router.get('/admin/mediation/inspection-attachments',handle((s,r)=>inspections(s).attachments(r.get('authorization'),r.query,true)))
  router.get('/admin/mediation/inspection-attachment',handle((s,r)=>inspections(s).attachment(r.get('authorization'),r.query,true)))
  router.get('/messages/inspections/conversation',handle((s,r)=>inspections(s).conversation(r.get('authorization'),r.query)))
  router.post('/messages/inspections/change',handle((s,r)=>inspections(s).change(r.get('authorization'),r.body)))
  router.get('/admin/mediation/access',handle((s,r)=>mediation(s).access(r.get('authorization'))))
  router.get('/admin/mediation',handle((s,r)=>mediation(s).queue(r.get('authorization'))))
  router.get('/admin/mediation/export',handle((s,r)=>mediation(s).exportCase(r.get('authorization'),r.query,true)))
  router.get('/messages/mediation/export',handle((s,r)=>mediation(s).exportCase(r.get('authorization'),r.query)))
  router.get('/admin/mediation/case',handle((s,r)=>mediation(s).get(r.get('authorization'),r.query,true)))
  router.post('/admin/mediation/case',handle((s,r)=>mediation(s).change(r.get('authorization'),r.body,true)))
  router.get('/messages/mediation',handle((s,r)=>mediation(s).get(r.get('authorization'),r.query)))
  router.post('/messages/mediation',handle((s,r)=>mediation(s).change(r.get('authorization'),r.body)))
  router.get('/admin/payments/access',handle((s,r)=>paymentAdmin(s).access(r.get('authorization'))))
  router.get('/admin/payments',handle((s,r)=>paymentAdmin(s).get(r.get('authorization'))))
  router.post('/admin/payments',handle((s,r)=>paymentAdmin(s).save(r.get('authorization'),r.body)))
  router.get('/me',handle((svc,req)=>svc.me(req.get('authorization'))))
  router.post('/onboard',handle((svc,req)=>svc.onboard(req.get('authorization'),req.body)))
  router.get('/profiles',handle((svc,req)=>svc.profiles.list(req.get('authorization'))))
  router.post('/profiles/switch',handle((svc,req)=>svc.profiles.switch(req.get('authorization'),req.body)))
  router.get('/profiles/details',handle((svc,req)=>svc.details.get(req.get('authorization'),req.query.role)))
  router.post('/profiles/details',handle((svc,req)=>svc.details.save(req.get('authorization'),req.body)))
  router.get('/swipe/public-projects',handle((s,r)=>s.swipe.publicProjects(r.get('authorization'),r.query.role)))
  router.post('/swipe/public-projects',handle((s,r)=>s.swipe.publishProject(r.get('authorization'),r.body)))
  router.post('/swipe/select-project',handle((s,r)=>s.swipe.selectProject(r.get('authorization'),r.body)))
  router.post('/swipe/edit-project',handle((s,r)=>s.swipe.editProject(r.get('authorization'),r.body)))
  router.post('/swipe/close-project',handle((s,r)=>s.swipe.closeProject(r.get('authorization'),r.body)))
  router.get('/swipe/project-cards',handle((s,r)=>s.swipe.projectCards(r.get('authorization'),r.query)))
  router.get('/swipe/project-favorites',handle((s,r)=>s.swipe.projectCards(r.get('authorization'),r.query,true)))
  router.post('/swipe/project-favorite',handle((s,r)=>s.swipe.projectFavorite(r.get('authorization'),r.body)))
  router.post('/swipe/project-interest',handle((s,r)=>s.swipe.projectInterest(r.get('authorization'),r.body)))
  router.post('/swipe/project-invite',handle((s,r)=>s.swipe.projectInvite(r.get('authorization'),r.body)))
  router.get('/swipe/cards',handle((s,r)=>s.swipe.browse(r.get('authorization'),r.query)))
  router.get('/swipe/availability',handle((s,r)=>s.swipe.availability(r.get('authorization'),r.query.role)))
  router.post('/swipe/availability',handle((s,r)=>s.swipe.setAvailability(r.get('authorization'),r.body)))
  router.get('/swipe/coverage',handle((s,r)=>s.swipe.coverage(r.get('authorization'),r.query.role)))
  router.post('/swipe/coverage',handle((s,r)=>s.swipe.setCoverage(r.get('authorization'),r.body)))
  router.get('/swipe/project-reference',handle((s,r)=>s.swipeMedia.projectReference(r.get('authorization'),r.query)))
  router.get('/swipe/main-photo',handle((s,r)=>s.swipeMedia.photo(r.get('authorization'),r.query)))
  router.post('/swipe/main-photo',handle((s,r)=>s.swipeMedia.savePhoto(r.get('authorization'),r.body)))
  router.get('/swipe/own',handle((s,r)=>s.swipe.own(r.get('authorization'),r.query.role)))
  router.post('/swipe/publish',handle((s,r)=>s.swipe.publish(r.get('authorization'),r.body)))
  router.post('/swipe/hide',handle((s,r)=>s.swipe.hide(r.get('authorization'),r.body)))
  router.get('/swipe/favorites',handle((s,r)=>s.swipe.favorites(r.get('authorization'),r.query.role)))
  router.post('/swipe/favorite',handle((s,r)=>s.swipe.favorite(r.get('authorization'),r.body)))
  router.get('/swipe/requests',handle((s,r)=>s.swipe.requests(r.get('authorization'),r.query.role)))
  router.post('/swipe/invite',handle((s,r)=>s.swipe.invite(r.get('authorization'),r.body)))
  router.post('/swipe/respond',handle((s,r)=>s.swipe.respond(r.get('authorization'),r.body)))
  router.get('/messages',handle((s,r)=>s.messages.list(r.get('authorization'),r.query.role)))
  router.get('/messages/wallet/receipt',handle((s,r)=>s.messages.walletReceipt(r.get('authorization'),r.query)))
  router.get('/messages/wallet',handle((s,r)=>s.messages.wallet(r.get('authorization'),r.query)))
  router.get('/messages/media',handle((s,r)=>s.swipeMedia.file(r.get('authorization'),r.query)))
  router.post('/messages/media',handle((s,r)=>s.swipeMedia.send(r.get('authorization'),r.body)))
  router.get('/messages/chat-privacy',handle((s,r)=>s.messages.chatPrivacy(r.get('authorization'),r.query)))
  router.post('/messages/chat-privacy',handle((s,r)=>s.messages.changeChatPrivacy(r.get('authorization'),r.body)))
  router.post('/messages/report',handle((s,r)=>s.messages.reportChat(r.get('authorization'),r.body)))
  router.post('/messages/edit',handle((s,r)=>s.messages.editMessage(r.get('authorization'),r.body)))
  router.post('/messages/receipts',handle((s,r)=>s.messages.receipts(r.get('authorization'),r.body)))
  router.get('/messages/history',handle((s,r)=>s.messages.history(r.get('authorization'),r.query)))
  router.post('/messages/send',handle((s,r)=>s.messages.send(r.get('authorization'),r.body)))
  router.get('/messages/agreement',handle((s,r)=>s.messages.agreement(r.get('authorization'),r.query)))
  router.post('/messages/agreement',handle((s,r)=>s.messages.changeAgreement(r.get('authorization'),r.body)))
  router.get('/messages/contract',handle((s,r)=>s.messages.contract(r.get('authorization'),r.query)))
  router.post('/messages/contract',handle((s,r)=>s.messages.changeContract(r.get('authorization'),r.body)))
  router.get('/messages/claims',handle((s,r)=>s.messages.claims(r.get('authorization'),r.query)))
  router.post('/messages/claims',handle((s,r)=>s.messages.submitClaim(r.get('authorization'),r.body)))
  router.get('/messages/stage-evidence',handle((s,r)=>s.messages.stageEvidence(r.get('authorization'),r.query)))
  router.post('/messages/stage-evidence',handle((s,r)=>s.messages.addStageEvidence(r.get('authorization'),r.body)))
  router.get('/messages/stage-evidence/file',handle((s,r)=>s.messages.stageEvidenceFile(r.get('authorization'),r.query)))
  router.get('/messages/direct-stage-payments',handle((s,r)=>s.messages.directStagePayments(r.get('authorization'),r.query)))
  router.post('/messages/direct-stage-payments',handle((s,r)=>s.messages.changeDirectStagePayment(r.get('authorization'),r.body)))
  router.get('/messages/direct-stage-payments/receipt',handle((s,r)=>s.messages.directStageReceipt(r.get('authorization'),r.query)))
  router.get('/messages/project-notifications',handle((s,r)=>s.messages.projectNotifications(r.get('authorization'),r.query)))
  router.post('/messages/project-notifications/read',handle((s,r)=>s.messages.readProjectNotifications(r.get('authorization'),r.body)))
  router.get('/messages/stages',handle((s,r)=>s.messages.stages(r.get('authorization'),r.query)))
  router.post('/messages/stages',handle((s,r)=>s.messages.changeStage(r.get('authorization'),r.body)))
  router.get('/messages/qa-reputation',handle((s,r)=>s.messages.qaReputation(r.get('authorization'),r.query)))
  router.get('/messages/review',handle((s,r)=>s.messages.review(r.get('authorization'),r.query)))
  router.post('/messages/review',handle((s,r)=>s.messages.changeReview(r.get('authorization'),r.body)))
  router.get('/messages/workflow',handle((s,r)=>s.messages.workflow(r.get('authorization'),r.query)))
  router.get('/messages/my-projects',handle((s,r)=>s.messages.myProjects(r.get('authorization'),r.query)))
  router.get('/messages/dossier/test-orders',handle((s,r)=>s.messages.dossierTestOrders(r.get('authorization'),r.query)))
  router.post('/messages/dossier/test-orders',handle((s,r)=>s.messages.reserveDossierTestOrder(r.get('authorization'),r.body)))
  router.post('/messages/dossier/test-orders/method',handle((s,r)=>s.messages.selectDossierTestMethod(r.get('authorization'),r.body)))
  router.post('/messages/dossier/test-orders/cancel',handle((s,r)=>s.messages.cancelDossierTestOrder(r.get('authorization'),r.body)))
  router.get('/messages/dossier/offers',handle((s,r)=>s.messages.dossierOffers(r.get('authorization'),r.query)))
  router.get('/messages/dossier',handle((s,r)=>s.messages.dossier(r.get('authorization'),r.query)))
  router.get('/messages/dossier/file',handle((s,r)=>s.messages.dossierFile(r.get('authorization'),r.query)))
  router.get('/messages/coordination',handle((s,r)=>s.messages.coordination(r.get('authorization'),r.query)))
  router.post('/messages/coordination',handle((s,r)=>s.messages.changeCoordination(r.get('authorization'),r.body)))
  return router
}
