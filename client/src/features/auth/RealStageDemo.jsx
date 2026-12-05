import {useDossierAccess,DossierDownloadButtons} from './DossierPermanentAccess.jsx'
import {StageEvidencePanel} from './StageEvidencePanel.jsx'
import {StageMessageEntry} from './StageMessageEntry.jsx'
import {DossierCompletionOffer} from './DossierOfferCards.jsx'
import {ProjectDossierScreen} from './ProjectDossierScreen.jsx'
import {dossierSelection} from './dossierDownloadPolicy.js'
import React,{useEffect,useRef,useState} from 'react'
import {CheckCircle2,Lock,Clock3} from 'lucide-react'
import {messagesRequest} from './messagesApi.js'
import {DirectStagePanel} from './DirectStagePanel.jsx'
const dateCL=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?d.split('-').reverse().join('-'):d
const clp=n=>'$'+Number(n).toLocaleString('es-CL')+' CLP'
function StageCard({stage:t,currentStage,complete}){
 const locked=!complete&&!t.fundedAt&&t.stageNo>currentStage
 const paid=!!t.fundedAt,delivered=!!t.deliveredAt,released=!!t.releasedAt
 const label=released?'Etapa finalizada · Pago liberado':paid?'Depósito registrado':locked?'Pendiente de etapa anterior':'Pendiente de depósito'
 const detail=released?'Recepción conforme · pago simulado':delivered?'Entrega notificada · pago pendiente de liberación':paid?'En ejecución · pendiente de entrega':null
 const Icon=released?CheckCircle2:locked?Lock:Clock3
 const color=released?'#16934a':paid?'#b77908':'#9299a4'
 return <div className="wf-stage" data-stage-state={released?'released':delivered?'delivered':paid?'funded':locked?'locked':'pending'} style={paid?{border:'1px solid '+(released?'#b7dfc5':'#e8cf83'),borderLeft:'3px solid '+color,borderRadius:10,padding:'10px 9px',margin:'6px 0'}:undefined}>
 <div style={{display:'flex',alignItems:'flex-start',gap:8,minWidth:0}}>
 <Icon size={21} color={color} aria-hidden="true" style={{flexShrink:0,marginTop:1}}/>
 <div><b>Etapa {t.stageNo} · {t.title}</b><small>Entrega: {dateCL(t.date)}{t.physicalPercent!=null?' · Proporción acordada del avance total: '+Number(t.physicalPercent).toLocaleString('es-CL',{maximumFractionDigits:2})+' %':''}</small><small style={{fontWeight:600,...(paid?{color}:{})}}>{label}</small>{detail&&<small>{detail}</small>}{t.fundedAt&&<small>Depósito de prueba: {new Date(t.fundedAt).toLocaleString('es-CL')}</small>}{t.deliveredAt&&<small>Entrega: {new Date(t.deliveredAt).toLocaleString('es-CL')}</small>}{t.releasedAt&&<small>Recepción: {new Date(t.releasedAt).toLocaleString('es-CL')}</small>}{Number.isFinite(t.progressPercent)&&<small>Avance informado: {t.progressPercent}%</small>}{released&&t.providerFeeDeduction>0&&<small>Tarifa MATCHTER: −{clp(t.providerFeeDeduction)} · Neto al ejecutor: {clp(t.providerNetReleased)}</small>}</div>
 </div><b style={{whiteSpace:'nowrap',flexShrink:0}}>{clp(t.amount)}</b></div>
}
function ExecutionProgress({stages}){
 const total=stages.length,started=stages.filter(t=>t.fundedAt).length
 const delivered=total>0&&stages.every(t=>t.releasedAt)
 const active=stages.some(t=>t.fundedAt&&!t.releasedAt)
 const green='#16934a',gray='#a5aab4',circumference=2*Math.PI*7
 const ring=active?'#b77908':green
 const label='Ejecución de obra · '+started+' de '+total
 return <div title="Etapas con depósito registrado; Amarillo: etapa en curso. Verde: etapa aprobada y pago liberado.">
 {delivered?<CheckCircle2 size={18} color={green} aria-hidden="true"/>:<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style={{flexShrink:0}}>
 <circle cx="9" cy="9" r="7" fill="none" stroke={gray} strokeWidth="1.6"/>
 {started>0&&total>0&&<circle cx="9" cy="9" r="7" fill="none" stroke={ring} strokeWidth="1.8" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference*(1-started/total)} transform="rotate(-90 9 9)"/>}
 <text x="9" y="9" dy=".35em" textAnchor="middle" fontSize="9" fontWeight="700" fill={started>0?ring:gray}>{started}</text>
 </svg>}<span>{label}</span></div>
}
export function RealStageDemo({context,contract,onAdvance,onComplete,projectTitle,onOpenDossier}){
 const {client,role,requestId}=context,side=role==='Cliente'?'client':'provider'
 const [state,setState]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[accepted,setAccepted]=useState(false)
 const [celebration,setCelebration]=useState(null),[offers,setOffers]=useState(null),[offerError,setOfferError]=useState(''),[offerBusy,setOfferBusy]=useState(false),[showDossier,setShowDossier]=useState(null)
 const alive=useRef(false),saving=useRef(false),loading=useRef(false),seq=useRef(0)
 const access=useDossierAccess({client,role,requestId,enabled:context.dossierEnabled&&!!state,agreementVersion:state?.agreementVersion,contractRevision:state?.contractRevision,refreshKey:state?.stages.map(t=>[t.stageNo,t.startedAt,t.deliveredAt,t.progressPercent>0,t.acceptedAt,t.releasedAt].join(':')).join('|')});
 function openDossier(selection,q){if(!q||!state||q.agreementVersion!==state.agreementVersion||q.contractRevision!==state.contractRevision)return;const selected=dossierSelection(q,selection);if(!selected||!selected.item.available&&!selected.item.download)return;const entry={selection:selected.selection,agreementVersion:state.agreementVersion,contractRevision:state.contractRevision};setCelebration(null);if(onOpenDossier)onOpenDossier(entry);else setShowDossier(entry)}
 const renderDownload=t=>{const q=access.offers,selection=dossierSelection(q,t.stageNo);return <>{q?.stageCount>1&&selection&&(selection.item.available||selection.item.download)&&<button type="button" className="mt-secondary-action" onClick={()=>openDossier(t.stageNo,q)}>Consultar expediente de la etapa {t.stageNo}</button>}<DossierDownloadButtons client={client} role={role} requestId={requestId} offers={q} selection={t.stageNo}/></>};
 async function celebrate(r,s){
  setCelebration({stageNo:s.stageNo,stageCount:r.stages.length,completed:r.stages.filter(t=>r.paymentMode==='direct'?!!t.acceptedAt:!!(t.deliveredAt&&t.releasedAt)).length,finished:r.complete===true})
  setOffers(null);setOfferError('');setOfferBusy(true)
  try{const q=await messagesRequest(client,'dossier/offers',role,undefined,{requestId});if(alive.current&&q.available&&q.agreementVersion===r.agreementVersion&&q.contractRevision===r.contractRevision)setOffers(q);else if(alive.current)setOfferError('Expediente no disponible para esta revisión.')}
  catch(e){if(alive.current)setOfferError(e.message)}finally{if(alive.current)setOfferBusy(false)}
 }
 function dismissOffer(){const complete=celebration?.finished;setCelebration(null);if(complete)onComplete?.()}
 async function load(){
  if(loading.current||saving.current)return
  loading.current=true;const ticket=++seq.current
  try{const r=await messagesRequest(client,'stages',role,undefined,{requestId})
   if(r.digest!==contract.digest)throw Error('El contrato cambió. Actualiza el documento.')
   if(alive.current&&ticket===seq.current){setState(r);setError('')}
  }catch(e){if(alive.current&&ticket===seq.current)setError(e.message)}finally{loading.current=false}
 }
 useEffect(()=>{alive.current=true;load();const timer=setInterval(load,8000);return()=>{alive.current=false;++seq.current;clearInterval(timer)}},[client,role,requestId,contract.digest])
 useEffect(()=>setAccepted(false),[state?.currentStage])
 async function save(action,s,progressPercent,details={}){
  if(saving.current)return
  if(action==='fund'&&!window.confirm('¿Registrar depósito ficticio por '+clp(s.amount)+'? No se realizará ningún cargo.'))return
  saving.current=true;++seq.current;setBusy(true);setError('')
  try{const r=await messagesRequest(client,'stages',role,{requestId,action,agreementVersion:contract.agreementVersion,contractRevision:contract.revision,digest:contract.digest,stageNo:s.stageNo,accepted:true,...(['progress','estimate'].includes(action)?{progressPercent}:{ }),...details})
   if(alive.current){setState(r);setAccepted(false);onAdvance?.();if(['release','accept'].includes(action)&&r.stages.some(t=>t.stageNo===s.stageNo&&(r.paymentMode==='direct'?!!t.acceptedAt:!!(t.deliveredAt&&t.releasedAt)))){if(context.dossierEnabled)celebrate(r,s);else if(r.complete)onComplete?.()}}
   return true
  }catch(e){if(alive.current)setError(e.message);return false}finally{saving.current=false;if(alive.current)setBusy(false)}
 }
 const s=state?.stages.find(x=>x.stageNo===state.currentStage)
 if(showDossier)return <ProjectDossierScreen client={client} role={role} requestId={requestId} project={projectTitle||contract.terms?.projectTitle||contract.terms?.title} selection={showDossier.selection} agreementVersion={showDossier.agreementVersion} contractRevision={showDossier.contractRevision} onBack={()=>{setShowDossier(null);access.refresh()}}/>
 return <section className="card wf-execution" aria-label="Seguimiento del proyecto"><div className="row sp"><h3>Seguimiento del proyecto</h3></div>
 {access.error&&<small role="alert">{access.error}</small>}
 {state&&state.paymentMode!=='direct'&&<p className="mut"><b>MATCHTER Premium · ejemplo anterior.</b> Simulación histórica de pago protegido. No existe custodia ni transferencia de fondos reales. Premium aún no está disponible para contratación.</p>}
 {!state?<p className="mut">Cargando hitos...</p>:state.paymentMode==='direct'?<DirectStagePanel context={context} state={state} side={side} busy={busy} save={save} accepted={accepted} setAccepted={setAccepted} renderDownload={renderDownload}/>:<>
 <div className="wf-progress"><div><CheckCircle2 size={18} color="#16934a"/><span>Contrato formalizado · demo</span></div><ExecutionProgress stages={state.stages}/><div><CheckCircle2 size={18} color={state.complete?'#16934a':'#a5aab4'}/><span>Recepción conforme</span></div></div>
 {state.stages.map(t=><React.Fragment key={t.stageNo}><StageCard stage={t} currentStage={state.currentStage} complete={state.complete}/>{renderDownload(t)}</React.Fragment>)}
 {state.serviceFee&&<details className="mt-ag-docs"><summary><b>Condiciones históricas de esta simulación</b></summary><small>Este contrato de prueba conserva las condiciones comerciales anteriores. En los nuevos proyectos el prestador no paga tarifa contractual.</small><p className="mut">Tarifa anterior del prestador: {clp(state.serviceFee.amount)} · {state.serviceFee.providerPaidAt?'registro de prueba efectuado':'autorización histórica de prueba'}.</p>{s?.pendingProviderFeeDeduction>0&&<p className="mut">Deducción simulada anterior: {clp(s.pendingProviderFeeDeduction)} · Neto simulado: {clp(s.amount-s.pendingProviderFeeDeduction)}.</p>}</details>}
 <div className="row sp"><span>Total contractual</span><b>{clp(state.stages.reduce((n,t)=>n+t.amount,0))}</b></div>
 {state.complete?<div className="wf-done"><CheckCircle2 size={21}/> Proyecto recibido conforme · pagos de prueba liberados.</div>:s&&<>
 {!s.fundedAt&&(side==='client'?<button type="button" className="btn" disabled={busy} onClick={()=>save('fund',s)}>Simular depósito etapa {s.stageNo} · {clp(s.amount)}</button>:<p className="mut"><Lock size={15}/> Esperando depósito simulado del cliente.</p>)}
 {s.fundedAt&&!s.deliveredAt&&(side==='provider'?<button type="button" className="btn" disabled={busy} onClick={()=>save('deliver',s)}>Notificar entrega de etapa {s.stageNo}</button>:<p className="mut">Depósito de prueba registrado. Esperando entrega de los trabajos.</p>)}
 {s.deliveredAt&&(side==='client'?<><label className="wf-confirm"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/> {s.stageNo===state.stages.length?'Recibí conforme el trabajo completo, según el contrato.':'Verifiqué la etapa y recibí conforme los trabajos acordados.'}</label><p className="mut">Al confirmar, autorizas la liberación simulada de {clp(s.amount)}.{s.pendingProviderFeeDeduction>0?' Este contrato histórico registra una deducción de prueba anterior, dejando '+clp(s.amount-s.pendingProviderFeeDeduction)+' a su favor.':''} No se transferirá dinero real.</p><button type="button" className="btn gr" disabled={busy||!accepted} onClick={()=>save('release',s)}>Confirmar entrega de etapa {s.stageNo} y liberar pago · demo</button></>:<p className="mut">Entrega notificada. En el flujo definitivo, los fondos de esta etapa se liberarán a tu cuenta bancaria cuando el cliente confirme la recepción conforme de los trabajos. En esta beta, la liberación es simulada.</p>)}
 </>}</>}
 {state&&context.dossierEnabled&&<>{access.offers?.available&&<button type="button" className="mt-secondary-action" onClick={()=>openDossier('full',access.offers)}>Consultar expediente integral</button>}<DossierDownloadButtons client={client} role={role} requestId={requestId} offers={access.offers}/></>}
 {state&&!state.dualProgress&&context.stageEvidenceAvailable&&<StageEvidencePanel key={state.digest} context={context} state={state}/>}
 {state&&context.stageMessagesAvailable&&<StageMessageEntry key={state.digest} context={context} state={state} onSaved={onAdvance}/>}
 {state&&context.onClaim&&<div style={{marginTop:12}}><button type="button" className="btn out" onClick={()=>context.onClaim(state.currentStage)}> {state.complete?'Consultar reclamos':'Presentar un reclamo'}</button></div>}
 {celebration&&<DossierCompletionOffer {...celebration} offer={celebration.finished?offers?.full:offers?.stages?.find(t=>t.stageNo===celebration.stageNo)} full={offers?.full} premium={offers?.premium===true} loading={offerBusy} error={offerError} onClose={dismissOffer} onObtain={o=>openDossier(o.kind==='stage-dossier'?o.stageNo:'full',offers)}/>}
 {error&&<p className="wf-error" role="alert">{error}</p>}</section>
}
