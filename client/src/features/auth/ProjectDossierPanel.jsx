import {FullDossierOffer} from './DossierPermanentAccess.jsx'
import {dossierDownloadAction} from './dossierDownloadPolicy.js'
import {downloadAuthorizedDossier} from './dossierDownload.js'
import {DossierTestOrderPanel} from './DossierTestOrderPanel.jsx'
import {DossierProvisionalOffer} from './DossierOfferCards.jsx'
import React,{useEffect,useState} from 'react'
import {FolderOpen,Download,Clock,ShieldCheck,CheckCircle2} from 'lucide-react'
import {messagesRequest} from './messagesApi.js'
export function ProjectDossierPanel({client,role,requestId,access,compact=false,initialSelection='full'}){
 const [provisionalOpen,setProvisionalOpen]=useState(false),[offerRevision,setOfferRevision]=useState(0)
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[offers,setOffers]=useState(null),[offerError,setOfferError]=useState(''),[selected,setSelected]=useState(String(initialSelection))
 useEffect(()=>{let live=true;setOffers(null);setOfferError('');setSelected(String(initialSelection));messagesRequest(client,'dossier/offers',role,undefined,{requestId}).then(q=>{if(live)setOffers(q)}).catch(e=>{if(live)setOfferError(e.message)});return()=>{live=false}},[client,role,requestId,initialSelection,offerRevision])
 const chosen=selected==='full'?offers?.full:offers?.stages?.find(s=>String(s.stageNo)===selected)
 const rights=chosen
 const scopeAvailable=selected==='full'||chosen?.stageExportEnabled===true
 const canDownload=rights?.download===true&&scopeAvailable
 const query={requestId,...(selected==='full'?{}:{stageNo:Number(selected),agreementVersion:offers?.agreementVersion,contractRevision:offers?.contractRevision})}
 async function download(format='pdf'){
  if(busy||!canDownload||format==='zip'&&rights?.zipEnabled!==true)return
  setBusy(true);setError('')
  try{
   await downloadAuthorizedDossier({client,role,requestId,offers,selection:selected==='full'?'full':Number(selected),format})
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <section className={compact?'mp-dossier':'card ct-form'}><div className="row" style={{gap:12,alignItems:'center'}}><FolderOpen size={36} color="#e88821"/><div><h3>Expediente integral de respaldo</h3><p className="mut">La historia documental de tu proyecto.</p></div></div>
 {selected==='full'&&<FullDossierOffer offers={offers} onAcquire={()=>{if(offers?.reservationEnabled)document.getElementById('dossier-order-'+requestId)?.scrollIntoView({block:'nearest'});else setOfferError('La contratación aún no está habilitada en esta beta.')}}/>}
 {offers?.available&&<div style={{display:'grid',gap:9}}><label>Seleccionar expediente<select disabled={busy} value={selected} onChange={e=>setSelected(e.target.value)}><option value="full">Proyecto completo · {offers.stageCount} etapas</option>{offers.stages.map(s=><option key={s.stageNo} value={s.stageNo}>Etapa {s.stageNo} · {s.title}</option>)}</select></label>
 {chosen&&<><div className="row sp"><span>{chosen.download?'Derecho de descarga incluido':'Valor del expediente'}</span><b>{chosen.download?'Sin costo adicional':'$'+chosen.amountCLP.toLocaleString('es-CL')}</b></div>
 {chosen.edition==='provisional'?<div style={{background:'#fff2e6',color:'#744000',borderRadius:10,padding:12,display:'grid',gap:6}}><b style={{display:'flex',gap:7,alignItems:'center'}}><Clock size={18}/> {chosen.stageStatus==='not_started'?'Antecedentes de la etapa · pendiente de inicio':'Expediente provisional'}</b><small>{chosen.stageStatus==='not_started'?'Incluye lo pactado para esta etapa: trabajos, fecha de entrega, monto, especificaciones disponibles y comunicaciones vinculadas.':(selected==='full'?'Tu proyecto aún no ha finalizado.':'Esta etapa aún no ha finalizado.')+' El expediente contiene los antecedentes disponibles hasta la fecha y hora de emisión.'}</small><small>Podrás descargar sus actualizaciones y su versión definitiva tras la recepción conforme, sin costo adicional.</small></div>:<div style={{display:'flex',gap:7,alignItems:'center',color:'#16934a'}}><CheckCircle2 size={18}/> Expediente definitivo · Recepción conforme</div>}
 {offers.premium&&<small style={{display:'flex',gap:6,alignItems:'center',color:'#a65200'}}><ShieldCheck size={17}/> Incluido en MATCHTER Premium</small>}
 </>}</div>}{offerError&&<small role="status">{offerError}</small>}
 {canDownload?<><p>Acuerdos, contratos, cronología, avance, pagos registrados y antecedentes compartidos de reclamos.</p><p className="mut">El informe indica las fuentes pendientes. Los pagos y firmas de prueba se identifican como tales. El archivo ZIP reúne los originales disponibles en las fuentes integradas, cuando esté habilitado.</p><button className="btn" style={{background:'#13202d'}} disabled={busy} onClick={()=>chosen?.edition==='provisional'&&chosen.stageStatus!=='not_started'?setProvisionalOpen(true):download('pdf')}><Download size={18}/> {busy?'Preparando informe…':(dossierDownloadAction(offers,selected==='full'?'full':Number(selected))?.label||'Descargar informe')+' (PDF)'}</button>{rights?.zipEnabled===true&&<button className="btn out" disabled={busy} onClick={()=>download('zip')}><Download size={18}/> Descargar expediente y originales (ZIP)</button>}</>:<p className="mut">{rights?.download&&!scopeAvailable?'Tu derecho está reconocido. La exportación específica por etapa está en preparación.':chosen?'Compra individual aún no habilitada en esta versión de prueba.':'Disponible con Premium o contratando el expediente individual.'} Puedes seguir consultando los documentos compartidos de tu proyecto.</p>}
 {chosen&&offers?.reservationEnabled&&!canDownload&&<div id={'dossier-order-'+requestId}><DossierTestOrderPanel client={client} role={role} requestId={requestId} offers={offers} chosen={chosen} selected={selected} onIncluded={()=>setOfferRevision(n=>n+1)}/></div>}
 {chosen?.edition==='provisional'&&!canDownload&&<button type="button" className="btn" style={{background:'#13202d',color:'#fff'}} onClick={()=>setProvisionalOpen(true)}>Ver expediente provisional</button>}
 {provisionalOpen&&chosen&&<DossierProvisionalOffer offer={chosen} premium={offers?.premium===true} onClose={()=>setProvisionalOpen(false)} onObtain={()=>{setProvisionalOpen(false);download('pdf')}}/>}
 {error&&<p role="alert">{error}</p>}
 </section>
}
