import React,{useEffect,useId,useRef,useState} from 'react'
import {FileText,ShieldCheck,CheckCircle2,PenLine,Info,X,Clock} from 'lucide-react'
import {ContractDocument as PreservedContractDocument} from '../contracts/ContractFormal.jsx'
import {messagesRequest} from './messagesApi.js'
import {PaymentMethodChoice} from './PaymentMethodChoice.jsx'
import {RealStageDemo} from './RealStageDemo.jsx'
import {ApprovedModalities,ProviderModalityInfo} from '../contracts/ApprovedModalities.jsx'
// Preserve the existing approved contract renderer; only pass the unsigned text before payment.
function ContractDocument({unsignedPreview=false,job,...props}){
 const safeJob=unsignedPreview?{...job,formal:{...job.formal,signatures:{},notary:false,notaryAt:null}}:job;
 return <>{unsignedPreview&&<p className="mut">Texto del contrato · sin representación de firmas. Puedes conservar las condiciones. El documento de demostración con ambas firmas registradas se habilita tras el pago de prueba.</p>}<PreservedContractDocument {...props} job={safeJob}/></>
}
const economicAmountStyle={display:'block',fontSize:22,fontWeight:700,lineHeight:'1.2',fontFamily:'inherit',fontVariantNumeric:'tabular-nums',WebkitTextSizeAdjust:'100%',textSizeAdjust:'100%',color:'var(--tx)'}
const feeButtonStyle={width:'100%',padding:'9px 14px',fontSize:13,minHeight:40,lineHeight:1.3}
const options=[['simple','Firmar contrato simple','Firma simple · sin costo notarial.'],['notary','Firmar y autorizar ante notario','Solo por acuerdo mutuo. El costo se acuerda entre las partes.']]
function FeeInformation({bilateral,amount}){
 const id=useId(),anchor=useRef(null),trigger=useRef(null),lastHint=useRef(0),timer=useRef(null)
 const [hint,setHint]=useState(false),[hover,setHover]=useState(false),[pinned,setPinned]=useState(false),[room,setRoom]=useState(0)
 const open=hover||pinned
 useEffect(()=>{
  const measure=()=>{if(anchor.current&&trigger.current)setRoom(Math.max(0,Math.floor(anchor.current.getBoundingClientRect().right-trigger.current.getBoundingClientRect().right-8)))}
  measure()
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(measure):null
  if(anchor.current)observer?.observe(anchor.current)
  if(trigger.current)observer?.observe(trigger.current)
  window.addEventListener('resize',measure)
  return ()=>{observer?.disconnect();window.removeEventListener('resize',measure)}
 },[])
 useEffect(()=>{
  const node=anchor.current
  if(!node||typeof IntersectionObserver==='undefined')return
  const observer=new IntersectionObserver(([entry])=>{
   clearTimeout(timer.current)
   if(!entry.isIntersecting){setHint(false);setHover(false);setPinned(false);return}
   const now=Date.now()
   if(now-lastHint.current<6000)return
   lastHint.current=now;setHint(true);timer.current=setTimeout(()=>setHint(false),4000)
  },{threshold:0.6})
  observer.observe(node)
  return ()=>{observer.disconnect();clearTimeout(timer.current)}
 },[])
 useEffect(()=>{
  if(!open)return
  setHint(false)
  const outside=e=>{if(!anchor.current?.contains(e.target)){setPinned(false);setHover(false)}}
  const escape=e=>{if(e.key==='Escape'){setPinned(false);setHover(false);trigger.current?.focus()}}
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape)
  return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}
 },[open])
 const dismiss=()=>{setPinned(false);setHover(false);setHint(false)}
 return <div ref={anchor} style={{position:'relative',display:'flex',flexWrap:'wrap',alignItems:'center',gap:5,minWidth:0}} onPointerLeave={e=>{if(e.pointerType==='mouse')setHover(false)}}>
  <span style={{display:'inline-flex',alignItems:'center',gap:5,flexShrink:0,maxWidth:'100%'}}><span className="mut" style={{margin:0,lineHeight:1.3}}>Tarifa de servicio MATCHTER</span>
  <button ref={trigger} type="button" aria-label="Conoce qué incluye tu tarifa" aria-expanded={open} aria-controls={id} style={{display:'inline-flex',alignItems:'center',justifyContent:'center',background:'transparent',color:'#e87922',padding:3,border:0,cursor:'pointer',flexShrink:0}} onPointerEnter={e=>{if(e.pointerType==='mouse'){setHover(true);setHint(false)}}} onClick={()=>{if(pinned)dismiss();else{setPinned(true);setHint(false)}}}><Info size={19}/></button></span>
  {hint&&!open&&<span aria-hidden="true" style={{position:'relative',display:'inline-block',maxWidth:'100%',background:'#fff4e9',color:'#9a4b10',border:'1px solid #f4bf91',borderRadius:8,padding:'4px 8px',fontSize:11,fontWeight:600,boxShadow:'0 3px 12px #0002',pointerEvents:'none'}}>Conoce qué incluye tu tarifa</span>}
  {open&&<div id={id} role="region" aria-label="Detalle de tarifa MATCHTER" style={{...(room>=260?{position:'absolute',top:0,right:0,zIndex:30,width:Math.min(room,340)}:{position:'relative',flexBasis:'100%',width:'100%'}),maxWidth:340,boxSizing:'border-box',background:'var(--card,#fff)',color:'var(--tx,#202124)',border:'1px solid #e87922',borderRadius:12,padding:12,boxShadow:'0 6px 20px #0003',fontSize:13,lineHeight:1.45}}>
   <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><b>¿Qué incluye tu tarifa?</b><button type="button" aria-label="Cerrar detalle" style={{background:'transparent',color:'inherit',border:0,padding:3,cursor:'pointer'}} onClick={dismiss}><X size={17}/></button></div>
   <p style={{margin:'6px 0'}}>La tarifa remunera la conexión, los acuerdos, la gestión documental y la formalización del contrato.</p>
   <p style={{margin:'6px 0'}}>El seguimiento, la coordinación de pagos y la mediación son prestaciones complementarias incluidas sin costo adicional de gestión, según disponibilidad.</p>
   {bilateral&&<p style={{margin:'6px 0'}}>Cada parte paga su propia tarifa de {amount}, una sola vez por contrato.</p>}
   <button type="button" className="chip" style={{marginTop:4}} onClick={dismiss}>Entendido</button>
  </div>}
 </div>
}
function CounterpartyFeeStatus({party,confirmed,canContact}){
 const autoOpen=!confirmed&&canContact
 const id=useId(),[open,setOpen]=useState(autoOpen),anchor=useRef(null),trigger=useRef(null)
 useEffect(()=>{setOpen(autoOpen)},[party,autoOpen])
 useEffect(()=>{
  if(!open||confirmed)return
  const outside=e=>{if(!anchor.current?.contains(e.target))setOpen(false)}
  const escape=e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}}
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape)
  return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}
 },[open,confirmed])
 const client=party==='Cliente',company=party==='Empresa',professional=party==='Profesional',trade=party==='Maestro/contratista'||party==='Maestro o contratista'
 const label=client?'del cliente':company?'de la empresa':professional?'del profesional':trade?'del maestro o contratista':'de la contraparte'
 const subject=client?'El cliente':company?'La empresa':professional?'El profesional':trade?'El maestro o contratista':'La contraparte'
 const status='Tarifa '+label+(confirmed?(client?' pagada y confirmada':' confirmada'):' pendiente de confirmación')
 const detail=!canContact?'El pago de las tarifas se habilita cuando ambas partes hayan firmado el contrato.':subject+(client?' aún no ha realizado el pago de su tarifa MATCHTER.':' aún no ha completado este trámite.')+' Puedes '+(company||!client&&!professional&&!trade?'contactarla':'contactarlo')+' a través de esta conversación para coordinar '+(client?'el pago':'su confirmación')+' y avanzar a la siguiente etapa.'
 const close=()=>{setOpen(false);trigger.current?.focus()}
 return <div ref={anchor} style={{position:'relative',minWidth:0}}>
  <div className="ct-status" style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><span style={{display:'flex',alignItems:'center',gap:6,color:confirmed?'#15803d':'#a65d16',fontWeight:600,minWidth:0}}>{confirmed?<CheckCircle2 size={17} style={{flexShrink:0}}/>:<Clock size={17} style={{flexShrink:0}}/>}{status}</span>{!confirmed&&<button ref={trigger} type="button" aria-label={'Información: '+status} aria-expanded={open} aria-controls={open?id:undefined} style={{display:'inline-flex',alignItems:'center',justifyContent:'center',background:'transparent',color:'#e87922',padding:3,border:0,cursor:'pointer',flexShrink:0}} onClick={()=>setOpen(v=>!v)}><Info size={19}/></button>}</div>
  {!confirmed&&open&&<div id={id} role="region" aria-label="Información sobre la tarifa de la contraparte" style={{position:'absolute',top:'calc(100% + 4px)',right:0,zIndex:30,width:'min(100%, 340px)',boxSizing:'border-box',background:'var(--card,#fff)',color:'var(--tx,#202124)',border:'1px solid #e87922',borderRadius:12,padding:12,boxShadow:'0 6px 20px #0003',fontSize:14,lineHeight:1.5}}>
   <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><Info size={22} color="#e87922"/><button type="button" aria-label="Cerrar información" style={{display:'inline-flex',background:'transparent',color:'inherit',border:0,padding:6,cursor:'pointer'}} onClick={close}><X size={19}/></button></div><p style={{margin:'8px 0 0'}}>{detail}</p>
  </div>}
 </div>
}
export function RealContractDemo({context,agreement,onAdvance,standalone=false,notaryOnly=false,documentOnly=false}){
 const {client,role,requestId}=context,side=role==='Cliente'?'client':'provider'
 const [upgrade,setUpgrade]=useState(false),[fee,setFee]=useState(null),[contract,setContract]=useState(null),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const [feeCheckout,setFeeCheckout]=useState(null)
 const [modalityV3,setModalityV3]=useState(false),[premiumInterest,setPremiumInterest]=useState(false),[prepayOpen,setPrepayOpen]=useState(false)
 const [proposeNotary,setProposeNotary]=useState(false),[payer,setPayer]=useState('')
 const [accepted,setAccepted]=useState(false),[front,setFront]=useState(false),[back,setBack]=useState(false),[selfie,setSelfie]=useState(false),[drawn,setDrawn]=useState(false)
 const alive=useRef(false),seq=useRef(0),saving=useRef(false),loading=useRef(false),cv=useRef(null),drawing=useRef(false)
 const clear=()=>{cv.current?.getContext('2d')?.clearRect(0,0,600,200);setDrawn(false)}
 useEffect(()=>{setAccepted(false);setFront(false);setBack(false);setSelfie(false);clear()},[contract?.digest])
 async function load(){
  if(loading.current||saving.current)return
  loading.current=true;const ticket=++seq.current
  try{const r=await messagesRequest(client,'contract',role,undefined,{requestId})
   if(r.agreementVersion!==agreement.version)throw Error('El acuerdo cambió. Vuelve a abrir el documento.')
   if(alive.current&&ticket===seq.current){setContract(r.contract);setUpgrade(r.feeUpgradeRequired===true);setFee(r.serviceFee||r.contract?.terms?.serviceFee||null);setModalityV3(r.modalityV3===true);setPremiumInterest(r.premiumInterestRecorded===true);setLoaded(true);setError('')}
  }catch(e){if(alive.current&&ticket===seq.current)setError(e.message)}
  finally{loading.current=false}
 }
 useEffect(()=>{alive.current=true;load();const timer=setInterval(load,8000);return()=>{alive.current=false;++seq.current;clearInterval(timer)}},[client,role,requestId,agreement.version])
 async function save(action,extra){
  if(saving.current)return
  saving.current=true;++seq.current;setBusy(true);setError('')
  try{const r=await messagesRequest(client,'contract',role,{requestId,action,agreementVersion:agreement.version,expectedRevision:contract?.revision||0,...extra})
   if(alive.current){setContract(r.contract);setUpgrade(false);setFee(r.serviceFee||r.contract?.terms?.serviceFee||null);setModalityV3(r.modalityV3===true);setPremiumInterest(r.premiumInterestRecorded===true);setLoaded(true);onAdvance?.();return true}
  }catch(e){if(alive.current)setError(e.message);return false}
  finally{saving.current=false;if(alive.current)setBusy(false)}
 }
 const locked=!!(contract?.confirmed?.client||contract?.confirmed?.provider),complete=!!(contract?.confirmed?.client&&contract?.confirmed?.provider)
 const arrangement=contract?.terms?.notaryArrangement,notaryReady=contract?.mode!=='notary'||!!(arrangement&&contract.notaryAcceptedAt)
 const terms=contract?.terms,job={id:requestId+'-v'+(contract?.revision||0),project:agreement.data.title,paid:0,formal:contract?{mode:contract.mode,terms,signatures:modalityV3&&!contract.serviceFeePaidAt?{}:Object.fromEntries(Object.entries(contract.confirmed).filter(([,v])=>v).map(([k,v])=>[k,{at:v}])),notary:!!contract.notaryDemo?.authorizedAt,notaryAt:contract.notaryDemo?.authorizedAt}:undefined}
 const money=n=>Number(n).toLocaleString('es-CL',{style:'currency',currency:'CLP'})
 const direct=contract?.terms?.paymentMode==='direct'||fee?.paymentMode==='direct'
 const bilateral=fee?.version===2,providerPending=bilateral&&(direct?!contract?.providerFeePaidAt:(!contract?.providerFeeMode||contract.providerFeeMode==='upfront'&&!contract.providerFeePaidAt))
 const feePending=!!fee&&(!contract?.serviceFeePaidAt||providerPending)
 const pos=e=>{const r=cv.current.getBoundingClientRect();return [(e.clientX-r.left)*600/r.width,(e.clientY-r.top)*200/r.height]}
 if(loaded&&modalityV3&&!contract&&!documentOnly&&!notaryOnly){
  if(side==='provider')return <><ProviderModalityInfo/>{error&&<p role="alert">{error}</p>}</>;
  return <><ApprovedModalities role={role} amount={fee?.contractTotal} busy={busy} interestRecorded={premiumInterest} onSelectBasic={()=>save('selectBasicDemo',{})} onInterest={()=>save('registerPremiumInterest',{})}/>{error&&<p role="alert">{error}</p>}</>;
 }
 if(loaded&&modalityV3&&contract&&complete&&!contract.serviceFeePaidAt&&!documentOnly&&!notaryOnly)return <section className="card ct-sign" style={{display:'grid',gap:12}}><h3><FileText size={22}/> Firmas registradas</h3>{['client','provider'].map(k=><div className="ct-status" key={k}><CheckCircle2 size={19} color="#16934a"/><span>{k==='client'?'Firma del cliente':'Firma del prestador de servicios'}</span><b>Confirmada · demo</b></div>)}<div className="ct-fee-summary"><h4><ShieldCheck size={20}/> Activación pendiente</h4><p>Ambas partes han registrado sus firmas. Activa los servicios de gestión contractual y seguimiento de tu proyecto.</p><small>MATCHTER Básico</small><b style={economicAmountStyle}>{money(fee.amount)}</b><small>Pago único por proyecto · exclusivamente a cargo del cliente.</small><p className="mut">Simulación: no se realizará ningún cobro real.</p></div>{side==='client'?(!prepayOpen?<button type="button" className="btn" disabled={busy} onClick={()=>setPrepayOpen(true)}>Pagar y activar mi proyecto</button>:<PaymentMethodChoice amount={fee.amount} busy={busy} title="Pagar modalidad Básica" confirmLabel="Confirmar pago de prueba" onCancel={()=>setPrepayOpen(false)} onConfirm={async()=>{if(await save('payServiceFeeDemo',{digest:contract.digest,accepted:true,demoAmount:fee.amount}))setPrepayOpen(false)}}/>):<p className="mut">Esperando el pago de prueba del cliente. Tu tarifa contractual es $0.</p>}<details><summary>Consultar texto del contrato</summary><ContractDocument unsignedPreview job={job} client={{name:terms.client}} provider={{name:terms.provider}} stages={agreement.data.stages}/></details>{error&&<p role="alert">{error}</p>}</section>;
 if(documentOnly)return <div className="ct-form">{error&&<p role="alert">{error}</p>}{!loaded?<p role="status">Consultando contrato…</p>:!contract?<p className="mut">Todavía no existe un contrato escrito. Puedes prepararlo desde Ver proyecto.</p>:<><ContractDocument unsignedPreview={modalityV3&&!contract.serviceFeePaidAt} job={job} client={{name:terms.client}} provider={{name:terms.provider}} stages={agreement.data.stages}/>{['client','provider'].map(k=><div className="ct-status" key={k}><CheckCircle2 size={19} color={contract.confirmed[k]?'#16934a':'#a5a5a5'}/><span>{k==='client'?'Cliente':(context.providerLabel||'Contraparte')}</span><b>{contract.confirmed[k]?'Firma registrada · demo':'Firma pendiente'}</b></div>)}</>}</div>;
 return <div className="card ct-sign"><div className="row sp"><h3><ShieldCheck size={21}/> Respaldo del acuerdo</h3></div>
 <p className="mut">Beta de prueba · acuerdo versión {agreement.version}. El contrato escrito es obligatorio. No constituye firma legal, autorización notarial ni orden de pago. Usa exclusivamente antecedentes y trazos ficticios.</p>
 {!loaded?<p className="mut">Cargando documento…</p>:<>
 {!notaryOnly&&modalityV3&&contract?.serviceFeePaidAt&&(side==='provider'?<ProviderModalityInfo selected paid/>:<div className="ct-success"><CheckCircle2 size={18}/> Modalidad Básica · tarifa de $4.990 registrada en prueba</div>)}
 {!notaryOnly&&fee&&direct&&<section className="ct-fee-summary" aria-label="Modalidad de contratación"><h4>Modalidad de contratación</h4><div className="ct-success"><CheckCircle2 size={18}/> Contratación directa · sin resguardo de fondos</div><p className="mut">El seguimiento, los reclamos y la mediación se mantienen. Los pagos de los trabajos se realizan directamente entre las partes.</p>{!contract&&<p className="mut">El resguardo de fondos no está disponible en esta versión.</p>}</section>}
 {!notaryOnly&&fee&&direct&&<div className="ct-fee-summary ct-economic-summary" style={{display:'grid',gap:8,padding:12}}><h4 style={{margin:0}}>Resumen del proyecto</h4><span className="mut">Valor contractual total · informativo</span><span className="ct-economic-amount" style={economicAmountStyle}>{money(fee.contractTotal)}</span>{agreement.data.stages.map(([title,date,amount,percent],i)=><div key={i} className="row sp"><span>Etapa {i+1} · {title}<small style={{display:'block'}}>{date}{percent!=null?' · '+percent+' % de avance físico contractual':''}</small></span><b>{money(amount)}</b></div>)}<p className="mut">Los pagos de los trabajos se acuerdan directamente entre las partes. MATCHTER no resguarda ni libera estos fondos.</p></div>}
 {!notaryOnly&&fee&&!modalityV3&&<div className="ct-fee-summary ct-economic-summary" style={{display:'flex',flexDirection:'column',gap:8,padding:12}}><h4 style={{margin:0,lineHeight:1.3}}>{direct?'Tarifa por servicio MATCHTER':'Resumen económico del contrato'}</h4>{!direct&&<div style={{padding:'6px 0',borderBottom:'1px solid #dce1e7',display:'grid',gap:2}}><span className="mut" style={{margin:0,lineHeight:1.3}}>Valor contractual total de la obra</span><span className="ct-economic-amount" style={economicAmountStyle}>{money(fee.contractTotal)}</span></div>}<div style={{padding:'0 0 6px',borderBottom:'1px solid #dce1e7',display:'grid',gap:2}}>{!bilateral&&side==='provider'?<span className="mut" style={{margin:0,lineHeight:1.3}}>Tarifa de servicio MATCHTER (cliente)</span>:<FeeInformation key={requestId+role} bilateral={bilateral} amount={money(fee.amount)}/>}<span className="ct-economic-amount" style={economicAmountStyle}>{money(fee.amount)}</span><span className="mut" style={{margin:0,lineHeight:1.3}}>Pago único e individual por contrato.</span></div>{!direct&&<div style={{display:'grid',gap:2}}><span className="mut" style={{margin:0,lineHeight:1.3}}>{side==='client'?'Total obra + gestión':bilateral?'Ingreso de obra descontando tu tarifa':'Valor a recibir por la obra'}</span><b style={{fontSize:24,lineHeight:1.2,color:'#e87922'}}>{money(side==='client'?fee.combinedTotal:bilateral?fee.providerNet:fee.contractTotal)}</b></div>}<p style={{margin:0,color:'#b42318',fontSize:13,fontWeight:600,lineHeight:1.4}}>Una vez prestados los servicios de gestión y formalizado el contrato, el solo hecho de decidir no iniciar o continuar los trabajos contratados a través de MATCHTER no será causal de devolución de la tarifa de servicio. Consulta las condiciones de devolución del contrato.</p><p style={{margin:0,lineHeight:1.35,fontSize:13}}><b>No incluye eventuales costos notariales.</b></p><p className="mut" style={{margin:0,lineHeight:1.35}}>Simulación; no se realizan cobros reales.</p><div style={{display:'flex',flexDirection:'column',gap:12,marginTop:10,paddingTop:12,borderTop:'1px solid var(--line,#dce1e7)'}}>{upgrade?<p className="mut">Selecciona nuevamente la modalidad contractual para actualizar el borrador al modelo bilateral antes de firmar.</p>:<>{side==='client'&&<div className="ct-status"><span>Pago de tu tarifa MATCHTER</span><b>{contract?.serviceFeePaidAt?'✓ Pagada · demo':'Pendiente'}</b></div>}{complete&&side==='client'&&!contract?.serviceFeePaidAt&&<button type="button" className="btn" style={feeButtonStyle} disabled={busy} onClick={()=>setFeeCheckout({action:'payServiceFeeDemo',digest:contract.digest})}>{direct?'Pagar tarifa por servicio · demo':'Simular pago tarifa MATCHTER'} · {money(fee.amount)}</button>}{bilateral&&side==='provider'&&<><div className="ct-status"><span>Pago de tu tarifa MATCHTER</span><b>{contract?.providerFeePaidAt?'✓ Pagada · demo':contract?.providerFeeMode==='deferred'?'Descuento autorizado':'Pendiente'}</b></div>{contract?.providerFeeMode==='deferred'&&<p className="mut">El descuento se hará del primer pago por los trabajos.</p>}{complete&&side==='provider'&&!contract?.providerFeeMode&&<div style={{display:'flex',flexDirection:'column',gap:9,marginTop:4}}><button type="button" className="btn" style={feeButtonStyle} disabled={busy} onClick={()=>setFeeCheckout({action:'payProviderFeeDemo',digest:contract.digest})}>{direct?'Pagar tarifa por servicio':'Pagar ahora'} · {money(fee.amount)} · demo</button>{!direct&&(fee.deferAvailable?<button type="button" className="btn out" style={feeButtonStyle} disabled={busy} onClick={()=>{if(window.confirm('¿Autorizar el descuento de '+money(fee.amount)+' de tu primer pago por los trabajos? Solo simulación.'))save('deferProviderFeeDemo',{digest:contract.digest,accepted:true})}}>Descontar de mi primer pago</button>:<p className="mut">Ninguna etapa cubre la tarifa completa. Para este contrato solo está disponible el pago directo.</p>)}</div>}</>}{!complete&&<p className="mut">El pago de las tarifas se realiza una vez que ambas partes hayan firmado el contrato. {side==='provider'&&bilateral&&!direct&&fee.deferAvailable?' También puedes optar por el descuento de tu tarifa al recibir el pago de los trabajos.':''}</p>}{side==='provider'?<CounterpartyFeeStatus key={requestId+role} party="Cliente" confirmed={!!contract?.serviceFeePaidAt} canContact={complete}/>:bilateral&&<CounterpartyFeeStatus key={requestId+role} party={context.providerLabel} confirmed={!providerPending} canContact={complete}/>}
 {feeCheckout&&complete&&feeCheckout.digest===contract?.digest&&(side==='client'?!contract.serviceFeePaidAt:bilateral&&!contract.providerFeeMode)&&<PaymentMethodChoice key={feeCheckout.digest+side} amount={fee.amount} busy={busy} onCancel={()=>setFeeCheckout(null)} onConfirm={async()=>{await save(feeCheckout.action,{digest:contract.digest,accepted:true,demoAmount:fee.amount});setFeeCheckout(null)}}/>}
 {bilateral&&complete&&!feePending&&<div className="ct-success"><CheckCircle2 size={18}/>Ambas tarifas confirmadas</div>}</>}</div></div>}
 {!notaryOnly&&!locked&&<div className="ct-options">{options.map(([mode,title,desc])=><button type="button" className={'ct-option '+(contract?.mode===mode?'selected':'')} disabled={busy} key={mode} onClick={()=>{if(mode==='notary'){setPayer(arrangement?.payer||'');setProposeNotary(true)}else{setProposeNotary(false);save('choose',{mode})}}}><FileText size={20}/><span><b>{title}</b><small>{desc}</small></span>{contract?.mode===mode&&<CheckCircle2 size={19}/>}</button>)}</div>}
 {!notaryOnly&&proposeNotary&&!locked&&<form className="ct-form" onSubmit={e=>{e.preventDefault();if(!payer||busy)return;save('choose',{mode:'notary',payer});setProposeNotary(false)}}><h4>Proponer contrato notarial</h4><p className="mut">El pago se acuerda entre las partes. La contraparte deberá aceptar esta propuesta. El importe definitivo se informará antes de cualquier cobro; aquí no se realiza ningún pago.</p><label>¿Quién paga el costo total del trámite?<select required value={payer} onChange={e=>setPayer(e.target.value)}><option value="">Seleccionar responsable</option><option value="client">Cliente</option><option value="provider">{context.providerLabel||'Contraparte'}</option></select></label><button className="btn" disabled={busy||!payer}>Enviar propuesta notarial</button><button type="button" className="btn out" onClick={()=>setProposeNotary(false)}>Cancelar</button></form>}
 {contract&&!upgrade&&<><div className="tag">Documento versión {contract.revision} · {options.find(o=>o[0]===contract.mode)?.[1]}</div>
 {!notaryOnly&&contract.mode==='notary'&&<div className="ct-fee-summary"><b>Acuerdo del costo notarial</b><p>Responsable del costo total: {arrangement?.payer==='client'?'Cliente':arrangement?.payer==='provider'?(context.providerLabel||'Contraparte'):'Por definir'}</p><p className="mut">Tarifa pendiente de cotización · sin cobro en esta beta.</p><div className="wf-status"><span>Cliente: {arrangement&&(arrangement.proposedBy==='client'||contract.notaryAcceptedAt)?'✓ Conforme':'Pendiente'}</span><span>{context.providerLabel||'Contraparte'}: {arrangement&&(arrangement.proposedBy==='provider'||contract.notaryAcceptedAt)?'✓ Conforme':'Pendiente'}</span></div>{arrangement&&!contract.notaryAcceptedAt&&arrangement.proposedBy!==side&&<button type="button" className="btn" disabled={busy} onClick={()=>save('acceptNotary',{digest:contract.digest})}>Aceptar modalidad y responsable del pago</button>}{!notaryReady&&!locked&&<><p className="mut">{arrangement?.proposedBy===side?'Esperando aceptación de la contraparte.':'Se requiere acuerdo de ambas partes antes de firmar.'}</p><button type="button" className="btn out" disabled={busy} onClick={()=>{setProposeNotary(false);save('choose',{mode:'simple'})}}>Continuar con contrato simple · sin costo notarial</button></>}</div>}
 {!notaryOnly&&<><ContractDocument unsignedPreview={modalityV3&&!contract.serviceFeePaidAt} job={job} client={{name:terms.client}} provider={{name:terms.provider}} stages={agreement.data.stages}/>
 {['client','provider'].map(k=><div className="ct-status" key={k}><CheckCircle2 size={19} color={contract.confirmed[k]?'#16934a':'#a5a5a5'}/><span>{k==='client'?'Cliente':(context.providerLabel||'Contraparte')}</span><b>{contract.confirmed[k]?'Confirmado · demo':'Pendiente'}</b></div>)}
 {notaryReady&&!contract.confirmed[side]&&<div className="ct-form">
 <h4>Identidad y firma de prueba</h4><p className="mut">No subas documentos ni dibujes tu firma real. El trazo ficticio permanece en el navegador; solo se registra la confirmación de prueba.</p><div className="ct-actions"><button type="button" className="btn out" disabled={busy} onClick={()=>setFront(true)}>{front?'✓ Anverso de prueba':'Cédula demo · anverso'}</button><button type="button" className="btn out" disabled={busy} onClick={()=>setBack(true)}>{back?'✓ Reverso de prueba':'Cédula demo · reverso'}</button><button type="button" className="btn out" disabled={busy} onClick={()=>setSelfie(true)}>{selfie?'✓ Rostro y cédula de prueba':'Rostro junto al carnet · demo'}</button></div><p className="mut">Simula el anverso, reverso y una fotografía cercana del titular sosteniendo el carnet, con buena iluminación. No se captura ni verifica identidad real.</p><div className="row sp"><b>Firma electrónica simple</b><button type="button" className="chip" onClick={clear}>Limpiar</button></div><p className="mut">En la versión definitiva, procura que tu firma coincida con la de tu cédula de identidad. Para esta beta, dibuja exclusivamente una firma ficticia.</p><canvas ref={cv} className="ct-canvas" width="600" height="200" onPointerDown={e=>{if(busy)return;drawing.current=true;const c=cv.current.getContext('2d');c.lineWidth=3;c.strokeStyle='#142c60';c.lineCap='round';c.beginPath();c.moveTo(...pos(e));e.currentTarget.setPointerCapture?.(e.pointerId)}} onPointerMove={e=>{if(!drawing.current)return;const c=cv.current.getContext('2d');c.lineTo(...pos(e));c.stroke();setDrawn(true)}} onPointerUp={()=>drawing.current=false} onPointerCancel={()=>drawing.current=false}/>
 <label className="ct-consent"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/> He revisado el documento y acepto simular mi firma, sin efectos legales.</label>
 <button type="button" className="btn" disabled={busy||!accepted||!front||!back||!selfie||!drawn} onClick={()=>save('confirm',{digest:contract.digest,accepted:true,identityDemo:true,identityChecks:{front,back,selfie}})}><PenLine size={17}/> Firmar contrato · demo</button></div>}
 {complete&&<div className="ct-success"><CheckCircle2 size={20}/>Ambas firmas de prueba registradas</div>}</>}
 {(!standalone||notaryOnly)&&complete&&!feePending&&contract.mode==='notary'&&<div className="ct-fee-summary"><h4>Trámite notarial · simulación</h4><div className="row sp"><span>Responsable acordado</span><b>{arrangement?.payer==='client'?'Cliente':(context.providerLabel||'Contraparte')}</b></div><div className="row sp"><span>Importe ficticio del trámite</span><b>{Number(contract.notaryDemo?.fee||0).toLocaleString('es-CL',{style:'currency',currency:'CLP'})}</b></div><p className="mut">Monto exclusivamente ilustrativo. No es una tarifa real, no se solicitan tarjetas y no se moverá dinero.</p>{contract.notaryDemo?.paidAt?<div className="ct-success"><CheckCircle2 size={18}/>Pago simulado registrado</div>:side===arrangement?.payer?<button type="button" className="btn" disabled={busy} onClick={()=>{if(window.confirm('¿Registrar el pago ficticio del trámite notarial? No se realizará ningún cargo.'))save('payNotaryDemo',{digest:contract.digest,accepted:true,demoAmount:contract.notaryDemo.fee})}}>Simular pago del trámite notarial</button>:<p className="mut">Esperando el pago simulado del responsable acordado.</p>}{contract.notaryDemo?.authorizedAt?<div className="ct-success"><CheckCircle2 size={18}/>Autorización notarial simulada · sin validez legal</div>:contract.notaryDemo?.paidAt?<button type="button" className="btn out" disabled={busy} onClick={()=>{if(window.confirm('Esta acción solo simula una autorización. No representa intervención notarial real.'))save('authorizeNotaryDemo',{digest:contract.digest,accepted:true})}}>Simular autorización notarial</button>:<p className="mut">La autorización de prueba requiere el pago simulado previo.</p>}</div>}
 {!standalone&&complete&&!feePending&&(contract.mode==='simple'||contract.mode==='notary'&&contract.notaryDemo?.authorizedAt)&&<RealStageDemo key={contract.digest} context={context} contract={contract}/>}
 <p className="mut">Referencia de integridad: {contract.digest.slice(0,16)}… · no se habilitan pagos reales.</p></>}
 </>}{error&&<p role="alert" className="wf-error">{error}</p>}</div>
}
