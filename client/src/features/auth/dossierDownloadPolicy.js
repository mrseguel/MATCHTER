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

// Canonical selection and fail-closed display. Price still comes from the server.
export function dossierSelection(offers,selection='full'){
 if(offers?.available!==true||!Number.isSafeInteger(offers.stageCount)||offers.stageCount<1||offers.stageCount>50)return null;
 const n=offers.stageCount,full=selection==='full'||n===1&&String(selection)==='1',stageNo=full?null:Number(selection);
 if(!full&&(!Number.isSafeInteger(stageNo)||stageNo<1||stageNo>n||String(stageNo)!==String(selection)))return null;
 const item=full?offers.full:offers.stages?.find(s=>s.stageNo===stageNo),price=full?(n===1?4990:n<=10?7990:n<=20?12990:19990):4990;
 if(!item||item.kind!==(full?'dossier':'stage-dossier')||item.amountCLP!==price||item.currency!=='CLP'||item.stageCount!==n)return null;
 return {selection:full?'full':String(stageNo),item};
}

// Approved compact offer. Only canonical server-priced selections may be acquired.
export const compactDossierBenefits=Object.freeze(['Contratos, acuerdos y conversaciones (historial de chats).','Avances, pagos y evidencias.','Expedientes por etapa y expediente final.','Acceso permanente y actualizaciones ilimitadas.']);
export function dossierStageChoices(offers){return offers?.stageCount>1&&Array.isArray(offers.stages)?offers.stages.map(s=>dossierSelection(offers,String(s.stageNo))).filter(Boolean):[];}
export function matchesReservedDossier(order,offers,selection){const selected=dossierSelection(offers,selection);return !!selected&&!!order&&typeof order.id==='string'&&order.kind===selected.item.kind&&order.scopeId===selected.item.scopeId&&order.amountCLP===selected.item.amountCLP&&order.currency==='CLP'&&order.stageCount===offers.stageCount&&order.agreementVersion===offers.agreementVersion&&order.contractRevision===offers.contractRevision&&order.environment==='sandbox'&&order.state==='reserved'&&order.realPayment===false&&order.downloadGranted===false;}
