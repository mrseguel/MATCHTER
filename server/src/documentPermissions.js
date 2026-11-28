// Server-side policy only. Input must be loaded from authenticated server records, never the client body.
// No bank custody, fee payment, or legal entitlement is inferred from a project mode.
export function documentPermissions({actor,project,document,grants=[]}={}){
 const denied={view:false,download:false,print:false};
 const isId=x=>typeof x==='string'&&x.trim().length>0;
 if(!isId(actor?.profileId)||!isId(project?.id)||!isId(project.clientProfileId)||!isId(project.providerProfileId)||project.clientProfileId===project.providerProfileId||![project.clientProfileId,project.providerProfileId].includes(actor.profileId)||document?.projectId!==project.id||!isId(document?.id)||document.visibility!=='shared')return denied;
 const types=['signed-contract','signed-agreement','binding-annex','inspection-report','inspection-annex','mediation-report','mediation-annex','mediation-act','payment-receipt','milestone','shared-evidence','conversation','project-dossier','case-dossier','stage-dossier'];
 if(!types.includes(document.type))return denied;
 const valid=grants.filter(g=>g&&g.projectId===project.id&&g.profileId===actor.profileId&&g.status==='active'&&g.verified===true);
 const premium=valid.some(g=>g.kind==='premium'&&g.scopeId===project.id);
 const dossier=valid.some(g=>g.kind==='dossier'&&g.scopeId===project.id);
 const legal=valid.some(g=>g.kind==='required-disclosure'&&g.scopeId===document.id);
 const allow=(download)=>({view:true,download,print:download});
 if(document.type==='stage-dossier'){
  const {agreementVersion,contractRevision,stageNo}=document;
  if(![agreementVersion,contractRevision,stageNo].every(v=>Number.isSafeInteger(v)&&v>0)||stageNo>50)return denied;
  const scopeId='stage:'+agreementVersion+':'+contractRevision+':'+stageNo;
  return premium||dossier||valid.some(g=>g.kind==='stage-dossier'&&g.scopeId===scopeId)?allow(true):denied;
 }
 if(['project-dossier','case-dossier'].includes(document.type))return premium||dossier?allow(true):denied;
 if(['signed-contract','signed-agreement','binding-annex'].includes(document.type))return allow(document.executed===true||legal);
 if(legal||premium||dossier)return allow(true);
 const kind=['inspection-report','inspection-annex'].includes(document.type)?'inspection':['mediation-report','mediation-annex','mediation-act'].includes(document.type)?'mediation':null;
 const purchased=kind!==null&&isId(document.serviceId)&&valid.some(g=>g.kind===kind&&g.scopeId===document.serviceId);
 return allow(purchased);
}
