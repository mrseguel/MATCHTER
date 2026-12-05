import {projectModalityPresentation} from '../../client/src/features/contracts/projectModalityPolicy.mjs'
export function projectListSummary({row,actor,workflow,tracking=null,grants=[],grantsAvailable=false,dossierEnabled=false,zipEnabled=false}){
 const a=workflow?.agreement,c=workflow?.contract;
 const stages=Array.isArray(a?.data?.stages)?a.data.stages:[];
 const agreed=!!(a?.confirmed?.client&&a?.confirmed?.provider);
 const formal=workflow?.stagesAvailable===true&&agreed&&c?.agreementVersion===a.version;
 const same=!!(formal&&tracking&&tracking.agreementVersion===a.version&&tracking.contractRevision===c.revision&&tracking.digest===c.digest);
 const tracked=same&&Array.isArray(tracking.stages)&&tracking.stages.length===stages.length&&tracking.stages.every((s,i)=>s.stageNo===i+1)?tracking.stages:null;
 const direct=same&&tracking.paymentMode==='direct';
 const currentContract=agreed&&c?.agreementVersion===a.version?c:null;
 const paymentMode=currentContract?.paymentMode||(same?(direct?'direct':'legacy_demo'):null);
 const modality=projectModalityPresentation(currentContract?{...currentContract,paymentMode}:null);
 const received=tracked?tracked.filter(s=>direct?!!s.acceptedAt:!!(s.deliveredAt&&s.releasedAt)).length:null;
 const final=!!(formal&&workflow.complete===true&&stages.length&&received===stages.length);
 const weights=stages.map(s=>s[3]);
 const validWeights=weights.length>0&&weights.every(v=>typeof v==='number'&&Number.isFinite(v)&&v>0)&&Math.abs(weights.reduce((x,y)=>x+y,0)-100)<.00001;
 const validProgress=direct&&tracked&&tracked.every(s=>typeof s.progressPercent==='number'&&Number.isFinite(s.progressPercent)&&s.progressPercent>=0&&s.progressPercent<=100);
 const progressBySide=direct&&tracking.dualProgress===true?tracking.progressBySide:null;
 const progress=progressBySide?(progressBySide.client!==null&&progressBySide.client===progressBySide.provider?progressBySide.client:null):validWeights&&validProgress?Math.round(tracked.reduce((sum,s,i)=>sum+s.progressPercent*weights[i]/100,0)*100)/100:null;
 const total=agreed&&stages.length>0&&stages.every(s=>Number.isSafeInteger(s[2])&&s[2]>0)?stages.reduce((sum,s)=>sum+s[2],0):null;
 const own=grants.filter(g=>g.projectId===row.id&&g.profileId===actor.id&&g.status==='active'&&g.verified===true);
 const premium=own.some(g=>g.kind==='premium'&&g.scopeId===row.id),dossier=own.some(g=>g.kind==='dossier'&&g.scopeId===row.id);
 const signed=!!(agreed&&c?.agreementVersion===a.version&&workflow.events?.some(e=>e.id==='workflow:c:'+a.version+':'+c.revision+':both'));
 return {id:row.id,publicProjectId:row.publicProjectId??null,title:a?.data?.title||row.title||'Proyecto',person:row.peerName,peerRole:row.peerRole,peerProfileId:row.peerProfileId??null,date:row.createdAt,plan:premium?'Premium':null,planStatus:premium?'verified':grantsAvailable?'not-recorded':'unavailable',paymentMode,modality,state:final?'Finalizado':formal?'En ejecución':'En formalización',progress,progressBySide,amount:Number.isSafeInteger(total)?total:null,received,stageCount:stages.length,formal,final,canContract:agreed,contractSigned:signed,canDossier:dossierEnabled&&(premium||dossier),canZip:dossierEnabled&&zipEnabled&&(premium||dossier),documentAccessAvailable:grantsAvailable,next:workflow.next,demo:workflow.demo===true};
}
