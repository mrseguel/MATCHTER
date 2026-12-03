// BORRADOR AISLADO. No importar en producción sin integración, autorización y pruebas.
export const claimLimits=Object.freeze({facts:4000,solution:1000,objection:4000,requestedChange:1000,reply:4000});
export function chatAction({activeProject,requestBlock,report,urgent=false}){
 if(urgent)return {protect:true,formalClaim:false,report:!!report,urgentReview:true};
 if(!requestBlock)return {protect:false,formalClaim:false,report:!!report};
 if(activeProject)return {protect:false,formalClaim:true,report:!!report,atomicOnSubmit:true};
 return {protect:true,formalClaim:false,report:!!report};
}
export function declarationAccess({isParticipant=false,isAuthorizedStaff=false,own=false,bothSubmitted=false,defenseAccessGranted=false}){
 return isAuthorizedStaff || (isParticipant && (own||bothSubmitted||defenseAccessGranted));
}
export function inspectionOffer({plan,covered=false}){
 if(plan==='premium'&&covered)return {provider:'MATCHTER',assignment:'internal',quoteRequired:false,userCharge:false};
 return {provider:'MATCHTER',assignment:'internal',quoteRequired:true,userCharge:true};
}
export function inspectorView({caseNumber,scope,requiredDocuments,assignedInspectorId},actorId,authorized){
 if(!authorized||!actorId||actorId!==assignedInspectorId)throw Error('Forbidden');
 if(typeof caseNumber!=='string'||!Array.isArray(scope)||!scope.every(x=>typeof x==='string')||!Array.isArray(requiredDocuments)||!requiredDocuments.every(x=>['report','budget','evidence'].includes(x)))throw Error('Invalid technical assignment');
 // Scope must be sanitized by staff; never pass unredacted case data.
 return {caseNumber,scope:[...scope],requiredDocuments:[...requiredDocuments]};
}
export function canStartInspection({assigned,paid,covered}){
 return assigned===true&&(paid===true||covered===true);
}
export function canConcludeAfterRejection({rejected,otherWantsInspection,coveredInspectionPending,otherActionsPending}){
 return rejected===true&&otherWantsInspection===false&&coveredInspectionPending===false&&otherActionsPending===false;
}
export function canAuthorizeInspectorPayment({assigned,documentsComplete,staffApproved,alreadyPaid}){
 return assigned===true&&documentsComplete===true&&staffApproved===true&&alreadyPaid===false;
}
