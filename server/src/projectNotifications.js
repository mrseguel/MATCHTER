import {AuthError} from './identityAccounts.js';
export const projectNotificationsEnabled=()=>process.env.MATCHTER_PROJECT_NOTIFICATIONS_QA_ENABLED==='true';
export const projectNotificationSql="WITH related AS (\n SELECT r.id,r.sender_profile_id,r.recipient_profile_id,COALESCE(r.initiated_by_profile_id,r.sender_profile_id) AS initiator,r.status,r.created_at,r.responded_at\n FROM matchter.swipe_requests r WHERE $1 IN (r.sender_profile_id,r.recipient_profile_id)\n), items AS (\n SELECT 'request:'||r.id AS id,r.id AS \"requestId\",'request' AS kind,r.created_at AS at,NULL::integer AS \"stageNo\" FROM related r WHERE r.initiator<>$1 AND r.status='pending'\n UNION ALL SELECT 'request-result:'||r.id||':'||r.status,r.id,'request-'||r.status,r.responded_at,NULL FROM related r WHERE r.initiator=$1 AND r.status IN ('accepted','rejected','declined') AND r.responded_at IS NOT NULL\n UNION ALL SELECT 'message:'||m.id,r.id,'message',m.created_at,NULL FROM related r JOIN matchter.swipe_messages m ON m.request_id=r.id WHERE r.status='accepted' AND m.sender_profile_id<>$1\n UNION ALL SELECT 'stage-event:'||e.event_id,r.id,'stage-'||e.action,e.recorded_at,e.stage_no FROM related r JOIN matchter.project_direct_stage_events e ON e.request_id=r.id WHERE r.status='accepted' AND e.actor_profile_id<>$1 AND e.action IN ('start','deliver','accept','progress')\n UNION ALL SELECT 'stage-estimate:'||e.id,r.id,'stage-estimate',e.recorded_at,e.stage_no FROM related r JOIN matchter.project_stage_progress_entries e ON e.request_id=r.id WHERE r.status='accepted' AND e.actor_profile_id<>$1\n UNION ALL SELECT 'continuity-request:'||n.id,r.id,'continuity-request',n.notified_at,n.stage_no FROM related r JOIN matchter.project_continuity_notices n ON n.request_id=r.id WHERE r.status='accepted' AND n.actor_profile_id<>$1\n UNION ALL SELECT 'continuity-response:'||n.id,r.id,CASE WHEN e.action='object' THEN 'continuity-object' ELSE 'continuity-response' END,e.recorded_at,n.stage_no FROM related r JOIN matchter.project_continuity_notices n ON n.request_id=r.id JOIN matchter.project_continuity_responses e ON e.notice_id=n.id WHERE r.status='accepted' AND n.actor_profile_id=$1 AND e.actor_profile_id<>$1\n UNION ALL SELECT 'continuity-closed:'||c.notice_id,r.id,'continuity-closed',c.closed_at,c.stage_no FROM related r JOIN matchter.project_documentary_closures c ON c.request_id=r.id WHERE r.status='accepted'\n)\nSELECT i.*, (rr.notice_id IS NOT NULL) AS read FROM items i LEFT JOIN matchter.project_notification_reads rr ON rr.profile_id=$1 AND rr.notice_id=i.id ORDER BY i.at DESC,i.id DESC LIMIT 100";
const copy={
 request:['Solicitudes','Nueva solicitud privada','Tienes una solicitud pendiente.','requests'],
 'request-accepted':['Solicitudes','Solicitud aceptada','Tienes un nuevo Match.','chat'],
 'request-rejected':['Solicitudes','Solicitud no aceptada','La contraparte respondió tu solicitud.','requests'],
 'request-declined':['Solicitudes','Solicitud no aceptada','La contraparte respondió tu solicitud.','requests'],
 message:['Mensajes','Nuevo mensaje','Tienes un mensaje de la contraparte.','chat'],
 'stage-start':['Contratos','Inicio de etapa registrado','La contraparte registró el inicio de los trabajos.','chat'],
 'stage-deliver':['Contratos','Entrega notificada','La contraparte notificó la entrega de los trabajos.','chat'],
 'stage-accept':['Contratos','Recepción conforme registrada','La contraparte confirmó la recepción de los trabajos.','chat'],
 'stage-progress':['Contratos','Nuevo avance informado','La contraparte registró un avance.','chat'],
 'stage-estimate':['Contratos','Nuevo avance informado','La contraparte actualizó su avance de la etapa.','chat'],
 'continuity-request':['Contratos','Solicitud de respuesta','La contraparte solicita tu respuesta dentro de 72 horas.','chat'],
 'continuity-response':['Contratos','Respuesta registrada','La contraparte respondió al aviso de seguimiento.','chat'],
 'continuity-object':['Contratos','Objeción registrada','La contraparte registró una objeción. Consulta el seguimiento.','chat'],
 'continuity-closed':['Contratos','Seguimiento habilitado','Se registró el cierre documental por inactividad. No equivale a una recepción conforme.','chat']
};
export function notificationView(row){
 const item=copy[row.kind];if(!item)return null;
 const [category,title,body,target]=item;
 return {id:row.id,requestId:row.requestId,category,title,body:row.stageNo?'Etapa '+row.stageNo+' · '+body:body,target,at:new Date(row.at).toISOString(),read:row.read===true};
}
export async function listProjectNotifications(db,actor){
 const rows=(await db.query(projectNotificationSql,[actor.id])).rows;
 return {items:rows.map(notificationView).filter(Boolean)};
}
export async function markProjectNotifications(db,actor,ids){
 if(!Array.isArray(ids)||ids.length>100||ids.some(x=>typeof x!=='string'||x.length>100))throw new AuthError(400,'Avisos inválidos');
 const visible=new Set((await listProjectNotifications(db,actor)).items.map(n=>n.id));
 if(ids.some(x=>!visible.has(x)))throw new AuthError(404,'Aviso no disponible');
 if(ids.length)await db.query('INSERT INTO matchter.project_notification_reads(profile_id,notice_id) SELECT $1,unnest($2::text[]) ON CONFLICT DO NOTHING',[actor.id,[...new Set(ids)]]);
 return listProjectNotifications(db,actor);
}
