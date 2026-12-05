// Opt-in QA only. Call writes under the existing participant/contract lock and T11 tracking guard.
import {documentaryContinuity} from './documentaryContinuity.js';
import {AuthError} from './identityAccounts.js';
export const continuityEnabled=c=>process.env.MATCHTER_DOCUMENTARY_CONTINUITY_QA_ENABLED==='true'&&process.env.MATCHTER_T11_QA_GUARDS==='true'&&c?.terms?.paymentMode==='direct'&&c?.terms?.serviceFee?.version===3;
const scope=(id,a,c)=>[id,a.version,c.revision];
const fail=(status,message)=>{throw new AuthError(status,message)};
const peer=side=>side==='client'?'provider':'client';
const iso=v=>v?new Date(v).toISOString():null;
export function projectContinuity(rows,stages,now){
 const notices=[],candidates=[];
 for(const row of rows){
  const stage=stages.find(s=>s.stageNo===row.stageNo);
  if(!stage)continue;
  const notice={id:String(row.id),requestedBy:row.requestedBy,recipient:peer(row.requestedBy),requiresResponse:true,notifiedAt:iso(row.notifiedAt)};
  const response=row.responseAt?{noticeId:notice.id,side:row.responseSide,action:row.responseAction,recordedAt:iso(row.responseAt)}:null;
  const decision=documentaryContinuity({notice,response,now:iso(now),disputed:row.disputed===true});
  notices.push({id:notice.id,stageNo:row.stageNo,requestedBy:notice.requestedBy,notifiedAt:notice.notifiedAt,eligibleAt:decision.eligibleAt,status:decision.status});
  if(decision.canContinueDocumenting&&stage.startedAt&&!stage.acceptedAt&&!stage.documentaryClosedAt)candidates.push({stageNo:stage.stageNo,noticeId:notice.id,activeSide:notice.requestedBy,closedAt:decision.eligibleAt});
 }
 // At most one candidate per stage; chronological order chosen by database order.
 return {notices,candidates:candidates.filter((x,i)=>candidates.findIndex(y=>y.stageNo===x.stageNo)===i)};
}
export async function readContinuity(db,id,a,c,stages){
 const args=scope(id,a,c);
 const legacy=(await db.query("SELECT to_regclass('matchter.stage_claims') IS NOT NULL AS present")).rows[0];
 if(typeof legacy?.present!=='boolean')fail(503,'No se pudo verificar reclamos');
 const legacyCheck=legacy.present?' OR EXISTS(SELECT 1 FROM matchter.stage_claims p WHERE p.request_id=n.request_id)':'';
 const rows=(await db.query(`SELECT n.id,n.stage_no AS "stageNo",n.requested_by AS "requestedBy",n.notified_at AS "notifiedAt",
 r.side AS "responseSide",r.action AS "responseAction",r.recorded_at AS "responseAt",
 EXISTS(SELECT 1 FROM matchter.t11_project_pauses p WHERE p.request_id=n.request_id AND (p.ended_at IS NULL OR p.disposition='closed_by_controversy' OR p.ended_at>=n.notified_at))
 ${legacyCheck} AS disputed
 FROM matchter.project_continuity_notices n LEFT JOIN matchter.project_continuity_responses r ON r.notice_id=n.id
 WHERE n.request_id=$1 AND n.agreement_version=$2 AND n.contract_revision=$3 ORDER BY n.notified_at,n.id`,args)).rows;
 const closures=(await db.query(`SELECT stage_no AS "stageNo",notice_id::text AS "noticeId",active_side AS "activeSide",closed_at AS "closedAt"
 FROM matchter.project_documentary_closures WHERE request_id=$1 AND agreement_version=$2 AND contract_revision=$3 ORDER BY stage_no`,args)).rows.map(x=>({...x,closedAt:iso(x.closedAt)}));
 const now=(await db.query('SELECT clock_timestamp() AS now')).rows[0]?.now;
 if(!now)fail(503,'No se pudo verificar el plazo');
 return {...projectContinuity(rows,stages.map(s=>({...s,documentaryClosedAt:closures.find(x=>x.stageNo===s.stageNo)?.closedAt})),now),closures};
}
export async function persistDueContinuity(tx,id,a,c,stageState){
 const result=await readContinuity(tx,id,a,c,stageState.stages),args=scope(id,a,c);
 for(const x of result.candidates){
  // Never synthesize a delivery, acceptance, or payment event.
  await tx.query(`INSERT INTO matchter.project_documentary_closures(notice_id,request_id,agreement_version,contract_revision,stage_no,active_side)
  VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`,[x.noticeId,...args,x.stageNo,x.activeSide]);
 }
 return readContinuity(tx,id,a,c,stageState.stages);
}
export async function openContinuityNotice(tx,actor,id,a,c,side,stageNo,state){
 if(!['client','provider'].includes(side))fail(403,'Perfil no autorizado');
 const stage=state.stages.find(s=>s.stageNo===stageNo);
 if(!stage?.startedAt||stage.acceptedAt||stage.documentaryClosedAt||state.documentaryCurrentStage!==stageNo)fail(409,'La etapa no está habilitada');
 if(side==='provider'&&!stage.deliveredAt)fail(409,'Primero notifica la entrega');
 const args=scope(id,a,c);
 const row=(await tx.query(`INSERT INTO matchter.project_continuity_notices(request_id,agreement_version,contract_revision,stage_no,requested_by,actor_profile_id)
 VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(request_id,agreement_version,contract_revision,stage_no,requested_by) DO NOTHING RETURNING id`,[...args,stageNo,side,actor.id])).rows[0];
 return row||null;
}
export async function respondContinuityNotice(tx,actor,id,a,c,side,stageNo,action){
 if(!['client','provider'].includes(side)||!['confirm','object','update','respond'].includes(action))fail(400,'Respuesta no válida');
 await tx.query(`INSERT INTO matchter.project_continuity_responses(notice_id,actor_profile_id,side,action)
 SELECT n.id,$5,$6,$7 FROM matchter.project_continuity_notices n WHERE n.request_id=$1 AND n.agreement_version=$2 AND n.contract_revision=$3 AND n.stage_no=$4 AND n.requested_by<>$6
 ON CONFLICT(notice_id) DO NOTHING`,[...scope(id,a,c),stageNo,actor.id,side,action]);
}
