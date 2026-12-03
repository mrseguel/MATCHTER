// Commercial policy for future project contracts. Not an active checkout or server authorization.
export const PROJECT_MODALITY_POLICY=Object.freeze({
 version:3,
 basic:Object.freeze({id:'basic',label:'Básico',contractManagementFeeCLP:4990,currency:'CLP',frequency:'once_per_project',payer:'client',providerContractFeeCLP:0,selectable:true,workPaymentMode:'direct'}),
 premium:Object.freeze({id:'premium',label:'Premium',contractManagementFeeCLP:null,currency:'CLP',payer:'client',providerContractFeeCLP:0,selectable:false,interestOnly:true,protectedPaymentAvailable:false})
});
export function projectModalityAction(role,modality,action){
 if(role!=='Cliente')return false;
 if(modality==='basic')return action==='select';
 if(modality==='premium')return action==='register_interest';
 return false;
}
export function basicManagementQuote(total){
 if(!Number.isSafeInteger(total)||total<=0||!Number.isSafeInteger(total+4990))throw new RangeError('Monto contractual no válido');
 return {version:3,projectModality:'basic',payer:'client',currency:'CLP',contractTotal:total,amount:4990,providerFee:0,providerNet:total,combinedTotal:total+4990,platformTotal:4990,frequency:'once_per_project',deferAvailable:false,paymentMode:'direct'};
}
