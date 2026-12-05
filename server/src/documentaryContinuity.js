// Pure documentary-continuity policy. Not an authorization endpoint.
// Inputs must come from persisted, server-verified participant notifications and responses.
// No contractual acceptance, payment release or dispute override is inferred.
export const DOCUMENTARY_RESPONSE_WINDOW_MS=72*60*60*1000;
const roles=['client','provider'];
export function documentaryContinuity({notice,response=null,now,disputed=false}={}){
 const denied=(status,eligibleAt=null)=>({status,eligibleAt,canContinueDocumenting:false,contractuallyAccepted:false,canReleaseFunds:false});
 if(disputed)return denied('blocked_by_dispute');
 if(!notice||!roles.includes(notice.requestedBy)||!roles.includes(notice.recipient)||notice.requestedBy===notice.recipient||notice.requiresResponse!==true||!notice.id||!Number.isFinite(Date.parse(notice.notifiedAt))||!Number.isFinite(Date.parse(now)))return denied('invalid_notice');
 const sent=Date.parse(notice.notifiedAt),current=Date.parse(now),deadline=sent+DOCUMENTARY_RESPONSE_WINDOW_MS,eligibleAt=new Date(deadline).toISOString();
 if(current<sent)return denied('invalid_notice');
 if(response){
  const at=Date.parse(response.recordedAt);
  if(response.noticeId!==notice.id||response.side!==notice.recipient||!['confirm','object','update','respond'].includes(response.action)||!Number.isFinite(at)||at<sent||at>current)return denied('invalid_response',eligibleAt);
  return denied(response.action==='object'?'objected':'responded',eligibleAt);
 }
 if(current<deadline)return denied('pending_response',eligibleAt);
 return {...denied('eligible_without_response',eligibleAt),canContinueDocumenting:true,activeSide:notice.requestedBy};
}
