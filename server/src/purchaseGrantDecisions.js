import {dossierOffer} from './dossierCatalog.js'
// Pure bridge from authoritative live reconciliations to scoped entitlement decisions.
// No network, payments, DB writes, or public endpoints. Persist and reconcile independently.
export function purchaseGrantDecisions({order,settlements=[],project,scope}={}){
 // Inputs are authoritative persisted records, not request or webhook payloads.
 const fail=m=>{throw new Error(m)};
 const id=x=>typeof x==='string'&&x.length>0&&x.length<=180;
 const positive=x=>Number.isSafeInteger(x)&&x>0;
 if(!id(project?.id)||!id(project.clientProfileId)||!id(project.providerProfileId)||project.clientProfileId===project.providerProfileId||!id(order?.id)||order.projectId!==project.id||!['dossier','stage-dossier','inspection','mediation','premium'].includes(order.kind)||!id(order.scopeId)||order.currency!=='CLP'||!positive(order.totalCLP)||order.environment!=='live'||order.approved!==true)fail('Compra no válida');
 const parties=[project.clientProfileId,project.providerProfileId];
 if(['dossier','stage-dossier'].includes(order.kind)){
  const offer=dossierOffer({project,...(order.kind==='stage-dossier'?{stageNo:scope?.stageNo}:{})});
  if(offer.kind!==order.kind||offer.scopeId!==order.scopeId||offer.amountCLP!==order.totalCLP||!offer.available||order.kind==='stage-dossier'&&(scope?.projectId!==project.id||scope?.kind!=='stage-dossier'||scope.cancelled===true))fail('Expediente o tarifa no corresponde al proyecto');
 }else if(order.kind==='premium'){
  if(order.scopeId!==project.id)fail('Ámbito de proyecto inválido');
 }else if(scope?.id!==order.scopeId||scope.projectId!==project.id||scope.kind!==order.kind||scope.cancelled===true)fail('Servicio no corresponde al proyecto');
 if(order.kind==='premium'&&(project.paymentMode!=='protected'||project.clientConsent!==true||project.providerConsent!==true||project.custodyVerified!==true))fail('Pago protegido no autorizado');
 if(!Array.isArray(order.contributions)||order.contributions.length<1||order.contributions.length>2)fail('Distribución inválida');
 const profiles=new Set(), obligations=new Set();
 let sum=0;
 for(const c of order.contributions){
  if(!parties.includes(c.profileId)||profiles.has(c.profileId)||!id(c.id)||obligations.has(c.id)||!positive(c.amountCLP))fail('Aporte inválido');
  profiles.add(c.profileId);obligations.add(c.id);sum+=c.amountCLP;
 }
 if(sum!==order.totalCLP)fail('La distribución no cubre la tarifa');
 if(order.kind==='premium'&&!profiles.has(project.clientProfileId))fail('Premium requiere contratación del cliente');
 if(['dossier','stage-dossier'].includes(order.kind)&&profiles.size!==1)fail('El expediente se contrata individualmente');
 if(!Array.isArray(settlements))fail('Conciliación inválida');
 const seen=new Set(), paid=new Set();
 for(const s of settlements){
  const c=order.contributions.find(c=>c.id===s?.obligationId);
  if(!c||s.orderId!==order.id||s.profileId!==c.profileId||s.amountCLP!==c.amountCLP||s.currency!=='CLP'||s.environment!=='live'||s.reconciled!==true||!id(s.paymentId)||!id(s.provider)||seen.has(s.provider+':'+s.paymentId)||!['settled','pending','refunded','reversed','review'].includes(s.status))fail('Conciliación no válida');
  seen.add(s.provider+':'+s.paymentId);
  if(s.status==='settled'){
   if(paid.has(c.id))fail('Pago duplicado; requiere revisión');
   paid.add(c.id);
  }
 }
 // Require every contribution to be settled before activating a jointly funded service.
 // Pending, partial or reversed contributions never grant access. Existing legal disclosure
 // decisions and other purchases must be handled independently by the persistence layer.
 const covered=order.contributions.every(c=>paid.has(c.id))&&!settlements.some(s=>['refunded','reversed','review'].includes(s.status));
 return {orderId:order.id,covered,grants:order.contributions.map(c=>({projectId:project.id,profileId:c.profileId,kind:order.kind,scopeId:order.scopeId,status:covered?'active':'revoked',sourceOrderId:order.id}))};
}
