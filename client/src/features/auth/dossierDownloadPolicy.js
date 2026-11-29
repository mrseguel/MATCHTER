// Presentation helper only; server reauthorizes every download.
export const fullDossierBenefits=Object.freeze([
 'Acceso a los expedientes de todas las etapas a medida que avanza tu proyecto.',
 'Descargas durante toda la ejecución.',
 'Expediente individual por cada etapa.',
 'Expediente integral definitivo al finalizar el proyecto.',
 'Acceso permanente y descargas ilimitadas sin costo adicional.'
])
export function dossierDownloadAction(offers,selection='full',format='pdf'){
 if(offers?.available!==true||!['pdf','zip'].includes(format))return null;
 const full=selection==='full',item=full?offers.full:offers.stages?.find(s=>s.stageNo===selection);
 if(!item||item.download!==true||!full&&item.stageExportEnabled!==true||format==='zip'&&item.zipEnabled!==true)return null;
 if(!full&&(!Number.isSafeInteger(selection)||selection<1||selection>50||![offers.agreementVersion,offers.contractRevision].every(n=>Number.isSafeInteger(n)&&n>0)))return null;
 return {label:full?'Descargar expediente integral':item.edition==='definitive'?'Descargar expediente definitivo':item.stageStatus==='not_started'?'Descargar antecedentes de la etapa':'Descargar expediente provisional',edition:item.edition==='definitive'?'definitive':'provisional',query:full?{}:{stageNo:selection,agreementVersion:offers.agreementVersion,contractRevision:offers.contractRevision},format};
}
