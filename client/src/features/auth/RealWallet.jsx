import React,{useEffect,useState,useRef} from 'react'
import {CreditCard,Clock,CheckCircle2,Receipt,RefreshCw,ChevronRight,Plus,ArrowLeft,LockKeyhole,Wallet,Landmark,ShieldCheck,ClipboardCheck,Handshake,FileCheck,PlusCircle} from 'lucide-react'
import {messagesRequest} from './messagesApi.js'
import './walletApproved.css'
const money=n=>Number(n).toLocaleString('es-CL',{style:'currency',currency:'CLP'})
const labels={recorded_demo:'Pago de prueba registrado',pending_demo:'Pendiente',review_demo:'En revisión',deferred_demo:'Autorizado, sin pago'}
const titles={service_fee:'Tarifa contractual',notary_fee:'Trámite notarial'}
const filters=[['all','Todos'],['recorded_demo','Registrados'],['pending','Pendientes']]
const benefits=[
 [ShieldCheck,'Mayor respaldo para tu dinero','Los fondos se mantendrían resguardados mediante un proveedor financiero habilitado.'],
 [ClipboardCheck,'Pagos vinculados a los avances','La liberación de cada pago estaría sujeta a las etapas y condiciones establecidas en el contrato.'],
 [Handshake,'Confianza para ambas partes','El prestador tendría mayor certeza sobre la disponibilidad de los fondos destinados al trabajo acordado.'],
 [FileCheck,'Todo respaldado en un solo lugar','Consulta el contrato, los avances y los comprobantes de cada pago desde MATCHTER.']
]
const steps=['Acuerdas las etapas y condiciones de tu proyecto.','Depositas los fondos mediante el sistema habilitado.','Los pagos se liberan según el cumplimiento de lo acordado.']
const futureNotice='Servicio en desarrollo, sujeto a la integración con un proveedor habilitado y a la definición de sus condiciones. Todavía no está disponible para contratar.'
function ProtectedCard({expanded=false,onOpen,interested,onInterest}){
 return <article className={'mw-approved-protected'+(expanded?' expanded':'')}>
  <div className="mw-protected-head"><span className="mw-protected-icon"><ShieldCheck size={expanded?34:28}/></span><div><strong>MATCHTER Pago Protegido</strong><small>Próximamente</small></div></div>
  {expanded?<><h2>Construye con mayor tranquilidad.</h2><p>Imagina comenzar tu proyecto sabiendo que los fondos destinados a tu obra cuentan con un mecanismo de resguardo y que cada pago está vinculado a lo que acordaste.</p><hr/>
  {benefits.map(([Icon,title,desc])=><div className="mw-protected-benefit" key={title}><span className="mw-protected-icon"><Icon size={22}/></span><div><strong>{title}</strong><p>{desc}</p></div></div>)}
  <hr/><h3>¿Cómo funcionaría?</h3><ol>{steps.map((step,i)=><li key={step}><span>{i+1}</span><p>{step}</p></li>)}</ol>
  <div className="mw-protected-cta"><strong>Tu próximo proyecto merece mayor respaldo.</strong><button type="button" className="mw-primary" onClick={onInterest} aria-pressed={interested}>{interested?'✓ Interés indicado':'Quiero esta modalidad'}</button><small role="status">{interested?'Selección de prueba. No se ha registrado una solicitud real.':'Sin compromiso de contratación ni cobro.'}</small></div></>:<><p>Una futura forma de proteger los pagos de tu proyecto y liberarlos por etapas.</p><button type="button" className="mw-protected-open" onClick={onOpen}>Conocer Pago Protegido <ChevronRight size={16}/></button></>}
 </article>
}
function CardPlaceholder({onOpen}){
 return <button type="button" className="mw-approved-card" onClick={onOpen} aria-label="Administrar tarjetas de pago"><span className="mw-card-top"><strong>MATCHTER <em>WALLET</em></strong><CreditCard size={25}/></span><span className="mw-card-number">••••　••••　••••　••••</span><span className="mw-card-bottom"><span><small>MEDIOS DE PAGO</small><b>Sin tarjetas vinculadas</b></span><CreditCard size={23}/></span></button>
}
function Providers(){return <div className="mw-panel mw-approved-providers"><div className="mw-provider-info"><CreditCard size={24}/><span><strong>Mercado Pago</strong><small>Tarjetas de crédito y débito · en integración</small></span></div><div className="mw-provider-info"><Landmark size={24}/><span><strong>Khipu</strong><small>Transferencia bancaria · en integración</small></span></div></div>}
export function RealWallet({client,role,onBack,onOpenContract,onHeaderChange}){
 const [state,setState]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[filter,setFilter]=useState('all'),[reload,setReload]=useState(0),[receiptBusy,setReceiptBusy]=useState(null),[receiptError,setReceiptError]=useState(''),[view,setView]=useState('home'),[selectedId,setSelectedId]=useState(null)
 const [interested,setInterested]=useState(false),[addFrom,setAddFrom]=useState('home')
 function addCard(){setAddFrom(view);setView('add')}
 const running=useRef(false),backRef=useRef(onBack);backRef.current=onBack
 useEffect(()=>{let alive=true;setBusy(true);setError('');messagesRequest(client,'wallet',role).then(r=>{if(alive){if(!r.demo||r.realPaymentsEnabled!==false||!Array.isArray(r.movements))throw Error('Historial no disponible');setState(r)}}).catch(e=>{if(alive){setState(null);setError(e.message)}}).finally(()=>{if(alive)setBusy(false)});return()=>{alive=false}},[client,role,reload])
 async function downloadReceipt(movementId){
  if(running.current)return;running.current=true;setReceiptBusy(movementId);setReceiptError('')
  try{
   const receipt=await messagesRequest(client,'wallet/receipt',role,undefined,{movementId})
   if(receipt.demo!==true||receipt.realPayment!==false||receipt.taxDocument!==false||receipt.movement?.id!==movementId)throw Error('Comprobante no válido')
   const {saveWalletReceipt}=await import('./walletReceiptPdf.js')
   await saveWalletReceipt(receipt)
  }catch(e){setReceiptError(e.message)}finally{running.current=false;setReceiptBusy(null)}
 }
 const rows=state?.movements||[],recorded=rows.filter(r=>r.status==='recorded_demo'),pending=rows.filter(r=>r.status!=='recorded_demo'),payable=pending.filter(r=>r.status!=='review_demo'),selected=rows.find(r=>r.id===selectedId)
 const shown=filter==='all'?rows:filter==='pending'?pending:recorded
 function history(next='all'){setFilter(next);setView('history');setSelectedId(null)}
 function back(){if(selectedId){setSelectedId(null);setReceiptError('')}else if(view==='add'){setView(addFrom)}else if(view!=='home'){setView('home');setFilter('all')}else backRef.current()}
 useEffect(()=>{if(!onHeaderChange)return;onHeaderChange({title:selectedId?'Detalle del movimiento':view==='methods'?<>
  <h2>Medios de pago</h2><p className="mw-muted">Administra tus tarjetas y opciones de pago.</p>
  <CardPlaceholder onOpen={addCard}/><button type="button" className="mw-primary" onClick={addCard}><Plus size={19}/> Agregar tarjeta</button>
  <Providers/><p className="mw-muted">La vinculación real de tarjetas requiere habilitar la tokenización del proveedor de pagos.</p>
 </>:view==='add'?<>
  <div className="mw-approved-add"><CreditCard size={42}/><h2>Agregar tarjeta</h2><p className="mw-muted">En la aplicación definitiva, la tarjeta se vinculará mediante un proveedor de pagos habilitado.</p></div>
  <button type="button" className="mw-primary" disabled>Vincular tarjeta · próximamente</button>
  <p className="mw-security"><LockKeyhole size={15}/> No ingreses datos financieros reales en esta beta. No se almacenan datos de tarjetas.</p>
 </>:view==='protected'?<>
  <ProtectedCard expanded interested={interested} onInterest={()=>setInterested(true)}/>
  <p className="mw-muted">{futureNotice}</p><button type="button" className="mw-secondary" onClick={()=>setView('home')}>Volver a Wallet</button>
 </>:view==='history'?'Movimientos':view==='protected'?'Pago protegido':view==='add'?'Agregar tarjeta':'Wallet',back});return()=>onHeaderChange(null)},[selectedId,view,addFrom,onHeaderChange])
 const row=r=><article key={r.id} className="mw-movement"><button type="button" className="mw-row" onClick={()=>{setReceiptError('');setSelectedId(r.id)}}><span className="mw-icon">{r.status==='recorded_demo'?<Receipt size={21}/>:<Clock size={21}/>}</span><span className="mw-copy"><strong>{titles[r.kind]||'Tarifa de prueba'}</strong><small>{r.projectTitle}</small><small className={r.status==='recorded_demo'?'mw-ok':''}>{labels[r.status]||'Registro de prueba'}</small></span><span className="mw-end"><b>{money(r.amountCLP)}</b><ChevronRight size={16}/></span></button></article>
 return <section className="mw-wallet mw-approved" aria-label="Wallet de prueba">
  {!onHeaderChange&&<header className="mw-head"><button className="mw-back" type="button" onClick={back} aria-label="Volver"><ArrowLeft size={20}/></button><h2>Wallet</h2></header>}
  {view==='home'&&!selectedId&&<div className="mw-approved-intro"><div><h2>Mi Wallet</h2><p className="mw-muted">Todos tus pagos en un solo lugar.</p></div><span className="mw-approved-intro-icon"><Wallet size={28}/></span></div>}
  <p className="mw-demo mw-approved-demo">Modo de prueba · No hay cobros reales. <button type="button" className="mw-reload" disabled={busy} onClick={()=>setReload(n=>n+1)} aria-label="Actualizar"><RefreshCw size={16}/></button></p>
  {busy&&<p role="status" className="mw-muted">Consultando movimientos…</p>}{error&&<p role="alert">{error}</p>}{receiptError&&<p role="alert">{receiptError}</p>}
  {selectedId?selected?<div className="mw-panel mw-detail"><span className="mw-icon mw-detail-icon">{selected.status==='recorded_demo'?<CheckCircle2 size={28}/>:<Clock size={28}/>}</span><strong className="mw-amount">{money(selected.amountCLP)}</strong><p>{labels[selected.status]}</p><div className="mw-detail-list"><div><small>Concepto</small><b>{titles[selected.kind]}</b></div><div><small>Proyecto</small><b>{selected.projectTitle}</b></div><div><small>Contrato</small><b>{selected.agreementVersion}.{selected.contractRevision}</b></div><div><small>Medio de pago</small><b>{selected.sandboxProvider==='khipu'?'Khipu (prueba)':selected.sandboxProvider==='mercadopago'?'Mercado Pago (prueba)':selected.status==='recorded_demo'?'Registro de prueba':'Por seleccionar'}</b></div><div><small>Fecha del registro</small><b>{selected.recordedAt?new Date(selected.recordedAt).toLocaleString('es-CL'):'Sin pago registrado'}</b></div></div>{selected.status==='recorded_demo'&&<button className="mw-primary" type="button" disabled={!!receiptBusy} onClick={()=>downloadReceipt(selected.id)}>{receiptBusy===selected.id?'Preparando…':'Descargar comprobante de prueba'}</button>}<button className="mw-secondary" type="button" onClick={()=>onOpenContract(selected.requestId)}>{selected.status==='recorded_demo'?'Ver contrato':'Ir al contrato'}</button></div>:<p className="mw-muted">Movimiento no disponible.</p>:view==='methods'?<div className="mw-panel"><div className="mw-empty"><span className="mw-icon"><CreditCard size={26}/></span><strong>Aún no tienes tarjetas registradas</strong><p>La vinculación estará disponible al conectar la pasarela de pagos.</p></div><button type="button" className="mw-primary" disabled><Plus size={19}/> Agregar tarjeta</button><p className="mw-security"><LockKeyhole size={15}/> No ingreses datos bancarios en esta beta.</p></div>:view==='history'?<>
  <h2>Mis movimientos</h2><div className="mw-filters" aria-label="Filtrar movimientos">{filters.map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label}</button>)}</div>
  {state&&!busy&&!shown.length&&<p className="mw-muted">No hay movimientos en esta sección.</p>}
  <div className="mw-panel mw-list">{shown.map(row)}</div>
  {state?.hasMore&&<p className="mw-muted">Se muestran hasta los 100 contratos firmados más recientes.</p>}
 </>:<>
  <div className="mw-panel mw-pending"><div className="mw-section-head"><span className="mw-eyebrow">Pagos pendientes</span><Clock size={21} className="mw-orange"/></div>{state?<><strong className="mw-amount">{payable.length?':pending.length?'En revisión':'Al día'}</strong><p className="mw-muted">{pending.length?pending.length+' movimiento'+(pending.length===1?'':'s')+' por revisar':'No tienes pagos pendientes.'}</p>{pending.length>0&&<button className="mw-primary" type="button" onClick={()=>history('pending')}>Ver pagos pendientes <ChevronRight size={18}/></button>}</>:<p className="mw-muted">{error?'No se pudo consultar el estado.':'Consultando estado…'}</p>}</div>
  <div className="mw-section-head"><h3>Medios de pago</h3><button type="button" className="mw-link" onClick={()=>setView('methods')}>Administrar</button></div>
  <CardPlaceholder onOpen={()=>setView('methods')}/>
  <button type="button" className="mw-secondary" onClick={addCard}><PlusCircle size={20} className="mw-orange"/> Agregar tarjeta</button>
  <div className="mw-approved-transfer"><Landmark size={24}/><span><strong>Transferencia bancaria</strong><small>A través de Khipu · en integración</small></span><Clock size={17} className="mw-orange"/></div>
  <ProtectedCard onOpen={()=>setView('protected')}/>
  <div className="mw-section-head"><h3>Últimos movimientos</h3><button type="button" className="mw-link" onClick={()=>history()}>Ver todos <ChevronRight size={15}/></button></div>
  {state&&!busy&&!rows.length&&<p className="mw-muted">No hay movimientos en esta sección.</p>}
  <div className="mw-panel mw-list">{rows.slice(0,3).map(row)}</div>
  <p className="mw-security"><LockKeyhole size={15}/> Tus movimientos son privados. Los pagos directos de obras e inspectores se realizan fuera de MATCHTER.</p>
 </>}
 </section>
}
+payable.reduce((total,r)=>total+r.amountCLP,0).toLocaleString('es-CL')+' CLP':pending.length?'En revisión':'Al día'}</strong><p className="mw-muted">{pending.length?pending.length+' movimiento'+(pending.length===1?'':'s')+' por revisar':'No tienes pagos pendientes.'}</p>{pending.length>0&&<button className="mw-primary" type="button" onClick={()=>history('pending')}>Ver pagos pendientes <ChevronRight size={18}/></button>}</>:<p className="mw-muted">{error?'No se pudo consultar el estado.':'Consultando estado…'}</p>}</div>
  <h3>Medios de pago</h3><div className="mw-panel"><button className="mw-row" type="button" onClick={()=>setView('methods')}><span className="mw-icon"><CreditCard size={22}/></span><span className="mw-copy"><strong>Agregar tarjeta</strong><small>Crédito o débito · próximamente</small></span><ChevronRight size={18}/></button></div>
  <div className="mw-section-head"><h3>Últimos movimientos</h3><button type="button" className="mw-link" onClick={()=>history()}>Ver todos <ChevronRight size={15}/></button></div>
  {state&&!busy&&!rows.length&&<p className="mw-muted">No hay movimientos en esta sección.</p>}
  <div className="mw-panel mw-list">{rows.slice(0,3).map(row)}</div>
  <p className="mw-security"><LockKeyhole size={15}/> Historial privado. Los pagos directos de obras e inspectores se realizan fuera de MATCHTER.</p>
 </>}
 </section>
}
