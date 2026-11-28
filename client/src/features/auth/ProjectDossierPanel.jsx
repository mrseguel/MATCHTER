import React,{useState} from 'react'
import {FileText,FolderOpen,Download} from 'lucide-react'
import {messagesRequest} from './messagesApi.js'
export function ProjectDossierPanel({client,role,requestId,access,compact=false}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 async function download(format='pdf'){
  if(busy||access?.download!==true||format==='zip'&&access.zipEnabled!==true)return
  setBusy(true);setError('')
  try{
   const record=await messagesRequest(client,'dossier',role,undefined,{requestId})
   const {buildProjectPdf,buildProjectArchive}=await import('./projectDossier.js')
   const bytes=format==='zip'?await buildProjectArchive(record,fileId=>messagesRequest(client,'dossier/file',role,undefined,{requestId,fileId}),async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('')):buildProjectPdf(record)
   const url=URL.createObjectURL(new Blob([bytes],{type:format==='zip'?'application/zip':'application/pdf'})),a=document.createElement('a')
   a.href=url;a.download='MATCHTER-expediente-'+requestId+'.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <section className={compact?'mp-dossier':'card ct-form'}><div className="row" style={{gap:12,alignItems:'center'}}><FolderOpen size={36} color="#e88821"/><div><h3>Expediente integral de respaldo</h3><p className="mut">La historia documental de tu proyecto.</p></div></div>
 {access?.download===true?<><p>Acuerdos, contratos, cronología, avance, pagos registrados y antecedentes compartidos de reclamos.</p><p className="mut">El informe indica las fuentes pendientes. Los pagos y firmas de prueba se identifican como tales. El archivo ZIP reúne los originales disponibles en las fuentes integradas, cuando esté habilitado.</p><button className="btn" style={{background:'#e88821'}} disabled={busy} onClick={()=>download('pdf')}><Download size={18}/> {busy?'Preparando informe…':'Descargar informe integral (PDF)'}</button>{access.zipEnabled===true&&<button className="btn out" disabled={busy} onClick={()=>download('zip')}><Download size={18}/> Descargar expediente y originales (ZIP)</button>}</>:<p className="mut">Disponible con Premium o contratando el expediente individual. Puedes seguir consultando los documentos compartidos de tu proyecto.</p>}
 {error&&<p role="alert">{error}</p>}
 </section>
}
