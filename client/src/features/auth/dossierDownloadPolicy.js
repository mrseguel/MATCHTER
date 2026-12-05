// Presentation helper only; server reauthorizes every download.
export const dossierContentsSummary="Contratos, acuerdos, historial de conversaciones, avances, pagos, comprobantes, evidencias y demás antecedentes registrados de tu proyecto.";
export const fullDossierBenefits=Object.freeze([
 dossierContentsSummary,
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
export const compactDossierBenefits=Object.freeze(['Contratos, acuerdos y conversaciones (historial de chats).','Avances, pagos y evidencias.','Expedientes actualizados durante la ejecución de cada etapa.','Expedientes definitivos por cada etapa finalizada.','Expediente integral al finalizar el proyecto.','Acceso permanente y descargas ilimitadas.']);
export function dossierStageChoices(offers){return offers?.stageCount>1&&Array.isArray(offers.stages)?offers.stages.map(s=>dossierSelection(offers,String(s.stageNo))).filter(Boolean):[];}
export function matchesReservedDossier(order,offers,selection){const selected=dossierSelection(offers,selection);return !!selected&&!!order&&typeof order.id==='string'&&order.kind===selected.item.kind&&order.scopeId===selected.item.scopeId&&order.amountCLP===selected.item.amountCLP&&order.currency==='CLP'&&order.stageCount===offers.stageCount&&order.agreementVersion===offers.agreementVersion&&order.contractRevision===offers.contractRevision&&order.environment==='sandbox'&&order.state==='reserved'&&order.realPayment===false&&order.downloadGranted===false;}

export const compactStageDossierBenefits=Object.freeze([...compactDossierBenefits.slice(0,2),'Expediente actualizado según el avance de la etapa.','Expediente definitivo al finalizar la etapa.','Acceso permanente y descargas ilimitadas.']);
// Advisory notice only; each fresh request is still authorized by the server.
export function dossierDownloadNotice(offers,selection='full',format='pdf'){
 const action=dossierDownloadAction(offers,selection,format);if(!action||action.edition!=='provisional')return null;
 const full=selection==='full',item=full?offers.full:offers.stages.find(s=>s.stageNo===selection),pending=!full&&item.stageStatus==='not_started';
 return {subtitle:full?'Proyecto completo':('Etapa '+selection+' · '+(item.title||'Etapa del proyecto')),description:full?'Tu proyecto aún no ha finalizado. Tu expediente incluirá los antecedentes y avances registrados hasta la fecha y hora de esta descarga.':pending?'Esta etapa aún no registra inicio. Tu expediente incluirá los antecedentes pactados y registrados hasta la fecha y hora de esta descarga.':'Esta etapa aún se encuentra en ejecución. Tu expediente incluirá los antecedentes y avances registrados hasta la fecha y hora de esta descarga.',updates:full?'Podrás volver a descargarlo cuando quieras y obtener su versión definitiva al finalizar el proyecto.':'Podrás volver a descargarlo cuando quieras y obtener su versión definitiva al finalizar la etapa.',format};
}

 // Contextual links must never silently redirect to another stage or contract revision.
export function dossierEntrySelection(offers,selection='full',agreementVersion,contractRevision){
 if(offers?.available!==true)return {stage:'',error:''};
 if((agreementVersion!==undefined&&offers.agreementVersion!==agreementVersion)||(contractRevision!==undefined&&offers.contractRevision!==contractRevision))return {stage:'',error:'La revisión contractual cambió. Vuelve al proyecto y abre nuevamente el expediente.'};
 const choices=dossierStageChoices(offers);
 if(selection==='full'||offers.stageCount===1&&String(selection)==='1')return {stage:choices[0]?.selection||'',error:''};
 const selected=choices.find(x=>x.selection===String(selection));
 return selected?{stage:selected.selection,error:''}:{stage:'',error:'La etapa solicitada no está disponible en esta revisión. Vuelve al proyecto y consulta sus antecedentes.'};
}
