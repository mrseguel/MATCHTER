// Internal presentation projection; never substitute this for server authorization.
import {PROJECT_MODALITY_POLICY} from './projectModalityPolicy.mjs';
export function projectPlanEntry({role,contract=null,agreementConfirmed=false,planSelectionEnabled=false}={}){
 if(!planSelectionEnabled||!agreementConfirmed)return {kind:'existing-flow'};
 if(contract?.terms?.serviceFee?.version===2)return {kind:'existing-contract'};
 if(contract?.confirmed?.client||contract?.confirmed?.provider)return {kind:'existing-contract'};
 const modality=contract?.terms?.projectPlan;
 if(modality!==undefined&&modality!=='basic')return {kind:'unavailable'};
 if(role==='Cliente')return {kind:'client-selector',selected:modality??null};
 if(['Maestro o contratista','Profesional','Empresa'].includes(role))return {kind:'provider-information',selected:modality??null,canSelect:false,contractFeePayer:PROJECT_MODALITY_POLICY.basic.payer};
 return {kind:'unavailable'};
}
