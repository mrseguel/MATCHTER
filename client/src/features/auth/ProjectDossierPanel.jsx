import React,{useEffect,useRef,useState} from 'react'
import {FolderOpen,Check,ShieldCheck} from 'lucide-react'
import {compactDossierBenefits,compactStageDossierBenefits,dossierSelection,dossierStageChoices,dossierDownloadNotice} from './dossierDownloadPolicy.js'
import {downloadAuthorizedDossier} from './dossierDownload.js'
import {DossierDownloadNotice} from './DossierOfferCards.jsx'
import {DossierTestOrderPanel} from './DossierTestOrderPanel.jsx'
import {messagesRequest} from './messagesApi.js'
import './dossierCheckout.css'
const money=n=>'$'+n.toLocaleString('es-CL')
export function ProjectDossierPanel({client,role,requestId,compact=false,initialSelection='full'}){
 const [offers,setOffers]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[stage,setStage]=useState(''),[checkout,setCheckout]=useState(null),[revision,setRevision]=useState(0),[notice,setNotice]=useState(''),[pendingDownload,setPendingDownload]=useState(null)
 const running=useRef(false)
 useEffect(()=>{let live=true;setOffers(null);setError('');setStage('');setCheckout(null);setNotice('');setPendingDownload(null);messagesRequest(client,'dossier/offers',role,undefined,{requestId}).then(q=>{if(!live)return;setOffers(q);const choices=dossierStageChoices(q);setStage(choices.find(x=>x.selection===String(initialSelection))?.selection||choices[0]?.selection||'')}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[client,role,requestId,initialSelection,revision])
 const full=dossierSelection(offers,'full')?.item,choices=dossierStageChoices(offers),individual=choices.find(x=>x.selection===stage)?.item,selected=dossierSelection(offers,checkout??'full')
 const included=full?.download===true
 const available=offers?.reservationEnabled===true
 async function view(selection,confirmed=false){const q=dossierSelection(offers,selection);if(running.current||!q?.item.download||q.selection!=='full'&&!q.item.stageExportEnabled)return;const scope=q.selection==='full'?'full':Number(q.selection);if(!confirmed&&dossierDownloadNotice(offers,scope)){setPendingDownload(scope);return}setPendingDownload(null);running.current=true;setBusy(true);setError('');try{await downloadAuthorizedDossier({client,role,requestId,offers,selection:q.selection==='full'?'full':Number(q.selection),format:'pdf',view:true})}catch(e){setError(e.message)}finally{running.current=false;setBusy(false)}}
 function acquire(selection){const q=dossierSelection(offers,selection);if(!q||q.item.download||!available||!q.item.available)return;setNotice('');setCheckout(q.selection)}
 return <section className={(compact?'mp-dossier':'card ct-form')+' mdx-offer'} aria-label="Expediente integral de respaldo">
 <div className="mdx-heading"><FolderOpen size={36} color="#e88821"/><div><h3>Expediente integral de respaldo</h3><p className="mut">La historia documental de tu proyecto.</p></div></div>
 {included?<button type="button" className="mdx-primary" disabled={busy} onClick={()=>view('full')}>Ver expediente</button>:!offers?<p className="mut" role="status">{error?'No se pudo consultar el expediente.':'Consultando expediente…'}</p>:!offers.available?<p className="mut">{offers.reason||'Disponible después de formalizar el contrato.'}</p>:!full?<p role="alert">No se pudo verificar el precio del expediente.</p>:<>
 <hr/><div className="mdx-price"><div><b>Proyecto completo</b><small>{offers.stageCount} {offers.stageCount===1?'etapa':'etapas'} · Pago único</small></div><strong>{money(full.amountCLP)}</strong></div>
 <div className="mdx-benefits">{compactDossierBenefits.map(text=><div key={text}><Check size={17} color="#16934a"/><span>{text}</span></div>)}</div>
 <button type="button" className="mdx-primary" disabled={busy||!available||!full.available} onClick={()=>acquire('full')}>Adquirir expediente</button>
 <div className="mdx-premium"><ShieldCheck size={17}/> Incluido en MATCHTER Premium</div>
 {offers.stageCount>1&&<><hr/><div><b>¿Solo necesitas una etapa?</b><p className="mut">Adquiere únicamente el respaldo de la etapa que necesitas.</p></div>
 <div className="mdx-benefits">{compactStageDossierBenefits.map(text=><div key={text}><Check size={17} color="#16934a"/><span>{text}</span></div>)}</div>
 <select className="mdx-select" aria-label="Seleccionar etapa" value={stage} disabled={busy||!choices.length} onChange={e=>setStage(e.target.value)}>{choices.map(({selection,item})=><option key={selection} value={selection}>Etapa {item.stageNo} · {item.title}</option>)}</select>
 {individual?<><div className="mdx-price"><small>Valor por etapa</small><strong>{individual.download?'Incluido':money(individual.amountCLP)}</strong></div><button type="button" className={individual.download?'mdx-secondary':'mdx-stage-acquire'} disabled={busy||(!individual.download&&(!available||!individual.available))||individual.download&&!individual.stageExportEnabled} onClick={()=>individual.download?view(stage):acquire(stage)}>{individual.download?'Ver expediente de la etapa':'Adquirir etapa'}</button></>:<small role="alert">No se pudo verificar el precio de esta etapa.</small>}</>}
 {!available&&<small className="mut">La contratación aún no está habilitada en esta beta.</small>}
 {notice&&<small role="status">{notice}</small>}
 </>}
 {error&&<><small role="alert">{error}</small>{!offers&&<button type="button" className="mdx-secondary" onClick={()=>setRevision(n=>n+1)}>Reintentar</button>}</>}
 {checkout!==null&&selected&&!selected.item.download&&available&&<DossierTestOrderPanel key={requestId+':'+checkout} client={client} role={role} requestId={requestId} offers={offers} chosen={selected.item} selected={selected.selection} onClose={()=>setCheckout(null)} onSelected={provider=>{setCheckout(null);setNotice('Medio seleccionado: '+provider+'. Pago aún no iniciado.')}} onIncluded={()=>{setCheckout(null);setRevision(n=>n+1)}}/>}
 {pendingDownload!==null&&dossierDownloadNotice(offers,pendingDownload)&&<DossierDownloadNotice notice={dossierDownloadNotice(offers,pendingDownload)} onClose={()=>setPendingDownload(null)} onDownload={()=>view(pendingDownload,true)}/>}
 </section>
}
