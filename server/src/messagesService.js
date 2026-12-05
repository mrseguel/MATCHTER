import {readQaReputations} from './qaReputation.js'
import {projectNotificationsEnabled,listProjectNotifications,markProjectNotifications} from './projectNotifications.js'
import {guardT11Write,withT11GuardedWrite} from './t11WriteGuards.js'
import {reserveDossierTestOrder,cancelDossierTestOrder,listDossierTestOrders,selectDossierTestMethod} from './dossierTestOrders.js'
import {listStageEvidence,addStageEvidence,readStageEvidenceFile} from './stageEvidenceService.js'
import {validateStageMessageScope,sameStageMessageScope,stageMessageMatchesContract} from './stageMessageScope.js'
import {contractContext} from './projectContractDemo.js'
import {stageReady} from './projectStageDemo.js'
import {parseDossierStageQuery} from './dossierStageScope.js'
import {readDirectStagePayments,changeDirectStagePayment,readDirectStageReceipt} from './directStagePaymentService.js'
import {readMyProjects} from './myProjectsService.js'
import {readProjectDossier,readProjectDossierAccess,readProjectDossierFile,readDossierOffers} from './projectDossierService.js'
import {readWalletReceipt} from './walletReceipt.js'
import {readWalletHistory} from './walletHistory.js'
import {readCoordination,changeCoordination,coordinationContext,coordinationView,chileTime} from './projectCoordination.js'
import {readReviewDemo,changeReviewDemo} from './projectReviewDemo.js'
import {readWorkflow} from './projectWorkflow.js'
import {listStageClaims,submitStageClaim} from './stageClaimsService.js'
import {readStageDemo,changeStageDemo,refreshDueProjectContinuity} from './projectStageDemo.js'
import {readContractDemo,changeContractDemo} from './projectContractDemo.js'
import {readProjectAgreement,changeProjectAgreement} from './projectAgreement.js'
import {AuthError,PROFILE_ROLES} from './identityAccounts.js'
import {MEDIA_PREFIX,mediaMessage} from './swipeMediaService.js'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
function id(v){if(typeof v!=='string'||!uuid.test(v))throw new AuthError(400,'Identificador no válido');return v}
const requestPrefix='MATCHTER_REQUEST_V1:'
const requestTitles={quote:'Solicitud de cotización',visit:'Solicitud de visita técnica'}
function structuredRequest(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['kind','note','date','time'].includes(k))||!Object.hasOwn(requestTitles,value.kind))throw new AuthError(400,'Solicitud no válida')
 const note=value.note??'',date=value.date??'',time=value.time??''
 if(typeof note!=='string'||note.length>800||typeof date!=='string'||typeof time!=='string')throw new AuthError(400,'Datos de solicitud no válidos')
 if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T00:00:00Z'))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date))throw new AuthError(400,'Fecha no válida')
 if(time&&(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!date))throw new AuthError(400,'Hora no válida o sin fecha')
 if(value.kind==='quote'&&(date||time))throw new AuthError(400,'La cotización no admite fecha de visita')
 return {kind:value.kind,note:note.trim(),date,time}
}
function readMessage(row){
 const media=mediaMessage(row);if(media)return media
 if(typeof row.body==='string'&&row.body.startsWith(requestPrefix)){
  try{const request=structuredRequest(JSON.parse(row.body.slice(requestPrefix.length)));return {...row,body:requestTitles[request.kind],kind:request.kind,request}}catch{}
 }
 return {...row,kind:'text'}
}
export function validateMessage(body){
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['role','requestId','clientMessageId','body','request','stage'].includes(k)))throw new AuthError(400,'Mensaje no válido')
 const ids={requestId:id(body.requestId),clientMessageId:id(body.clientMessageId)}
 const stage=validateStageMessageScope(body.stage)
 if(body.request!==undefined){
  if(body.body!==undefined||stage)throw new AuthError(400,'Las solicitudes iniciales no se vinculan a etapas')
  const request=structuredRequest(body.request)
  const encoded=requestPrefix+JSON.stringify(request)
  if(encoded.length>3000)throw new AuthError(400,'Solicitud demasiado extensa')
  return {...ids,body:encoded,request}
 }
 const message=typeof body.body==='string'?body.body.trim():''
 if(!message||message.length>3000||(message.startsWith(requestPrefix)||message.startsWith(MEDIA_PREFIX)))throw new AuthError(400,'Escribe un mensaje válido de 1 a 3000 caracteres')
 return {...ids,body:message,...(stage?{stage}:{})}
}
const cols='m.id,m.body,m.created_at AS "createdAt",(m.sender_profile_id=$2) AS me'
export function createMessagesService({db,verifyIdentity,paymentModeForNewContract,claimsEnabled=false,walletEnabled=false,dossierEnabled=false,mediationEnabled=false,inspectionsEnabled=false,zipEnabled=false,claimEvidenceEnabled=false,inspectionFilesEnabled=false,myProjectsEnabled=false,directStagePaymentsEnabled=false,stageMessagesEnabled=false,stageEvidenceEnabled=false,dossierTestOrdersEnabled=false,t11GuardsEnabled=false,modalityV3Enabled=false}){
 const stageCols=',m.stage_no AS "stageNo",m.agreement_version AS "agreementVersion",m.contract_revision AS "contractRevision"';
 const messageCols=cols+(stageMessagesEnabled?stageCols:'');
 async function actor(header,expected){
  const identity=await verifyIdentity(header)
  if(!PROFILE_ROLES.includes(expected))throw new AuthError(400,'Perfil no válido')
  const a=(await db.query('SELECT p.id,p.role FROM matchter.accounts a JOIN matchter.account_active_profiles s ON s.account_id=a.id JOIN matchter.account_profiles p ON p.account_id=a.id AND p.role=s.role WHERE a.auth_issuer=$1 AND a.auth_subject=$2',[identity.issuer,identity.subject])).rows[0]
  if(!a)throw new AuthError(404,'Completa tu perfil')
  if(a.role!==expected)throw new AuthError(409,'El perfil activo cambió. Actualiza la página.')
  return a
 }
 async function match(a,requestId){
  const rid=id(requestId)
  const r=(await db.query("SELECT id FROM matchter.swipe_requests WHERE id=$1 AND status='accepted' AND (sender_profile_id=$2 OR recipient_profile_id=$2)",[rid,a.id])).rows[0]
  if(!r)throw new AuthError(404,'Conversación no disponible')
  return rid
 }
 return Object.freeze({
  async qaReputation(header,query){const a=await actor(header,query.role);const result=await readQaReputations(db,a,[a.id]);return {reputation:result.get(a.id)||null}},
  async projectNotifications(header,query){if(!projectNotificationsEnabled())throw new AuthError(404,'Notificaciones aún no disponibles');const a=await actor(header,query.role);await refreshDueProjectContinuity(db,a,{t11GuardsEnabled});return listProjectNotifications(db,a)},
  async readProjectNotifications(header,body){if(!projectNotificationsEnabled())throw new AuthError(404,'Notificaciones aún no disponibles');return markProjectNotifications(db,await actor(header,body?.role),body?.ids)},
  async myProjects(header,query){if(!myProjectsEnabled)throw new AuthError(404,'Mis proyectos aún no disponible');const a=await actor(header,query.role);return readMyProjects(db,a,query,{dossierEnabled,zipEnabled,modalityV3Enabled})},
  async walletReceipt(header,query){if(!walletEnabled)throw new AuthError(404,'Wallet aún no disponible');return readWalletReceipt(db,await actor(header,query.role),query.movementId)},
  async wallet(header,query){if(!walletEnabled)throw new AuthError(404,'Wallet aún no disponible');return readWalletHistory(db,await actor(header,query.role))},
  async coordination(header,query){const a=await actor(header,query.role);return readCoordination(db,a,id(query.requestId))},
  async changeCoordination(header,body){const a=await actor(header,body?.role);id(body.messageId);return changeCoordination(db,a,id(body.requestId),body,{t11GuardsEnabled})},
  async review(header,query){const a=await actor(header,query.role);return readReviewDemo(db,a,id(query.requestId))},
  async changeReview(header,body){const a=await actor(header,body?.role);return changeReviewDemo(db,a,id(body.requestId),body,{t11GuardsEnabled})},
  async workflow(header,query){const a=await actor(header,query.role),rid=id(query.requestId);const result=await readWorkflow(db,a,rid,{modalityV3Enabled});if(directStagePaymentsEnabled&&result.stagesAvailable&&result.contract?.paymentMode==='direct'){const payments=await readDirectStagePayments(db,a,rid);if(payments.agreementVersion===result.contract.agreementVersion&&payments.contractRevision===result.contract.revision&&payments.digest===result.contract.digest){result.events=[...result.events,...payments.cards].sort((x,y)=>x.createdAt.localeCompare(y.createdAt)||x.id.localeCompare(y.id));result.directStagePaymentsAvailable=true}}return {...result,...(claimsEnabled?{claimsAvailable:true}:{}),...(inspectionsEnabled?{inspectionsAvailable:true}:{}),...(stageMessagesEnabled&&result.stagesAvailable?{stageMessagesAvailable:true}:{}),...(stageEvidenceEnabled&&result.stagesAvailable?{stageEvidenceAvailable:true}:{}),...(dossierEnabled?{dossierAccess:{...await readProjectDossierAccess(db,a,rid),zipEnabled}}:{})}},
  async dossierOffers(header,query){if(!dossierEnabled)throw new AuthError(404,'Expedientes aún no disponibles');const a=await actor(header,query.role);return readDossierOffers(db,a,id(query.requestId),{zipEnabled,reservationEnabled:dossierTestOrdersEnabled})},
  async dossierTestOrders(header,query){if(!dossierEnabled||!dossierTestOrdersEnabled)throw new AuthError(404,'Órdenes de prueba no disponibles');return listDossierTestOrders(db,await actor(header,query.role),id(query.requestId))},
  async reserveDossierTestOrder(header,body){if(!dossierEnabled||!dossierTestOrdersEnabled)throw new AuthError(404,'Órdenes de prueba no disponibles');return reserveDossierTestOrder(db,await actor(header,body?.role),id(body.requestId),body)},
  async selectDossierTestMethod(header,body){if(!dossierEnabled||!dossierTestOrdersEnabled)throw new AuthError(404,'Órdenes de prueba no disponibles');return selectDossierTestMethod(db,await actor(header,body?.role),id(body.requestId),body)},
  async cancelDossierTestOrder(header,body){if(!dossierEnabled||!dossierTestOrdersEnabled)throw new AuthError(404,'Órdenes de prueba no disponibles');return cancelDossierTestOrder(db,await actor(header,body?.role),id(body.requestId),body)},
  async dossier(header,query){if(!dossierEnabled)throw new AuthError(404,'Expediente aún no disponible');const a=await actor(header,query.role);return readProjectDossier(db,a,id(query.requestId),{claimsEnabled,mediationEnabled,inspectionsEnabled,zipEnabled,claimEvidenceEnabled,inspectionFilesEnabled,directStagePaymentsEnabled,stageMessagesEnabled,stageEvidenceEnabled,selection:parseDossierStageQuery(query)})},
  async dossierFile(header,query){if(!dossierEnabled||!zipEnabled)throw new AuthError(404,'Originales aún no disponibles');const a=await actor(header,query.role);return readProjectDossierFile(db,a,id(query.requestId),query.fileId,{claimsEnabled,inspectionsEnabled,zipEnabled,claimEvidenceEnabled,inspectionFilesEnabled,directStagePaymentsEnabled,stageMessagesEnabled,stageEvidenceEnabled,selection:parseDossierStageQuery(query)})},
  async claims(header,query){if(!claimsEnabled)throw new AuthError(404,'Reclamos aún no disponibles');const a=await actor(header,query.role);return listStageClaims(db,a,id(query.requestId))},
  async submitClaim(header,body){if(!claimsEnabled)throw new AuthError(404,'Reclamos aún no disponibles');const a=await actor(header,body?.role);return submitStageClaim(db,a,id(body.requestId),body)},
  async stageEvidence(header,query){if(!stageEvidenceEnabled)throw new AuthError(404,'Evidencias aún no disponibles');return listStageEvidence(db,await actor(header,query.role),id(query.requestId))},
  async addStageEvidence(header,body){if(!stageEvidenceEnabled)throw new AuthError(404,'Evidencias aún no disponibles');return addStageEvidence(db,await actor(header,body?.role),id(body.requestId),body,{t11GuardsEnabled})},
  async stageEvidenceFile(header,query){if(!stageEvidenceEnabled)throw new AuthError(404,'Evidencias aún no disponibles');return readStageEvidenceFile(db,await actor(header,query.role),id(query.requestId),id(query.evidenceId))},
  async directStagePayments(header,query){if(!directStagePaymentsEnabled)throw new AuthError(404,'Registro de pagos aún no disponible');const a=await actor(header,query.role);return readDirectStagePayments(db,a,id(query.requestId))},
  async changeDirectStagePayment(header,body){if(!directStagePaymentsEnabled)throw new AuthError(404,'Registro de pagos aún no disponible');const a=await actor(header,body?.role);return changeDirectStagePayment(db,a,id(body.requestId),body,{t11GuardsEnabled})},
  async directStageReceipt(header,query){if(!directStagePaymentsEnabled)throw new AuthError(404,'Comprobantes aún no disponibles');const a=await actor(header,query.role);return readDirectStageReceipt(db,a,id(query.requestId),query.receiptId)},
  async stages(header,query){const a=await actor(header,query.role);return readStageDemo(db,a,id(query.requestId))},
  async changeStage(header,body){const a=await actor(header,body?.role);return changeStageDemo(db,a,id(body.requestId),body,{t11GuardsEnabled})},
  async contract(header,query){const a=await actor(header,query.role);return readContractDemo(db,a,id(query.requestId),{paymentModeForNewContract,modalityV3Enabled})},
  async changeContract(header,body){const a=await actor(header,body?.role);return changeContractDemo(db,a,id(body.requestId),body,{paymentModeForNewContract,t11GuardsEnabled,modalityV3Enabled})},
  async agreement(header,query){const a=await actor(header,query.role);return readProjectAgreement(db,a,id(query.requestId))},
  async changeAgreement(header,body){const a=await actor(header,body?.role);return changeProjectAgreement(db,a,id(body.requestId),body,{t11GuardsEnabled})},
  async list(header,role){const a=await actor(header,role)
   const rows=(await db.query(`SELECT r.id,r.details->>'projectTitle' AS project,
     CASE WHEN r.sender_profile_id=$1 THEN COALESCE(c.display_name,'Proveedor') ELSE 'Cliente' END AS "peerName",
     CASE WHEN r.sender_profile_id=$1 THEN p.role ELSE 'Cliente' END AS "peerRole",
     lm.body AS "lastMessage",lm.created_at AS "lastAt"
    FROM matchter.swipe_requests r JOIN matchter.account_profiles p ON p.id=r.recipient_profile_id
    LEFT JOIN matchter.swipe_cards c ON c.profile_id=r.recipient_profile_id
    LEFT JOIN LATERAL (SELECT body,created_at FROM matchter.swipe_messages WHERE request_id=r.id ORDER BY created_at DESC,id DESC LIMIT 1) lm ON true
    WHERE r.status='accepted' AND (r.sender_profile_id=$1 OR r.recipient_profile_id=$1)
    ORDER BY COALESCE(lm.created_at,r.responded_at) DESC,r.id LIMIT 100`,[a.id])).rows
   return {threads:rows.map(row=>({...row,lastMessage:row.lastMessage==null?row.lastMessage:readMessage({body:row.lastMessage}).body}))}
  },
  async history(header,query){const a=await actor(header,query.role),rid=await match(a,query.requestId)
   let before=null
   if(query.before!==undefined&&query.before!==''){before=id(query.before);const cursor=(await db.query('SELECT id FROM matchter.swipe_messages WHERE id=$1 AND request_id=$2',[before,rid])).rows[0];if(!cursor)throw new AuthError(404,'Mensaje no disponible')}
   const rows=(await db.query('SELECT '+messageCols+' FROM matchter.swipe_messages m WHERE m.request_id=$1 AND ($3::uuid IS NULL OR (m.created_at,m.id)<(SELECT created_at,id FROM matchter.swipe_messages WHERE request_id=$1 AND id=$3)) ORDER BY m.created_at DESC,m.id DESC LIMIT 101',[rid,a.id,before])).rows
   const more=rows.length>100,items=rows.slice(0,100).reverse()
   if(query.receipts==='1'){
    const own=items.filter(m=>m.me).map(m=>m.id)
    if(own.length){
     const states=(await db.query('SELECT f.message_id AS id,f.delivered_at AS "deliveredAt",CASE WHEN COALESCE(own.read_enabled,true) AND COALESCE(peer.read_enabled,true) THEN f.read_at ELSE NULL END AS "readAt" FROM matchter.swipe_message_receipts f JOIN matchter.swipe_messages m ON m.id=f.message_id JOIN matchter.swipe_requests r ON r.id=m.request_id LEFT JOIN matchter.swipe_chat_privacy own ON own.profile_id=$2 LEFT JOIN matchter.swipe_chat_privacy peer ON peer.profile_id=CASE WHEN r.sender_profile_id=$2 THEN r.recipient_profile_id ELSE r.sender_profile_id END WHERE m.request_id=$1 AND m.sender_profile_id=$2 AND m.id=ANY($3::uuid[])',[rid,a.id,own])).rows
     const byId=new Map(states.map(r=>[r.id,r]))
     for(const m of items)if(m.me){const r=byId.get(m.id);m.receipt=r?.readAt?'read':r?.deliveredAt?'delivered':'sent'}
    }
   }
   if(query.receipts==='1'&&items.length){
    const edits=(await db.query('SELECT e.message_id AS id,e.body,e.edited_at AS "editedAt" FROM matchter.swipe_message_edits e JOIN matchter.swipe_messages m ON m.id=e.message_id WHERE m.request_id=$1 AND m.id=ANY($2::uuid[])',[rid,items.map(m=>m.id)])).rows
    const byId=new Map(edits.map(e=>[e.id,e]))
    for(const m of items){const e=byId.get(m.id);if(e){m.originalBody=m.body;m.body=e.body;m.editedAt=e.editedAt}}
   }
   return {messages:items.map(readMessage),hasMore:more}
  },
  async chatPrivacy(header,query){const a=await actor(header,query.role);const row=(await db.query('SELECT read_enabled AS enabled FROM matchter.swipe_chat_privacy WHERE profile_id=$1',[a.id])).rows[0];return {enabled:row?.enabled!==false}},
  async changeChatPrivacy(header,body){const a=await actor(header,body?.role);if(Object.keys(body).some(k=>!['role','enabled'].includes(k))||typeof body.enabled!=='boolean')throw new AuthError(400,'Configuración no válida');await db.query('INSERT INTO matchter.swipe_chat_privacy(profile_id,read_enabled) VALUES($1,$2) ON CONFLICT(profile_id) DO UPDATE SET read_enabled=EXCLUDED.read_enabled',[a.id,body.enabled]);return {enabled:body.enabled}},
  async reportChat(header,body){
   const a=await actor(header,body?.role)
   if(Object.keys(body).some(k=>!['role','requestId','messageId','reason','details','requestedAction'].includes(k)))throw new AuthError(400,'Denuncia no válida')
   const rid=await match(a,body.requestId),mid=body.messageId==null?null:id(body.messageId)
   const reasons=['harassment','threats','verbal_abuse','discrimination','sexual_harassment','fraud','privacy','spam','inappropriate_content','other']
   const actions=['warning','block','formal_channel','account_review','record_only','review','other']
   const details=typeof body.details==='string'?body.details.trim():''
   if(!reasons.includes(body.reason)||!actions.includes(body.requestedAction)||details.length>2000||((body.reason==='other'||body.requestedAction==='other')&&!details))throw new AuthError(400,'Selecciona el motivo, la medida solicitada y agrega detalles si corresponde')
   const row=(await db.query(`INSERT INTO matchter.swipe_chat_reports(request_id,reporter_profile_id,message_id,reason,details,requested_action)
    SELECT r.id,$2,$3::uuid,$4,$5,$6 FROM matchter.swipe_requests r WHERE r.id=$1 AND r.status='accepted' AND (r.sender_profile_id=$2 OR r.recipient_profile_id=$2)
     AND ($3::uuid IS NULL OR EXISTS(SELECT 1 FROM matchter.swipe_messages m WHERE m.id=$3 AND m.request_id=r.id AND m.sender_profile_id<>$2))
    RETURNING id,created_at AS "createdAt"`,[rid,a.id,mid,body.reason,details,body.requestedAction])).rows[0]
   if(!row)throw new AuthError(404,'Mensaje o conversación no disponible')
   return {report:row}
  },
  async editMessage(header,body){
   const a=await actor(header,body?.role)
   if(Object.keys(body).some(k=>!['role','requestId','messageId','body'].includes(k)))throw new AuthError(400,'Edición no válida')
   const rid=await match(a,body.requestId),mid=id(body.messageId),value=typeof body.body==='string'?body.body.trim():''
   if(!value||value.length>3000||value.startsWith(requestPrefix)||value.startsWith(MEDIA_PREFIX))throw new AuthError(400,'Escribe un mensaje válido')
   const row=await withT11GuardedWrite(db,a,rid,t11GuardsEnabled,{communication:true},async q=>(await q.query(`INSERT INTO matchter.swipe_message_edits(message_id,body)
    SELECT m.id,$4 FROM matchter.swipe_messages m JOIN matchter.swipe_requests r ON r.id=m.request_id
    WHERE m.id=$3 AND m.request_id=$1 AND m.sender_profile_id=$2 AND r.status='accepted'
     AND (r.sender_profile_id=$2 OR r.recipient_profile_id=$2)
     AND m.created_at>=now()-interval '5 minutes' AND m.body NOT LIKE 'MATCHTER_REQUEST_V1:%' AND m.body NOT LIKE 'MATCHTER_MEDIA_V1:%' AND m.body<>$4
    ON CONFLICT(message_id) DO NOTHING RETURNING message_id AS id,body,edited_at AS "editedAt"`,[rid,a.id,mid,value])).rows[0])
   if(!row)throw new AuthError(409,'Solo puedes editar un mensaje de texto propio una vez, dentro de los primeros cinco minutos.')
   return {edit:row}
  },
  async receipts(header,body){
   const a=await actor(header,body?.role)
   if(!body||Object.keys(body).some(k=>!['role','requestId','delivered','read'].includes(k)))throw new AuthError(400,'Confirmación no válida')
   const list=v=>{if(!Array.isArray(v)||v.length>100)throw new AuthError(400,'Confirmación no válida');return [...new Set(v.map(id))]}
   const delivered=list(body.delivered),read=list(body.read),ids=[...new Set([...delivered,...read])]
   if(ids.length>100)throw new AuthError(400,'Demasiados mensajes')
   const rid=await match(a,body.requestId)
   if(ids.length)await withT11GuardedWrite(db,a,rid,t11GuardsEnabled,{communication:true},q=>q.query(`INSERT INTO matchter.swipe_message_receipts AS receipt(message_id,delivered_at,read_at)
    SELECT m.id,now(),CASE WHEN m.id=ANY($4::uuid[]) AND COALESCE(own.read_enabled,true) AND COALESCE(peer.read_enabled,true) THEN now() ELSE NULL END
    FROM matchter.swipe_messages m JOIN matchter.swipe_requests r ON r.id=m.request_id
    LEFT JOIN matchter.swipe_chat_privacy own ON own.profile_id=$2 LEFT JOIN matchter.swipe_chat_privacy peer ON peer.profile_id=m.sender_profile_id
    WHERE m.request_id=$1 AND m.sender_profile_id<>$2 AND m.id=ANY($3::uuid[]) AND r.status='accepted'
    AND (r.sender_profile_id=$2 OR r.recipient_profile_id=$2)
    ON CONFLICT(message_id) DO UPDATE SET read_at=COALESCE(receipt.read_at,EXCLUDED.read_at)
    WHERE receipt.read_at IS NULL AND EXCLUDED.read_at IS NOT NULL`,[rid,a.id,ids,read]))
   return {ok:true}
  },
  async send(header,body){const a=await actor(header,body?.role),d=validateMessage(body),rid=await match(a,d.requestId)
   if(d.request?.kind==='quote'&&a.role!=='Cliente')throw new AuthError(403,'Solo el cliente puede solicitar una cotización')
   if(d.stage&&!stageMessagesEnabled)throw new AuthError(404,'Mensajes por etapa aún no disponibles')
   const write=async(q)=>{
   const row=d.stage?(await q.query(`INSERT INTO matchter.swipe_messages(request_id,sender_profile_id,client_message_id,body,agreement_version,contract_revision,stage_no)
    SELECT r.id,$2,$3,$4,$5,$6,$7 FROM matchter.swipe_requests r WHERE r.id=$1 AND r.status='accepted' AND (r.sender_profile_id=$2 OR r.recipient_profile_id=$2)
    ON CONFLICT(request_id,sender_profile_id,client_message_id) DO NOTHING RETURNING id,body,created_at AS "createdAt",true AS me,agreement_version AS "agreementVersion",contract_revision AS "contractRevision",stage_no AS "stageNo"`,[rid,a.id,d.clientMessageId,d.body,d.stage.agreementVersion,d.stage.contractRevision,d.stage.stageNo])).rows[0]:(await q.query(`INSERT INTO matchter.swipe_messages(request_id,sender_profile_id,client_message_id,body)
    SELECT r.id,$2,$3,$4 FROM matchter.swipe_requests r WHERE r.id=$1 AND r.status='accepted' AND (r.sender_profile_id=$2 OR r.recipient_profile_id=$2)
    ON CONFLICT(request_id,sender_profile_id,client_message_id) DO NOTHING RETURNING id,body,created_at AS "createdAt",true AS me`,[rid,a.id,d.clientMessageId,d.body])).rows[0]
   if(row)return {message:readMessage(row)}
   const saved=(await q.query('SELECT '+messageCols+' FROM matchter.swipe_messages m WHERE request_id=$1 AND sender_profile_id=$2 AND client_message_id=$3',[rid,a.id,d.clientMessageId])).rows[0]
   if(!saved)throw new AuthError(404,'Conversación no disponible')
   if(saved.body!==d.body||!sameStageMessageScope(saved,d.stage))throw new AuthError(409,'El identificador corresponde a otro mensaje')
   return {message:readMessage(saved)}
   }
   if(d.stage){const tx=await db.connect();try{await tx.query('BEGIN');await guardT11Write(tx,a,rid,t11GuardsEnabled,{communication:true,tracking:true});const {agreement,current}=await contractContext(tx,a,rid,true);if(!stageReady(current)||!stageMessageMatchesContract(d.stage,agreement,current))throw new AuthError(409,'La etapa o el contrato cambiaron');const result=await write(tx);await tx.query('COMMIT');return result}catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}}
   if(!d.request)return withT11GuardedWrite(db,a,rid,t11GuardsEnabled,{communication:true},write)
   const tx=await db.connect()
   try{
    await tx.query('BEGIN')
    await guardT11Write(tx,a,rid,t11GuardsEnabled,{communication:true,tracking:true})
    const ctx=await coordinationContext(tx,a,rid,true)
    const saved=(await tx.query('SELECT '+messageCols+' FROM matchter.swipe_messages m WHERE request_id=$1 AND sender_profile_id=$2 AND client_message_id=$3',[rid,a.id,d.clientMessageId])).rows[0]
    if(saved){if(saved.body!==d.body||!sameStageMessageScope(saved,d.stage))throw new AuthError(409,'El identificador corresponde a otro mensaje');await tx.query('COMMIT');return {message:readMessage(saved)}}
    const flags=coordinationView(ctx)
    if(d.request.kind==='quote'?!flags.canQuote:!flags.canVisit)throw new AuthError(409,'Esta solicitud ya existe o la coordinación inicial está cerrada')
    if(d.request.kind==='visit'&&d.request.date&&d.request.time&&Date.parse(chileTime(d.request.date,d.request.time))<=Date.now())throw new AuthError(400,'Selecciona una fecha de visita futura')
    const result=await write(tx);await tx.query('COMMIT');return result
   }catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}
  }
 })
}
