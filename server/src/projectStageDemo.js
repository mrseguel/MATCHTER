import {guardT11Write} from './t11WriteGuards.js'
import {serviceFeeReady,bilateral,deferredDeduction,clientFunded} from './serviceFeeDemo.js'
import {AuthError} from './identityAccounts.js'
import {contractContext,DEMO_NOTARY_FEE} from './projectContractDemo.js'
import {isDirectContract,readDirectStageEvents,directStageView,recordDirectStage,validateDirectStageAction} from './directStageService.js'
import {withDualProgress,appendDualProgress} from './dualStageProgress.js'
import {continuityEnabled,readContinuity,persistDueContinuity,openContinuityNotice,respondContinuityNotice} from './stageContinuityService.js'
const cols='stage_no AS "stageNo",amount,funded_at AS "fundedAt",delivered_at AS "deliveredAt",released_at AS "releasedAt"'
const fail=(status,msg)=>{throw new AuthError(status,msg)}
export function stageReady(c){return !!(serviceFeeReady(c)&&c?.clientSignedAt&&c?.providerSignedAt&&(c.mode==='simple'||c.mode==='notary'&&c.notaryAcceptedAt&&c.notaryDemoPaidAt&&c.notaryDemoFee===DEMO_NOTARY_FEE&&c.notaryDemoAuthorizedAt))}
export function validateStageAction(b){
 if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!['role','requestId','action','agreementVersion','contractRevision','digest','stageNo','accepted'].includes(k))||!['fund','deliver','release'].includes(b.action)||!Number.isSafeInteger(b.agreementVersion)||b.agreementVersion<1||!Number.isSafeInteger(b.contractRevision)||b.contractRevision<1||!Number.isInteger(b.stageNo)||b.stageNo<1||b.stageNo>50||typeof b.digest!=='string'||!/^[a-f0-9]{64}$/.test(b.digest)||b.accepted!==true)fail(400,'Acción de pago protegido de prueba no válida')
}
async function rowsFor(db,id,a,c){return (await db.query('SELECT '+cols+' FROM matchter.project_stage_demos WHERE request_id=$1 AND agreement_version=$2 AND contract_revision=$3 ORDER BY stage_no',[id,a.version,c.revision])).rows}
function state(a,c,rows){
 const stages=a.data.stages.map(([title,date,amount,physicalPercent],i)=>{const row=rows.find(r=>r.stageNo===i+1);return {stageNo:i+1,title,date,amount:Number(amount),...(physicalPercent==null?{}:{physicalPercent}),fundedAt:row?.fundedAt||null,deliveredAt:row?.deliveredAt||null,releasedAt:row?.releasedAt||null}})
 const currentStage=stages.find(s=>!s.releasedAt)?.stageNo||null
 const fee=bilateral(c)?c.terms.serviceFee:null
 const stageViews=stages.map(s=>{const deduction=c.providerFeeStageNo===s.stageNo?fee?.amount||0:0;return {...s,providerFeeDeduction:deduction,providerNetReleased:s.releasedAt?s.amount-deduction:null,pendingProviderFeeDeduction:!s.releasedAt&&s.stageNo===currentStage?deferredDeduction(c,s):0}})
 return {demo:true,serviceFee:fee?{amount:fee.amount,clientPaidAt:c.serviceFeePaidAt||null,providerMode:c.providerFeeMode,providerPaidAt:c.providerFeePaidAt||null,providerStageNo:c.providerFeeStageNo||null}:null,agreementVersion:a.version,contractRevision:c.revision,digest:c.digest,stages:stageViews,currentStage,complete:currentStage===null}
}
async function readyContext(db,actor,id,lock){const {side,agreement,current}=await contractContext(db,actor,id,lock);if(!stageReady(current))fail(409,'Primero formaliza el contrato de prueba');return {side,agreement,current}}
export async function readStageDemo(db,actor,id){
 const {agreement,current}=await readyContext(db,actor,id,false);
 if(!isDirectContract(current))return state(agreement,current,await rowsFor(db,id,agreement,current));
 const events=await readDirectStageEvents(db,id,agreement,current);
 let direct=directStageView(agreement,current,events);
 if(continuityEnabled(current)){
  const ledger=await readContinuity(db,id,agreement,current,direct.stages);
  direct={...directStageView(agreement,current,events,[...ledger.closures,...ledger.candidates]),continuity:{notices:ledger.notices,unpersistedClosures:ledger.candidates.map(x=>x.stageNo)}};
 }
 return clientFunded(current)?withDualProgress(db,id,agreement,current,direct):direct;
}
export async function changeStageDemo(db,actor,id,b,{t11GuardsEnabled=false}={}){
 const tx=await db.connect()
 try{
  await tx.query('BEGIN')
  await guardT11Write(tx,actor,id,t11GuardsEnabled,{tracking:true})
  const {side,agreement,current}=await readyContext(tx,actor,id,true)
  if(isDirectContract(current)){
   if(continuityEnabled(current)){
    if(!t11GuardsEnabled)fail(503,'Continuidad documental no disponible');
    const events=await readDirectStageEvents(tx,id,agreement,current);
    let direct=directStageView(agreement,current,events);
    const ledger=await persistDueContinuity(tx,id,agreement,current,direct);
    direct=directStageView(agreement,current,events,ledger.closures);
    const commands=['continuity-request','continuity-response','continuity-object'];
    if(commands.includes(b.action)){
     validateDirectStageAction({...b,action:'start'});
     if(b.agreementVersion!==agreement.version||b.contractRevision!==current.revision||b.digest!==current.digest)fail(409,'El contrato no coincide');
     if(!direct.stages.some(s=>s.stageNo===b.stageNo))fail(400,'La etapa no existe');
     if(b.action==='continuity-request')await openContinuityNotice(tx,actor,id,agreement,current,side,b.stageNo,direct);
     else await respondContinuityNotice(tx,actor,id,agreement,current,side,b.stageNo,b.action==='continuity-object'?'object':'respond');
    }else if(b.action==='estimate'){
     await appendDualProgress(tx,actor,id,agreement,current,side,b,{...direct,currentStage:direct.documentaryCurrentStage});
     await respondContinuityNotice(tx,actor,id,agreement,current,side,b.stageNo,'update');
    }else{
     if(b.action==='progress')fail(409,'Usa el nuevo registro de avances de ambas partes');
     const previous=direct.stages.find(s=>s.stageNo===b.stageNo);
     const result=await recordDirectStage(tx,actor,id,agreement,current,side,b,ledger.closures);
     if(b.action==='deliver'){
      await respondContinuityNotice(tx,actor,id,agreement,current,side,b.stageNo,'respond');
      if(!previous?.deliveredAt&&!previous?.documentaryClosedAt)await openContinuityNotice(tx,actor,id,agreement,current,side,b.stageNo,result);
     }else if(b.action==='accept')await respondContinuityNotice(tx,actor,id,agreement,current,side,b.stageNo,'confirm');
    }
    const result=await readStageDemo(tx,actor,id);
    await tx.query('COMMIT');return result;
   }
   let result
   if(clientFunded(current)&&b.action==='estimate'){const direct=directStageView(agreement,current,await readDirectStageEvents(tx,id,agreement,current));result=await appendDualProgress(tx,actor,id,agreement,current,side,b,direct)}
   else{if(clientFunded(current)&&b.action==='progress')fail(409,'Usa el nuevo registro de avances de ambas partes');result=await recordDirectStage(tx,actor,id,agreement,current,side,b);if(clientFunded(current))result=await withDualProgress(tx,id,agreement,current,result)}
   await tx.query('COMMIT');return result
  }
  validateStageAction(b)
  if(b.agreementVersion!==agreement.version||b.contractRevision!==current.revision||b.digest!==current.digest)fail(409,'El contrato no coincide')
  if(side!==(b.action==='deliver'?'provider':'client'))fail(403,'Acción reservada al perfil correspondiente')
  const rows=await rowsFor(tx,id,agreement,current),before=state(agreement,current,rows),s=before.stages[b.stageNo-1]
  if(!s)fail(400,'La etapa no existe en el contrato')
  const done=b.action==='fund'?s.fundedAt:b.action==='deliver'?s.deliveredAt:s.releasedAt
  if(!done){
   if(before.currentStage!==b.stageNo)fail(409,'Primero completa el hito anterior')
   const args=[id,agreement.version,current.revision,b.stageNo]
   let saved
   if(b.action==='fund')saved=(await tx.query('INSERT INTO matchter.project_stage_demos(request_id,agreement_version,contract_revision,stage_no,amount) VALUES($1,$2,$3,$4,$5) RETURNING '+cols,[...args,s.amount])).rows[0]
   else if(b.action==='deliver'){if(!s.fundedAt)fail(409,'Primero registra el depósito simulado');saved=(await tx.query('UPDATE matchter.project_stage_demos SET delivered_at=now() WHERE request_id=$1 AND agreement_version=$2 AND contract_revision=$3 AND stage_no=$4 AND delivered_at IS NULL RETURNING '+cols,args)).rows[0]}
   else{if(!s.fundedAt||!s.deliveredAt)fail(409,'Primero registra la entrega de la etapa');saved=(await tx.query('UPDATE matchter.project_stage_demos SET released_at=now() WHERE request_id=$1 AND agreement_version=$2 AND contract_revision=$3 AND stage_no=$4 AND released_at IS NULL RETURNING '+cols,args)).rows[0]}
   if(!saved)fail(409,'No se pudo registrar la acción')
   if(b.action==='release'&&deferredDeduction(current,s)>0){const receipt=(await tx.query('UPDATE matchter.project_contract_demos SET provider_fee_demo_paid_at=$4,provider_fee_demo_stage_no=$5 WHERE request_id=$1 AND agreement_version=$2 AND revision=$3 AND provider_fee_demo_mode=\'deferred\' AND provider_fee_demo_paid_at IS NULL RETURNING provider_fee_demo_paid_at AS "providerFeePaidAt",provider_fee_demo_stage_no AS "providerFeeStageNo"',[id,agreement.version,current.revision,saved.releasedAt,b.stageNo])).rows[0];if(!receipt)fail(409,'No se pudo registrar el descuento de tarifa');Object.assign(current,receipt)}
   const idx=rows.findIndex(r=>r.stageNo===b.stageNo);if(idx<0)rows.push(saved);else rows[idx]=saved
  }
  await tx.query('COMMIT');return state(agreement,current,rows)
 }catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}
}

 // Materialize expired notices when either participant consults their notification inbox.
 // Same contract lock and controversy guard as stage writes; no payment or acceptance event.
 export async function refreshDueProjectContinuity(db,actor,{t11GuardsEnabled=false}={}){
  if(!t11GuardsEnabled||process.env.MATCHTER_DOCUMENTARY_CONTINUITY_QA_ENABLED!=='true'||process.env.MATCHTER_T11_QA_GUARDS!=='true')return;
  const candidates=(await db.query(`SELECT DISTINCT n.request_id AS id FROM matchter.project_continuity_notices n
   JOIN matchter.swipe_requests r ON r.id=n.request_id
   WHERE r.status='accepted' AND $1 IN(r.sender_profile_id,r.recipient_profile_id)
   AND n.notified_at<=clock_timestamp()-interval '72 hours'
   AND NOT EXISTS(SELECT 1 FROM matchter.project_continuity_responses e WHERE e.notice_id=n.id)
   AND NOT EXISTS(SELECT 1 FROM matchter.project_documentary_closures c WHERE c.request_id=n.request_id AND c.agreement_version=n.agreement_version AND c.contract_revision=n.contract_revision AND c.stage_no=n.stage_no)
   AND NOT EXISTS(SELECT 1 FROM matchter.t11_project_pauses p WHERE p.request_id=n.request_id AND (p.ended_at IS NULL OR p.disposition='closed_by_controversy' OR p.ended_at>=n.notified_at))
   AND NOT EXISTS(SELECT 1 FROM matchter.project_direct_stage_events e WHERE e.request_id=n.request_id AND e.agreement_version=n.agreement_version AND e.contract_revision=n.contract_revision AND e.stage_no=n.stage_no AND e.action='accept')
   ORDER BY id LIMIT 20`,[actor.id])).rows;
  for(const {id} of candidates){
   const tx=await db.connect();
   try{
    await tx.query('BEGIN');
    await guardT11Write(tx,actor,id,true,{tracking:true});
    const {agreement,current}=await readyContext(tx,actor,id,true);
    if(continuityEnabled(current)){
     const events=await readDirectStageEvents(tx,id,agreement,current);
     await persistDueContinuity(tx,id,agreement,current,directStageView(agreement,current,events));
    }
    await tx.query('COMMIT');
   }catch(e){try{await tx.query('ROLLBACK')}catch{}if(![404,409].includes(e.status))throw e}finally{tx.release()}
  }
 }
