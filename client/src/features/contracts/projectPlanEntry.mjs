// Internal UI projection, not authorization or an active feature.
export function projectPlanEntry({role,contract=null,agreementConfirmed=false,planSelectionEnabled=false}={}){
 // This is only a presentation projection; payment and plan writes must independently authorize the actor on the server.
 if(!planSelectionEnabled||!agreementConfirmed)return {kind:'existing-flow'};
 if(contract?.terms?.serviceFee?.version===2)return {kind:'existing-contract'};
 if(contract?.confirmed?.client||contract?.confirmed?.provider)return {kind:'existing-contract'};
 const plan=contract?.terms?.projectPlan;
 if(plan!==undefined&&plan!=='basic'&&plan!=='premium')return {kind:'unavailable'};
 if(role==='Cliente')return {kind:'client-selector',selected:plan??null};
 if(['Maestro o contratista','Profesional','Empresa'].includes(role))return {kind:'provider-information',selected:plan??null,canSelect:false,contractFeePayer:'client'};
 return {kind:'unavailable'};
}
