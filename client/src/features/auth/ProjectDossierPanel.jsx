import React,{useState} from 'react'
import {FileText,FolderOpen,Download} from 'lucide-react'
import {messagesRequest} from './messagesApi.js'
export function ProjectDossierPanel({client,role,requestId,access}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 async function download(){
  if(busy||access?.download!==true)return
  setBusy(true);setError('')
  try{
   const record=await messagesRequest(client,'dossier',role,undefined,{requestId})
   const {buildProjectPdf}=await import('./projectDossier.js')
   const bytes=buildProjectPdf(record),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a')
   a.href=url;a.download='MATCHTER-expediente-'+requestId+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <section className="card ct-form"><div className="row" style={{gap:12,alignItems:'center'}}><FolderOpen size={36} color="#e88821"/><div><h3>Expediente integral de respaldo</h3><p className="mut">La historia documental de tu proyecto.</p></div></div>
 {access?.download===true?<><p>Acuerdos, contratos, cronología, avance, pagos registrados y antecedentes compartidos de reclamos.</p><p className="mut">El informe indica las fuentes pendientes. Los pagos y firmas de prueba se identifican como tales. La descarga de originales en ZIP se habilitará después de validar sus fuentes y permisos.</p><button className="btn" style={{background:'#e88821'}} disabled={busy} onClick={download}><Download size={18}/> {busy?'Preparando informe…':'Descargar informe integral (PDF)'}</button></>:<p className="mut">Disponible con Premium o contratando el expediente individual. Puedes seguir consultando los documentos compartidos de tu proyecto.</p>}
 {error&&<p role="alert">{error}</p>}
 </section>
}
