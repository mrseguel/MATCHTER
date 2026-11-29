import {messagesRequest} from './messagesApi.js'
import {dossierDownloadAction} from './dossierDownloadPolicy.js'
export async function downloadAuthorizedDossier({client,role,requestId,offers,selection='full',format='pdf'}){
 const action=dossierDownloadAction(offers,selection,format);if(!action)throw Error('No hay derecho de descarga disponible. Actualiza el expediente.');
 const query={requestId,...action.query};
 const record=await messagesRequest(client,'dossier',role,undefined,query);
 if(record?.project?.id!==requestId||selection==='full'&&record.scope?.kind!=='project'||selection!=='full'&&(record.scope?.kind!=='stage'||record.scope.stageNo!==selection||record.scope.agreementVersion!==offers.agreementVersion||record.scope.contractRevision!==offers.contractRevision))throw Error('El expediente no corresponde a la selección');
 const {buildProjectPdf,buildProjectArchive}=await import('./projectDossier.js');
 const bytes=format==='zip'?await buildProjectArchive(record,fileId=>messagesRequest(client,'dossier/file',role,undefined,{...query,fileId}),async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')):buildProjectPdf(record);
 const url=URL.createObjectURL(new Blob([bytes],{type:format==='zip'?'application/zip':'application/pdf'})),a=document.createElement('a');
 a.href=url;a.download='MATCHTER-expediente-'+requestId+(selection==='full'?'':'-etapa-'+selection)+'-'+record.edition+'.'+format;document.body.appendChild(a);try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
}
