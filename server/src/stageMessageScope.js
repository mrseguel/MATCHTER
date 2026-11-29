// Explicit stage scope; never guess from message dates.
export function validateStageMessageScope(value){
 if(value===undefined)return null
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==4||Object.keys(value).some(k=>!['stageNo','agreementVersion','contractRevision','digest'].includes(k))||!['stageNo','agreementVersion','contractRevision'].every(k=>Number.isSafeInteger(value[k])&&value[k]>0)||value.stageNo>50||typeof value.digest!=='string'||!/^[a-f0-9]{64}$/.test(value.digest))throw Object.assign(new Error('Etapa del mensaje no válida'),{status:400})
 return {stageNo:value.stageNo,agreementVersion:value.agreementVersion,contractRevision:value.contractRevision,digest:value.digest}
}
export function sameStageMessageScope(row,scope){
 return scope?row.stageNo===scope.stageNo&&row.agreementVersion===scope.agreementVersion&&row.contractRevision===scope.contractRevision:row.stageNo==null&&row.agreementVersion==null&&row.contractRevision==null
}
export function stageMessageMatchesContract(scope,agreement,contract){
 return !!scope&&!!agreement&&!!contract&&scope.agreementVersion===agreement.version&&scope.contractRevision===contract.revision&&scope.digest===contract.digest&&Array.isArray(agreement.data?.stages)&&scope.stageNo<=agreement.data.stages.length
}
