// Authoritative project snapshot only. No charges, discounts or access rights are created here.
export function dossierOffer({project,stageNo}={}){
 const n=project?.stageCount;
 if(typeof project?.id!=='string'||!project.id||!Number.isSafeInteger(n)||n<1||n>50||!Number.isSafeInteger(project.agreementVersion)||project.agreementVersion<1||!Number.isSafeInteger(project.contractRevision)||project.contractRevision<1||!Array.isArray(project.acceptedStages)||new Set(project.acceptedStages).size!==project.acceptedStages.length||!project.acceptedStages.every(s=>Number.isInteger(s)&&s>=1&&s<=n))throw Error('Proyecto no válido para cotizar expediente');
 const complete=project.final===true&&project.acceptedStages.length===n;
 const available=project.formal===true||complete;
 const full={kind:'dossier',scopeId:project.id,amountCLP:n===1?4990:n<=10?7990:n<=20?12990:19990,currency:'CLP',available,stageCount:n,final:complete,edition:complete?'definitive':'provisional',updatesIncluded:true};
 if(stageNo===undefined)return full;
 if(!Number.isInteger(stageNo)||stageNo<1||stageNo>n)throw Error('Etapa no válida');
 if(n===1)return full;
 return {kind:'stage-dossier',scopeId:'stage:'+project.agreementVersion+':'+project.contractRevision+':'+stageNo,amountCLP:4990,currency:'CLP',available:available||project.acceptedStages.includes(stageNo),stageNo,stageCount:n,fullProjectPriceCLP:full.amountCLP,final:project.acceptedStages.includes(stageNo),edition:project.acceptedStages.includes(stageNo)?'definitive':'provisional',updatesIncluded:true};
}

// The contractual amount is metadata only. Never overwrite the authoritative offer price.
export function stageDossierOffer({project,stage,status,download=false,zipEnabled=false,reservationEnabled=false}){
 const offer=dossierOffer({project,stageNo:stage.stageNo});
 return {...offer,stageNo:stage.stageNo,title:stage.title,stageStatus:status,progressPercent:stage.progressPercent??null,dueDate:stage.date,contractAmountCLP:stage.amount,accepted:project.acceptedStages.includes(stage.stageNo),download:download===true,zipEnabled:zipEnabled===true&&download===true,stageExportEnabled:true,reservationEnabled:reservationEnabled===true};
}
// Legacy demo releases include a client reception event, not a verified real payment.
export const dossierReceptionAt=(tracking,stage)=>tracking.paymentMode==='direct'?stage.acceptedAt||null:stage.deliveredAt&&stage.fundedAt&&stage.releasedAt?stage.releasedAt:null;
