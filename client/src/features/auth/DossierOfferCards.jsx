import React,{useEffect,useRef} from 'react'
import {CheckCircle2,FolderCheck,FolderOpen,Check,ShieldCheck,X,Clock,Download} from 'lucide-react'
import './dossierOffer.css'
import './dossierCheckout.css'
const money=v=>Number.isSafeInteger(v)?'$'+v.toLocaleString('es-CL'):'—'
const items=['Acuerdos y antecedentes contractuales','Avances, fotografías y evidencias','Pagos y comprobantes','Conversaciones y comunicaciones','Reclamos e informes técnicos, si existen','Registro de recepción conforme']
function OfferDialog({children,onClose,label}){const ref=useRef(null);useEffect(()=>{const el=ref.current;el.showModal();return()=>{if(el.open)el.close()}},[]);return <dialog ref={ref} className="mdo-dialog" aria-label={label} onCancel={e=>{e.preventDefault();onClose()}}><div className="mdo-card">{children}</div></dialog>}
function PremiumNote({premium}){return <div className="mdo-premium"><ShieldCheck size={17}/><span>{premium?'Incluido en tu MATCHTER Premium':'Incluido en MATCHTER Premium'}</span></div>}
export function DossierCompletionOffer({stageNo,stageCount,completed,finished,offer,full,premium=false,loading=false,error='',onClose,onObtain}){
 const canObtain=offer?.reservationEnabled===true&&offer?.available===true||offer?.download===true&&(offer.kind==='dossier'||offer.stageExportEnabled===true)
 return <OfferDialog label="Recepción conforme" onClose={onClose}>
 <div className="mdo-close-row"><button type="button" className="mdo-close" aria-label="Cerrar" onClick={onClose}><X size={20}/></button></div>
 <div className="mdo-success"><div className="mdo-success-icon"><CheckCircle2 size={35}/></div><h2>{finished?'¡Proyecto finalizado!':'¡Etapa '+stageNo+' finalizada!'}</h2><p>Recepción conforme registrada correctamente.</p><div className="mdo-progress"><i style={{width:(100*completed/stageCount)+'%'}}/></div><small>{completed} de {stageCount} etapas completadas</small></div>
 <hr/>
 <div className="mdo-heading"><span className="mdo-folder"><FolderCheck size={27}/></span><div><h3>{finished?'Expediente integral de respaldo':'Expediente de respaldo de esta etapa'}</h3><small>Conserva tu documentación en PDF y ZIP.</small></div></div>
 <div className="mdo-items">{items.map(item=><div key={item}><Check size={16}/><span>{item}</span></div>)}</div>
 <hr/>
 <div className="mdo-price"><div><small>{finished?'Expediente completo':'Valor por etapa'}</small><strong>{offer?.download?'Incluido':money(offer?.amountCLP)}</strong></div><small>{offer?.download?'Sin costo adicional':'Pago único'}</small></div>
 <button type="button" className="mdo-primary" disabled={loading||!canObtain} onClick={()=>onObtain(offer)}>{finished?'Obtener expediente completo':'Obtener expediente de esta etapa'}</button>
 {!finished&&<div className="mdo-wait"><div><FolderOpen size={20}/><b>¿Prefieres esperar por el expediente completo?</b></div><p>Al finalizar tu proyecto podrás obtener el expediente integral de tus {stageCount} etapas por tan solo:</p><strong>{full?.download?'Incluido':money(full?.amountCLP)}</strong><small>{premium?'Las descargas por etapa están incluidas en tu modalidad.':'Las descargas individuales tienen un valor de $4.990 por etapa.'}</small></div>}
 <PremiumNote premium={premium}/>
 <small className="mdo-note">Desde <b>Mis proyectos</b> puedes seleccionar cualquier etapa y {premium?'descargar su expediente sin costo adicional, o descargar el expediente completo.':'obtener su expediente de respaldo.'}</small>
 {offer?.reservationEnabled&&!offer?.download&&<small>Orden de prueba disponible, sin cobro ni descarga automática.</small>}{loading&&<small role="status">Consultando tu expediente…</small>}{error&&<small role="alert">{error}</small>}{!loading&&!error&&!canObtain&&<small>{offer?.download?'Exportación específica por etapa en preparación.':'Compra aún no habilitada en esta versión de prueba.'}</small>}
 <button type="button" className="mdo-secondary" onClick={onClose}>{finished?'Cerrar':'Continuar sin adquirir'}</button>
 </OfferDialog>
}
export function DossierProvisionalOffer({offer,premium=false,onClose,onObtain}){
 const full=offer.kind==='dossier',canObtain=offer.download===true&&(full||offer.stageExportEnabled===true)||offer.reservationEnabled===true&&offer.available===true
 return <OfferDialog label="Expediente provisional" onClose={onClose}>
 <div className="mdo-heading"><FolderOpen size={30}/><div><h2 className="mdo-provisional-title">Expediente de respaldo</h2><small>{full?'Proyecto completo':('Etapa '+offer.stageNo+' · '+offer.title)}</small></div></div><hr/>
 <div className="mdo-warning"><b><Clock size={20}/> Expediente provisional</b><p>{full?'Tu proyecto aún no ha finalizado.':'Esta etapa aún no ha finalizado.'} El expediente incluirá los antecedentes disponibles hasta la fecha y hora de su emisión.</p></div>
 <div className="mdo-updates"><CheckCircle2 size={25}/><div><b>Actualizaciones sin costo adicional</b><p>Podrás descargar el expediente actualizado y su versión definitiva una vez registrada la recepción conforme.</p></div></div><hr/>
 <div className="mdo-price"><div><small>{offer.download?'Derecho de descarga incluido':full?'Pago único por este proyecto':'Pago único por esta etapa'}</small><strong>{offer.download?'Sin costo adicional':money(offer.amountCLP)}</strong></div></div>
 <button type="button" className="mdo-primary" disabled={!canObtain} onClick={onObtain}>{offer.download?'Descargar expediente provisional':'Adquirir expediente'}</button>
 <PremiumNote premium={premium}/>{offer.reservationEnabled&&!offer.download&&<small>Modo de prueba: se prepara una orden sin realizar cobros.</small>}{!canObtain&&<small>{offer.download?'Exportación específica por etapa en preparación.':'Compra aún no habilitada en esta versión de prueba.'}</small>}
 <button type="button" className="mdo-secondary" onClick={onClose}>Cancelar</button></OfferDialog>
}

// Approved advisory dialog: no payment, no new entitlement and no stale document caching.
export function DossierDownloadNotice({notice,onClose,onDownload}){
 return <OfferDialog label="Descargar expediente" onClose={onClose}>
 <div className="mdx-download-head"><h2>Descargar expediente</h2><button type="button" className="mdo-close" aria-label="Cerrar" onClick={onClose}><X size={22}/></button></div>
 <div className="mdx-download-summary"><div className="mdx-download-icon"><FolderOpen size={36}/><Clock size={17}/></div><b>Expediente provisional</b><small>{notice.subtitle}</small></div>
 <p className="mdx-download-description">{notice.description}</p><hr/>
 <div className="mdo-updates"><CheckCircle2 size={24}/><div><b>Actualizaciones sin costo adicional</b><p>{notice.updates}</p></div></div>
 <button type="button" className="mdo-primary mdx-download-cta" onClick={onDownload}><Download size={18}/> Descargar expediente{notice.format==='zip'?' · ZIP':''}</button><button type="button" className="mdo-secondary" onClick={onClose}>Volver</button>
 </OfferDialog>
}
