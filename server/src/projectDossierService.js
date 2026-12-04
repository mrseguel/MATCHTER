import {stageDossierStatus} from './stageDossierStatus.js'
import {dossierPaymentHistory} from './dossierPaymentHistory.js'
import {dossierOffer,stageDossierOffer,dossierReceptionAt} from './dossierCatalog.js'
import {listDossierOriginals,readDossierOriginal} from './projectDossierOriginals.js'
import {AuthError} from './identityAccounts.js'
import {readDocumentGrants} from './documentEntitlements.js'
import {documentPermissions} from './documentPermissions.js'
import {buildProjectDossierRecord} from './projectDossierRecord.js'
import {readWorkflow} from './projectWorkflow.js'
import {readStageDemo} from './projectStageDemo.js'
import {mediationState} from './mediationFlow.js'
import {inspectionCaseRecord} from './inspectionService.js'
const iso=v=>v?new Date(v).toISOString():null
const fail=(status,message)=>{throw new AuthError(status,message)}
const MAX_ROWS=2000
const targetKind={agreement:'agreement',contract:'contract',notary:'contract',stages:'stage',review:'closure'}
const cleanText=v=>typeof v==='string'?v:''
const money=v=>Number(v).toLocaleString('es-CL',{style:'currency',currency:'CLP'})
async function projectContext(q,actor,id){
 const p=(await q.query(`SELECT r.id,r.sender_profile_id AS "clientProfileId",r.recipient_profile_id AS "providerProfileId",
 r.details->>'projectTitle' AS title,COALESCE(c.display_name,'Prestador') AS "providerName"
 FROM matchter.swipe_requests r LEFT JOIN matchter.swipe_cards c ON c.profile_id=r.recipient_profile_id
 WHERE r.id=$1 AND r.status='accepted' AND (r.sender_profile_id=$2 OR r.recipient_profile_id=$2)`,[id,actor.id])).rows[0]
 if(!p)fail(404,'Proyecto no disponible')
 if((p.clientProfileId===actor.id)!==(actor.role==='Cliente'))fail(403,'Perfil no autorizado')
 let grants=[]
 try{grants=await readDocumentGrants(q,id,actor.id)}
 catch(e){if(['42P01','42501'].includes(e.code))fail(503,'Los derechos documentales aún no están disponibles');throw e}
 const access=documentPermissions({actor:{profileId:actor.id},project:p,document:{id,projectId:id,type:'project-dossier',visibility:'shared'},grants})
 return {project:{...p,clientName:'Cliente'},access,grants}
}
async function stageContext(q,actor,id,ctx,selection){
 if(!selection)return {access:ctx.access,scope:null,tracking:null};
 const workflow=await readWorkflow(q,actor,id);
 if(!workflow.stagesAvailable||!workflow.contract)fail(409,'Contrato aún no formalizado');
 const tracking=await readStageDemo(q,actor,id);
 if(tracking.agreementVersion!==selection.agreementVersion||tracking.contractRevision!==selection.contractRevision||tracking.digest!==workflow.contract.digest||!tracking.stages.some(t=>t.stageNo===selection.stageNo))fail(409,'La etapa o revisión contractual cambió');
 const access=documentPermissions({actor:{profileId:actor.id},project:ctx.project,document:{id:'stage:'+selection.agreementVersion+':'+selection.contractRevision+':'+selection.stageNo,projectId:id,type:'stage-dossier',visibility:'shared',...selection},grants:ctx.grants});
 return {access,scope:selection,tracking};
}
// All reads run in the same read-only repeatable-read transaction. Missing optional
// sources are explicitly reported, not guessed. No grant or checkout is created.
export async function collectProjectDossier(q,actor,id,options={}){
 const {claimsEnabled=false,mediationEnabled=false,inspectionsEnabled=false,zipEnabled=false}=options
 const ctx=await projectContext(q,actor,id),{project}=ctx
 const {access,scope,tracking:scopedTracking}=await stageContext(q,actor,id,ctx,options.selection)
 if(!access.download)fail(403,'El expediente requiere Premium o una contratación individual activa')
 const asOf=iso((await q.query('SELECT transaction_timestamp() AS "asOf"')).rows[0].asOf)
 const shared={projectId:id,visibility:'shared'},withShared=r=>({...r,...shared})
 const agreements=(await q.query('SELECT version,data,created_at AS "createdAt",client_confirmed_at AS "clientConfirmedAt",provider_confirmed_at AS "providerConfirmedAt" FROM matchter.project_agreement_versions WHERE request_id=$1 ORDER BY version',[id])).rows.map(r=>withShared({...r,createdAt:iso(r.createdAt),clientConfirmedAt:iso(r.clientConfirmedAt),providerConfirmedAt:iso(r.providerConfirmedAt)}))
 const contracts=(await q.query('SELECT agreement_version AS "agreementVersion",revision,mode,terms,digest,created_at AS "createdAt",client_signed_at AS "clientSignedAt",provider_signed_at AS "providerSignedAt",service_fee_demo_paid_at AS "serviceFeePaidAt" FROM matchter.project_contract_demos WHERE request_id=$1 ORDER BY agreement_version,revision',[id])).rows.map(r=>withShared({agreementVersion:r.agreementVersion,revision:r.revision,mode:r.mode,paymentMode:r.terms?.paymentMode||'legacy_demo',digest:r.digest,createdAt:iso(r.createdAt),clientSignedAt:iso(r.clientSignedAt),providerSignedAt:iso(r.providerSignedAt),clauses:r.terms?.serviceFee?.version===3&&!r.serviceFeePaidAt?[]:r.terms?.clauses||[],demo:true}))
 const workflow=await readWorkflow(q,actor,id),events=(scope?[]:workflow.events||[]).map(e=>withShared({kind:targetKind[e.event?.target]||'stage',at:iso(e.createdAt),title:e.event?.title||e.body,detail:e.event?.detail||'',demo:true}))
 const stages=[]
 let paymentCoverage=false
 if(workflow.stagesAvailable){
  const tracking=scopedTracking||await readStageDemo(q,actor,id)
  let payments={}
  if(options.directStagePaymentsEnabled===true&&tracking.paymentMode==='direct'){
   const agreement=agreements.find(a=>a.version===tracking.agreementVersion)
   if(agreement){
    const args=scope?[id,scope.agreementVersion,scope.contractRevision,scope.stageNo]:[id];
    const rows=(await q.query('SELECT agreement_version AS "agreementVersion",contract_revision AS "contractRevision",stage_no AS "stageNo",event_key AS "eventKey",action,payload,recorded_at AS "at" FROM matchter.project_direct_stage_payment_events WHERE request_id=$1'+(scope?' AND agreement_version=$2 AND contract_revision=$3 AND stage_no=$4':'')+' ORDER BY event_id LIMIT 10001',args)).rows;
    const evidence=dossierPaymentHistory({agreement,revision:tracking.contractRevision,rows:rows.slice(0,10000),scope,asOf});
    for(const e of evidence.events)events.push(withShared(e));
    if(rows.length<=10000&&evidence.complete){payments=evidence.payments;paymentCoverage=true;}
   }
  }
  for(const t of tracking.stages||[]){
   if(scope&&t.stageNo!==scope.stageNo)continue;
   for(const e of t.history||[])events.push(withShared({kind:'stage',at:iso(e.at),title:({start:'Inicio de trabajos',progress:'Avance registrado',deliver:'Entrega notificada',accept:'Recepción conforme'})[e.action]||'Hito',detail:e.action==='progress'?String(e.progressPercent)+' %':'',stageNo:t.stageNo,agreementVersion:tracking.agreementVersion,contractRevision:tracking.contractRevision,demo:true}));
   for(const e of t.estimateHistory||[])events.push(withShared({kind:'stage',at:iso(e.at),title:'Avance informado por '+(e.side==='client'?'cliente':'prestador'),detail:[String(e.progressPercent)+' %',e.previousPercent!==null?'Anterior: '+e.previousPercent+' %':'',e.reason?'Motivo: '+e.reason:'',e.comment,e.attachments?.length?'Archivos: '+e.attachments.map(f=>f.filename).join(', '):''].filter(Boolean).join(' · '),stageNo:t.stageNo,agreementVersion:tracking.agreementVersion,contractRevision:tracking.contractRevision,demo:true}));
   stages.push(withShared({agreementVersion:tracking.agreementVersion,contractRevision:tracking.contractRevision,stageNo:t.stageNo,current:true,progressPercent:t.progressPercent??null,startedAt:iso(t.startedAt),deliveredAt:iso(t.deliveredAt),acceptedAt:iso(dossierReceptionAt(tracking,t)),payment:payments[t.stageNo]|| (t.releasedAt?{source:'legacy-demo',demo:true,status:'demo',amountCLP:t.amount,at:iso(t.releasedAt)}:null)}))
  }
 }
 // Include the recorded coordination revisions, not private inspector conversations.
 const coordination=scope?[]:(await q.query(`SELECT e.action,e.state,e.created_at AS "at" FROM matchter.project_coordination_events e
 JOIN matchter.swipe_messages m ON m.id=e.message_id WHERE m.request_id=$1 ORDER BY e.created_at,e.message_id,e.revision LIMIT $2`,[id,MAX_ROWS+1])).rows
 for(const e of coordination.slice(0,MAX_ROWS)){
  const state=e.state||{},quote=state.quote,scheduled=state.scheduled
  let detail=''
  if(e.action==='quote'&&quote)detail=[quote.amount!=null?money(quote.amount):'',cleanText(quote.detail)].filter(Boolean).join(' · ')
  else if(scheduled?.at)detail='Visita: '+iso(scheduled.at)
  else if(state.proposal?.at)detail='Horario propuesto: '+iso(state.proposal.at)
  events.push(withShared({kind:'coordination',at:iso(e.at),title:state.kind==='quote'?'Cotización registrada':'Coordinación de visita',detail,demo:true}))
 }
 // Shared messages in this exact match only. Structured requests are represented by a
 // readable label, not by internal JSON. Limit is explicit in coverage.
 const stageMessagesEnabled=options.stageMessagesEnabled===true;
 const communications=scope&&!stageMessagesEnabled?[]:(await q.query('SELECT body,created_at AS "at",sender_profile_id AS "senderId",(SELECT e.body FROM matchter.swipe_message_edits e WHERE e.message_id=swipe_messages.id) AS "editedBody",(SELECT e.edited_at FROM matchter.swipe_message_edits e WHERE e.message_id=swipe_messages.id) AS "editedAt"'+(stageMessagesEnabled?',stage_no AS "stageNo",agreement_version AS "agreementVersion",contract_revision AS "contractRevision"':'')+' FROM matchter.swipe_messages WHERE request_id=$1'+(scope?' AND agreement_version=$3 AND contract_revision=$4 AND stage_no=$5':'')+' ORDER BY created_at,id LIMIT $2',scope?[id,MAX_ROWS+1,scope.agreementVersion,scope.contractRevision,scope.stageNo]:[id,MAX_ROWS+1])).rows
 for(const m of communications.slice(0,MAX_ROWS)){
  let body=cleanText(m.body)
  if(body.startsWith('MATCHTER_REQUEST_V1:')){
   try{const d=JSON.parse(body.slice('MATCHTER_REQUEST_V1:'.length));body=(d.kind==='quote'?'Solicitud de cotización':'Solicitud de visita')+(d.note?' · '+cleanText(d.note):'')+(d.date?' · '+cleanText(d.date):'')+(d.time?' '+cleanText(d.time):'')}
   catch{body='Solicitud estructurada no legible'}
  }
  events.push(withShared({kind:'communication',at:iso(m.at),title:m.senderId===project.clientProfileId?'Cliente · Mensaje':'Prestador · Mensaje',detail:body,demo:false,stageNo:m.stageNo??null,agreementVersion:m.agreementVersion??null,contractRevision:m.contractRevision??null}))
  if(m.editedAt&&typeof m.editedBody==='string')events.push(withShared({kind:'communication',at:iso(m.editedAt),title:'Corrección de mensaje (se conserva el original)',detail:cleanText(m.editedBody),demo:false,stageNo:m.stageNo??null,agreementVersion:m.agreementVersion??null,contractRevision:m.contractRevision??null}))
 }
 const cases=[]
 let claimCount=0,caseHistoryComplete=true
 if(claimsEnabled){
  const rows=(await q.query('SELECT id,stage_no AS "stageNo",agreement_version AS "agreementVersion",contract_revision AS "contractRevision",data,created_at AS "createdAt" FROM matchter.stage_claims WHERE request_id=$1'+(scope?' AND agreement_version=$3 AND contract_revision=$4 AND stage_no=$5':'')+' ORDER BY created_at,id LIMIT $2',scope?[id,101,scope.agreementVersion,scope.contractRevision,scope.stageNo]:[id,101])).rows
  claimCount=rows.length
  for(const row of rows.slice(0,100)){
   const data=row.data||{},history=mediationEnabled?(await q.query('SELECT id,data,recorded_at AS "at" FROM matchter.stage_claim_events WHERE claim_id=$1 ORDER BY seq LIMIT $2',[row.id,MAX_ROWS+1])).rows:[]
   if(history.length>MAX_ROWS)caseHistoryComplete=false
   // Existing mediation events are shared between parties; no private notes or account IDs.
   const state=mediationEnabled&&history.length<=MAX_ROWS?mediationState(history.map(e=>({id:e.id,...e.data}))):null
   for(const e of history.slice(0,MAX_ROWS)){
    const d=e.data||{}
    if(!['comment','review','invite','join','decline','propose','accept','reject','decision_decline','close','inspection','inspection_observation','inspection_propose','inspection_accept','inspection_decline','inspection_close'].includes(d.action))continue
    events.push(withShared({kind:'mediation',at:iso(e.at),title:'Caso '+row.id+' · '+d.action,detail:cleanText(d.text),demo:true,stageNo:row.stageNo,agreementVersion:row.agreementVersion,contractRevision:row.contractRevision}))
   }
   const inspection=inspectionsEnabled?await inspectionCaseRecord(q,row.id):null
   const report=inspection?.report
   const technicalReport=report?[cleanText(report.findings),cleanText(report.limitations),...(report.items||[]).map(i=>cleanText(i.description)+' · '+money(i.amountCLP)),report.estimateCLP!=null?'Estimación: '+money(report.estimateCLP):''].filter(Boolean).join('\n'):''
   cases.push(withShared({id:row.id,stageNo:row.stageNo,agreementVersion:row.agreementVersion,contractRevision:row.contractRevision,createdAt:iso(row.createdAt),status:state?.status||'Estado no verificado',description:cleanText(data.description),requestedResolution:cleanText(data.requestedResolution),resolution:state?.status==='closed_with_agreement'?cleanText(state.proposal?.text):'',technicalReport,demo:true}))
  }
 }
 const confirmed=agreements.filter(a=>a.clientConfirmedAt&&a.providerConfirmedAt).at(-1)
 project.title=confirmed?.data?.title||project.title||'Proyecto MATCHTER'
 // Legacy release simulations are never counted as actual closure or payment.
 project.closureConfirmed=workflow.complete===true&&stages.length>0&&stages.every(s=>s.acceptedAt)
 const originals=(zipEnabled||options.stageEvidenceEnabled===true)?await listDossierOriginals(q,id,{...options,...(!zipEnabled?{claimsEnabled:false,inspectionsEnabled:false,directStagePaymentsEnabled:false}:{}),stageScope:scope}):{files:[],truncated:false,available:false}
 for(const f of originals.files){if(!f.id.startsWith('stage-'))continue;events.push(withShared({kind:'stage',at:f.createdAt,title:'Evidencia adjuntada · '+(f.uploaderId===project.clientProfileId?'Cliente':'Prestador'),detail:f.filename+(f.description?' · '+f.description:''),stageNo:f.stageNo,agreementVersion:f.agreementVersion,contractRevision:f.contractRevision,demo:true}));}
 const fileIndex=originals.files.map(({uploaderId,...f})=>({...f,...(uploaderId?{author:uploaderId===project.clientProfileId?'Cliente':'Prestador'}:{})}))
 return buildProjectDossierRecord({project,access,asOf,scope,agreements,contracts,events,stages,cases,files:fileIndex,coverage:{contracts:true,coordination:!scope&&coordination.length<=MAX_ROWS,milestones:true,stages:workflow.stagesAvailable===true,payments:paymentCoverage,claims:claimsEnabled&&claimCount<=100,mediation:mediationEnabled&&claimCount<=100&&caseHistoryComplete,inspection:inspectionsEnabled&&claimCount<=100,communications:(!scope||stageMessagesEnabled)&&communications.length<=MAX_ROWS,attachments:originals.available&&!originals.truncated&&options.claimEvidenceEnabled===true&&options.inspectionFilesEnabled===true&&options.directStagePaymentsEnabled===true&&options.stageEvidenceEnabled===true,stageEvidence:options.stageEvidenceEnabled===true&&!originals.truncated,closure:project.closureConfirmed}})
}
export async function readProjectDossier(db,actor,id,options){
 const tx=await db.connect()
 try{
  await tx.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  const result=await collectProjectDossier(tx,actor,id,options)
  await tx.query('COMMIT')
  return result
 }catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}
 finally{tx.release()}
}
export async function readProjectDossierAccess(db,actor,id){
 try{const {access}=await projectContext(db,actor,id);return access}
 catch(e){if(e.status===503)return {view:false,download:false,print:false};throw e}
}

export async function readProjectDossierFile(db,actor,id,fileId,options={}){
 if(options.zipEnabled!==true)fail(404,'Originales aún no disponibles')
 const tx=await db.connect()
 try{
  await tx.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  const ctx=await projectContext(tx,actor,id),{access,scope}=await stageContext(tx,actor,id,ctx,options.selection)
  if(!access.download)fail(403,'No tienes derecho de descarga del expediente')
  const file=await readDossierOriginal(tx,id,fileId,{...options,stageScope:scope})
  if(!file)fail(404,'Archivo no disponible')
  await tx.query('COMMIT');return file
 }catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}
 finally{tx.release()}
}

export async function readDossierOffers(db,actor,id,{zipEnabled=false,reservationEnabled=false}={}){
 const tx=await db.connect()
 try{
  await tx.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  const {project,grants,access}=await projectContext(tx,actor,id)
  const workflow=await readWorkflow(tx,actor,id)
  if(!workflow.stagesAvailable||!workflow.contract||!workflow.agreement){await tx.query('COMMIT');return {available:false,reason:'Disponible después de formalizar el contrato.'}}
  const tracking=await readStageDemo(tx,actor,id)
  if(tracking.agreementVersion!==workflow.contract.agreementVersion||tracking.contractRevision!==workflow.contract.revision||tracking.digest!==workflow.contract.digest)fail(409,'El contrato cambió')
  const stages=tracking.stages||[],acceptedStages=stages.filter(s=>!!dossierReceptionAt(tracking,s)).map(s=>s.stageNo)
  const snapshot={id,stageCount:stages.length,agreementVersion:tracking.agreementVersion,contractRevision:tracking.contractRevision,acceptedStages,formal:true,final:tracking.complete===true&&acceptedStages.length===stages.length}
  const permission=stageNo=>documentPermissions({actor:{profileId:actor.id},project,document:{id:'stage:'+snapshot.agreementVersion+':'+snapshot.contractRevision+':'+stageNo,projectId:id,type:'stage-dossier',visibility:'shared',agreementVersion:snapshot.agreementVersion,contractRevision:snapshot.contractRevision,stageNo},grants})
  const result={available:true,demo:workflow.demo===true,checkoutEnabled:false,reservationEnabled,asOf:iso((await tx.query('SELECT transaction_timestamp() AS "asOf"')).rows[0].asOf),stageCount:snapshot.stageCount,acceptedStages,final:snapshot.final,agreementVersion:snapshot.agreementVersion,contractRevision:snapshot.contractRevision,full:{...dossierOffer({project:snapshot}),reservationEnabled,download:access.download===true,zipEnabled:access.download===true&&zipEnabled},stages:stages.map(s=>stageDossierOffer({project:snapshot,stage:s,status:stageDossierStatus({...s,acceptedAt:dossierReceptionAt(tracking,s)}),download:(snapshot.stageCount===1?access:permission(s.stageNo)).download===true,zipEnabled,reservationEnabled})),premium:grants.some(g=>g.kind==='premium'&&g.scopeId===id&&g.profileId===actor.id&&g.status==='active'&&g.verified===true)}
  await tx.query('COMMIT');return result
 }catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}
}
