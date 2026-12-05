import {messagesRequest} from './messagesApi.js'
import {dossierDownloadAction} from './dossierDownloadPolicy.js'
export async function downloadAuthorizedDossier({client,role,requestId,offers,selection='full',format='pdf',view=false}){
 const action=dossierDownloadAction(offers,selection,format);if(!action)throw Error('No hay derecho de descarga disponible. Actualiza el expediente.');
 const viewer=view?window.open('','_blank'):null;
 if(view&&!viewer)throw Error('Permite abrir una nueva pestaña para ver el PDF.');
 if(viewer)viewer.opener=null;
 try{
 const query={requestId,...action.query};
 const record=await messagesRequest(client,'dossier',role,undefined,query);
 if(record?.project?.id!==requestId||selection==='full'&&record.scope?.kind!=='project'||selection!=='full'&&(record.scope?.kind!=='stage'||record.scope.stageNo!==selection||record.scope.agreementVersion!==offers.agreementVersion||record.scope.contractRevision!==offers.contractRevision))throw Error('El expediente no corresponde a la selección');
 const {buildProjectPdfWithPhotos,buildProjectArchive}=await import('./projectDossier.js');
 const getFile=fileId=>messagesRequest(client,'dossier/file',role,undefined,{...query,fileId});
 const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
 const bytes=await (format==='zip'?buildProjectArchive(record,getFile,digest):buildProjectPdfWithPhotos(record,getFile,digest));
 const url=URL.createObjectURL(new Blob([bytes],{type:format==='zip'?'application/zip':'application/pdf'}));
 if(viewer){if(viewer.closed){URL.revokeObjectURL(url);throw Error('Se cerró la vista del expediente.')}viewer.location.replace(url);setTimeout(()=>URL.revokeObjectURL(url),300000);return;}
 const a=document.createElement('a');
 a.href=url;a.download='MATCHTER-expediente-'+requestId+(selection==='full'?'':'-etapa-'+selection)+'-'+record.edition+'.'+format;document.body.appendChild(a);try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
 }catch(e){viewer?.close();throw e}
}
