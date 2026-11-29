import {dossierOffer} from './dossierCatalog.js'
import {documentPermissions} from './documentPermissions.js'
const invalid=(status,message)=>{throw Object.assign(new Error(message),{status})}
export function dossierReservation({project,actor,grants,selection,expectedPrice}){
 if(!project||![project.clientProfileId,project.providerProfileId].includes(actor?.profileId))invalid(403,'Proyecto no autorizado');
 if(selection!=='full'&&(!Number.isSafeInteger(selection)||selection<1||selection>project.stageCount))invalid(400,'Selecciona una etapa válida');
 const offer=dossierOffer({project,...(selection==='full'?{}:{stageNo:selection})});
 if(!offer.available)invalid(409,'Expediente aún no disponible');
 const document={id:offer.scopeId,projectId:project.id,type:offer.kind==='dossier'?'project-dossier':'stage-dossier',visibility:'shared',agreementVersion:project.agreementVersion,contractRevision:project.contractRevision,stageNo:offer.stageNo};
 if(documentPermissions({actor,project,document,grants}).download)return {alreadyIncluded:true,offer};
 if(expectedPrice!==offer.amountCLP)invalid(409,'El precio cambió; actualiza y confirma nuevamente');
 return {alreadyIncluded:false,offer,order:{projectId:project.id,profileId:actor.profileId,kind:offer.kind,scopeId:offer.scopeId,amountCLP:offer.amountCLP,currency:'CLP',stageCount:project.stageCount,agreementVersion:project.agreementVersion,contractRevision:project.contractRevision,environment:'sandbox',state:'reserved',realPayment:false,downloadGranted:false}};
}
export function sameDossierReservation(existing,order){
 return ['projectId','profileId','kind','scopeId','amountCLP','currency','stageCount','agreementVersion','contractRevision','environment','state'].every(k=>existing[k]===order[k]);
}
