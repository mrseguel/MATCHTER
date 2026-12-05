// Isolated, opt-in reputation preview. Never populates publicReputation.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function qaReputationScope(env=process.env){
 if(env.MATCHTER_REPUTATION_QA_ENABLED!=='true')return [];
 return [...new Set((env.MATCHTER_REPUTATION_QA_PROFILES||'').split(',').map(x=>x.trim().toLowerCase()).filter(x=>uuid.test(x)))];
}
export const qaReputationAllowed=(id,scope)=>typeof id==='string'&&scope.includes(id.toLowerCase());
export const qaReputationSql=`SELECT DISTINCT ON (v.request_id) v.request_id::text AS id,
 r.sender_profile_id::text AS "reviewerId",r.recipient_profile_id::text AS "targetId",
 COALESCE(e.score,v.score) AS score,COALESCE(e.comment,v.comment) AS comment,
 v.created_at AS "createdAt",COALESCE(e.created_at,v.created_at) AS "updatedAt"
 FROM matchter.project_review_demos v JOIN matchter.swipe_requests r ON r.id=v.request_id
 LEFT JOIN LATERAL (SELECT score,comment,created_at FROM matchter.project_review_demo_revisions z
 WHERE z.request_id=v.request_id AND z.agreement_version=v.agreement_version AND z.contract_revision=v.contract_revision ORDER BY revision DESC LIMIT 1)e ON true
 WHERE r.status='accepted' AND r.recipient_profile_id=ANY($1::uuid[]) AND r.sender_profile_id=ANY($2::uuid[])
 ORDER BY v.request_id,v.agreement_version DESC,v.contract_revision DESC`;
export function qaReputationView(rows,actorId,targetId){
 const eligible=rows.filter(r=>r.targetId===targetId&&Number.isInteger(r.score)&&r.score>=1&&r.score<=5);
 const count=eligible.length,average=count?eligible.reduce((sum,r)=>sum+r.score,0)/count:null;
 // Only project participants may read the original comment. No identity or project id is disclosed to other testers.
 const reviews=eligible.map((r,i)=>({id:'qa-review-'+i,score:r.score,createdAt:r.createdAt,updatedAt:r.updatedAt,reviewerName:'Cliente de prueba',reviewerRole:'Cliente',...(actorId===targetId||actorId===r.reviewerId?{comment:r.comment}:{})}));
 return {qa:true,count,average,reviews};
}
export async function readQaReputations(db,actor,targetIds,env=process.env){
 const scope=qaReputationScope(env);
 if(!qaReputationAllowed(actor.id,scope))return new Map();
 const targets=[...new Set(targetIds)].filter(id=>qaReputationAllowed(id,scope));
 if(!targets.length)return new Map();
 const rows=(await db.query(qaReputationSql,[targets,scope])).rows;
 return new Map(targets.map(id=>[id,qaReputationView(rows,actor.id,id)]));
}
export async function attachQaReputations(db,actor,cards,env=process.env){
 const views=await readQaReputations(db,actor,cards.map(c=>c.id),env);
 return cards.map(c=>views.has(c.id)?{...c,qaReputation:views.get(c.id)}:c);
}
