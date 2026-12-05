import React,{useState} from 'react'
import {FolderOpen,Folder,ShieldCheck,FileText,CalendarDays,ClipboardCheck,Wallet,Scale,HardHat,MessagesSquare,CheckCircle,Clock,ChevronRight,ChevronDown,ArrowLeft,Download,Lock,Circle,Files,MessageCircle} from 'lucide-react'
import {demoProjectSummary} from './myProjectsModel.js'
import {SwipeNavIcon} from '../settings/SwipeNavIcon.jsx'
import {projectDashboard} from './projectDashboard.mjs'
import {ProjectProgressRings} from '../auth/DualStageProgress.jsx'
import './myProjects.css'
const clp=n=>n==null?'Por definir':new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'}).format(n)
const date=v=>v&&Number.isFinite(Date.parse(v))?new Date(v).toLocaleDateString('es-CL',{month:'long',year:'numeric'}):'Fecha por registrar'
const received=p=>p.received==null||!p.stageCount?'Recepciones por registrar':p.received+' de '+p.stageCount+' etapas recibidas conforme'
const sections=[['contract',FileText,'Antecedentes contractuales'],['quotes',CalendarDays,'Visitas y cotizaciones'],['stages',ClipboardCheck,'Etapas y avances'],['payments',Wallet,'Pagos y comprobantes'],['mediation',Scale,'Reclamos y mediaciones'],['inspection',HardHat,'Inspecciones técnicas'],['chat',MessagesSquare,'Conversaciones'],['close',CheckCircle,'Recepción y cierre']]
const premiumDisplay=p=>p.modality?p.modality.kind==='premium-demo':p.plan==='Premium';
function Plan({p}){const kind=p.modality?.kind,label=p.modality?.label||(p.plan?'MATCHTER '+p.plan:'Modalidad por definir');return <span className={'mp-plan '+(premiumDisplay(p)?'premium':kind==='basic'||!kind&&p.plan==='Básico'?'basic':'pending')}>{premiumDisplay(p)&&<ShieldCheck size={16}/>} {label}</span>}
function State({p}){return <span className={'mp-state '+(p.final?'complete':'')}>{p.final?<CheckCircle size={15}/>:<Clock size={15}/>} {p.state}</span>}
function Progress({p}){if(p.progressBySide)return <><ProjectProgressRings values={p.progressBySide}/><small>{received(p)}</small></>;return <div className="mp-progress"><div><span>Avance físico</span><b>{p.progress==null?'Por registrar':p.progress+'%'}</b></div><div className="mp-bar"><i style={{width:(p.progress??0)+'%',background:p.final?'#16a34a':premiumDisplay(p)?'#e88821':'var(--mp-navy-ink)'}}/></div><small>{received(p)}</small></div>}
function DocRow({children,note}){return <div className="mp-docrow"><FileText size={15}/><div>{children}{note&&<small>{note}</small>}</div></div>}
export function MyProjects({jobs=[],contacts=[],role,chats={},onOpen,onPublic,onClaims,realProjects=null,hasMore=false,onMore,busy=false,error='',onRetry,renderDossier,renderStageDownloads,renderPeerPhoto,onHeaderChange,renderPublicHeader,publicProjects=null,publicationActiveId,publicationLoading=false,publicationError='',onPublicationRetry,publicationBusy=false,onPublicationOpen,onPublicationUse,onPublicationClose}){
 const real=Array.isArray(realProjects),projects=real?realProjects:jobs.map(j=>demoProjectSummary(j,contacts.find(c=>c.id===j.id)))
 const [filter,setFilter]=useState('Todos'),[selected,setSelected]=useState(null),[expanded,setExpanded]=useState([])
 const p=projects.find(x=>x.id===selected),peer=role==='Cliente'?'Prestador':'Cliente'
 const close=()=>{setSelected(null);setExpanded([]);onHeaderChange?.(null)}
 const open=(id,section)=>{setSelected(id);setExpanded(section?[section]:[]);onHeaderChange?.({title:'Detalle del proyecto',back:close})}
 const toggle=id=>setExpanded(old=>old.includes(id)?old.filter(v=>v!==id):[...old,id])
 const action=(type)=>onOpen({t:type,id:p.id,project:p})
 const {list,stats,filters}=projectDashboard(projects,publicProjects,filter)
 const detail=id=>{
  if(real){
   const control=(target,label)=><button type="button" className="btn out" onClick={()=>action(target)}>{label} <ChevronRight size={16}/></button>
   switch(id){
    case 'contract':return <><DocRow note={p.contractSigned?'Firmas de prueba registradas':p.canContract?'Acuerdo confirmado':'Acuerdo pendiente de confirmación'}>Antecedentes del acuerdo y contrato</DocRow>{control('agreement','Consultar acuerdo')}{p.canContract&&control('contract','Consultar contrato')}</>
    case 'quotes':return control('coordination','Consultar visitas y cotizaciones')
    case 'stages':return <><DocRow note={received(p)}>{p.stageCount||0} etapas pactadas</DocRow>{p.formal?control('stages','Consultar seguimiento'):<p className="mut">Disponible después de formalizar el contrato.</p>}{p.formal&&renderStageDownloads?.(p)}</>
    case 'payments':return <><DocRow note={p.paymentMode==='direct'?'Pagos externos, sin custodia':p.paymentMode==='legacy_demo'?'Ejemplo anterior de pago protegido, sin movimiento de dinero':'Modalidad pendiente de verificar'}>Registro de pagos</DocRow>{control('payments','Consultar pagos y comprobantes')}</>
    case 'mediation':return control('claims','Consultar reclamos y mediación')
    case 'inspection':return control('inspection','Consultar inspecciones técnicas')
    case 'chat':return control('chat','Abrir conversación')
    case 'close':return <><DocRow>{p.final?'Recepción final registrada en pruebas':'Recepción final pendiente'}</DocRow>{control('review','Consultar recepción y cierre')}</>
    default:return null
   }
  }
  switch(id){
   case 'contract':return <><DocRow note={p.formal?'Firma de demostración registrada':'Pendiente de formalización'}>{p.formal?'Contrato firmado':'Acuerdo y contrato'}</DocRow>{p.scope&&<p>{p.scope}</p>}<button className="btn out" onClick={()=>action('contract')}>Consultar contrato <ChevronRight size={16}/></button></>
   case 'quotes':return <><p className="mut">Consulta las visitas y cotizaciones en la conversación.</p><button className="btn out" onClick={()=>action('chat')}>Consultar conversación</button></>
   case 'stages':return <>{p.stages.length?p.stages.map((s,i)=><DocRow key={i} note={s[1]+' · '+clp(s[2])}>Etapa {i+1} · {s[0]}</DocRow>):<p className="mut">Etapas por definir.</p>}<button className="btn out" onClick={()=>action('contract')}>Consultar seguimiento</button></>
   case 'payments':return <><DocRow note="Los registros de prueba no acreditan pagos reales">{p.paid==null?'Sin registro disponible':p.paid+' etapas con pago de prueba registrado'}</DocRow><p className="mut">Comprobantes originales pendientes de integración.</p></>
   case 'mediation':return <><p className="mut">Consulta los reclamos del proyecto desde el módulo existente.</p><button className="btn out" onClick={onClaims}>Consultar reclamos</button></>
   case 'inspection':return <p className="mut">Informes técnicos: consulta y descarga individual pendientes de conexión.</p>
   case 'chat':return <>{(chats[p.id]||[]).map((m,i)=><DocRow key={i} note={m.me?'Tú':peer}>{m.t||m.body||'Mensaje'}</DocRow>)}<button className="btn out" onClick={()=>action('chat')}>Abrir conversación</button></>
   case 'close':return <DocRow>{p.final?'Recepción final conforme':'Recepción final pendiente de confirmación'}</DocRow>
   default:return null
  }
 }
 return <section className="mp-root">
 {!p?<>{renderPublicHeader?renderPublicHeader():<header className="mp-header"><div><h2>Mis proyectos</h2><p>Gestiona tus obras y su documentación.</p></div><FolderOpen size={28} color="var(--mp-navy-ink)"/></header>}
 <div className={'mp-stats'+(publicProjects!==null?' mp-stats-four':'')}>{stats.map(({n,label,key})=><button type="button" key={key} className={key==='Todos'?'mp-stat-total':''} aria-pressed={filter===key} onClick={()=>setFilter(key)}><b>{n}</b><small>{label}</small></button>)}</div>
 {(real&&hasMore||publicProjects?.length===100)&&<small>Contadores de proyectos cargados; pueden existir más antecedentes.</small>}
 {publicationError&&<div role="alert"><p>{publicationError}</p><button type="button" className="btn out" disabled={publicationBusy} onClick={onPublicationRetry}>Reintentar publicaciones</button></div>}
 {publicationLoading&&<small role="status">Consultando tus publicaciones…</small>}
 <div className="mp-filter" role="group" aria-label="Filtrar proyectos">{filters.map(v=><button key={v} type="button" aria-pressed={filter===v} className={filter===v?'active':''} onClick={()=>setFilter(v)}>{v==='Finalizado'?'Finalizados':v}</button>)}</div>
 {real&&error&&<div role="alert"><p>{error}</p><button className="btn out" onClick={onRetry}>Reintentar</button></div>}{real&&busy&&<p role="status" className="mut">Cargando proyectos…</p>}{!list.length&&!busy&&!error&&!publicationLoading&&!publicationError&&<div className="card"><p className="mut">No hay proyectos cargados en esta categoría.</p></div>}
 {list.map(({kind,project:x,key})=>kind==='swipe'?<article key={key} className="mp-card mp-swipe-project">
 <div className="mp-row"><Folder size={24} color="var(--o,#f58220)"/>{filter==='Todos'&&<span className="mp-swipe-lockup"><SwipeNavIcon size={26}/><b>Swipe</b></span>}</div>
 <div><h3>{x.details.projectTitle}</h3><small>{x.details.location}{x.details.area?' · '+x.details.area:''}</small></div>
 <div className="mp-row"><span className="mp-swipe-status">{x.published?'Proyecto activo en Swipe':'Retirado de Swipe'}</span><b>{clp(x.details.budget)}</b></div>
 <button type="button" className="mp-primary mp-primary-swipe" onClick={()=>onPublicationOpen(x.id,'view')}>Ver proyecto <ChevronRight size={17}/></button>
 {x.published&&<><div className="mp-actions"><button type="button" disabled={publicationBusy} onClick={()=>onPublicationOpen(x.id,'edit')}>Modificar proyecto</button><button type="button" disabled={publicationBusy} onClick={()=>onPublicationUse(x.id)}>Explorar en Swipe</button></div><button type="button" className="mp-withdraw" disabled={publicationBusy} onClick={()=>{if(window.confirm('¿Retirar este proyecto de Swipe? Dejará de aparecer como activo.'))onPublicationClose(x.id)}}>Retirar de Swipe</button></>}
 </article>:<article key={key} className="mp-card">
 <div className="mp-row"><Folder size={24} color={premiumDisplay(x)?'#e88821':'var(--mp-navy-ink)'}/><Plan p={x}/></div>
 <div><h3>{x.title}</h3><small>{peer}: {x.person}</small><small>{date(x.date)}</small></div>
 <div className="mp-row"><State p={x}/><b>{clp(x.amount)}</b></div><Progress p={x}/>
 <button className="mp-primary" onClick={()=>open(x.id)}>Ver proyecto <ChevronRight size={17}/></button>
 <div className="mp-actions"><button onClick={()=>onOpen({t:real?'contractDocument':'contract',id:x.id,project:x})}><FileText size={16}/> Contrato</button><button onClick={()=>real?onOpen({t:'progress',id:x.id,project:x}):open(x.id,'stages')}><ClipboardCheck size={16}/> Ver avances</button></div>
 </article>)}
 {publicationActiveId&&publicProjects?.some(x=>x.id===publicationActiveId&&x.published)&&!projects.some(x=>x.final&&x.publicProjectId===publicationActiveId)&&<button type="button" className="sw-project-navy" disabled={publicationBusy} onClick={()=>onPublicationUse(null)}>Explorar sin utilizar este proyecto</button>}
 {real&&hasMore&&<button className="btn out" disabled={busy} onClick={onMore}>Cargar más proyectos</button>}{onPublic&&<button className="btn out" onClick={onPublic}>{role==='Cliente'?'Publicar o gestionar encargos públicos':'Explorar proyectos públicos'}</button>}
 </>:<>
 {!onHeaderChange&&<div className="mp-back"><button type="button" onClick={close} aria-label="Volver a mis proyectos"><ArrowLeft size={20}/></button><b>Detalle del proyecto</b></div>}
 <section className="mp-card mp-detail-head"><div className="mp-row mp-detail-status"><Plan p={p}/><State p={p}/></div><h2>{p.title}</h2><div className="mp-detail-peer"><div className="mp-detail-portrait">{renderPeerPhoto?renderPeerPhoto(p,<span className="mp-detail-avatar" aria-hidden="true">{(p.person||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join('')||'—'}</span>):<span className="mp-detail-avatar" aria-hidden="true">{(p.person||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join('')||'—'}</span>}</div><div><small>{peer==='Prestador'?'Prestador de servicios':peer}</small><b>{p.person}</b></div></div>{real&&p.demo&&<small>Seguimiento de prueba · No acredita pagos ni firmas reales.</small>}</section>
 <div className="mp-summary"><div><small>Valor del proyecto</small><b>{clp(p.amount)}</b></div><div><small>Etapas recibidas</small><b>{p.received==null?'—':p.received+' de '+p.stageCount}</b></div></div>
 {p.progressBySide&&<ProjectProgressRings values={p.progressBySide}/>}<div className="mp-ringrow">{!p.progressBySide&&<svg viewBox="0 0 100 100" width="92" height="92" aria-label="Avance físico"><circle cx="50" cy="50" r="42" stroke="#e6e9ef" strokeWidth="8" fill="none"/><circle cx="50" cy="50" r="42" stroke={p.final?'#16a34a':premiumDisplay(p)?'#e88821':'var(--mp-navy-ink)'} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={264*(p.progress??0)/100+' 264'} transform="rotate(-90 50 50)"/><text x="50" y="56" fontSize="22" textAnchor="middle" fontWeight="600" fill="currentColor">{p.progress==null?'—':p.progress+'%'}</text></svg>}
 <div>{[[p.formal,'Contrato formalizado'],[p.final,'Ejecución de obra'],[p.final,'Recepción conforme']].map(([done,label],i)=><span key={label}>{done?<CheckCircle color="#16a34a" size={18}/>:i===1&&p.formal?<Clock color="var(--mp-navy-ink)" size={18}/>:<Circle color="#9ca3af" size={18}/>} {label}</span>)}</div></div>
 {real&&p.next?.target&&<section className="mp-card" aria-label="Siguiente paso del proyecto"><h3>Siguiente paso del proyecto</h3><p className="mut">{p.next.title}</p><button type="button" className="mp-primary" onClick={()=>action(p.next.target)}>{p.next.waiting?'Consultar estado':p.next.title} <ChevronRight size={17}/></button></section>}
 <h3>Información y documentación</h3>
 {sections.map(([id,Icon,title])=><article className="mp-section" key={id}><button type="button" aria-expanded={expanded.includes(id)} onClick={()=>toggle(id)}><Icon color="var(--mp-navy-ink)" size={20}/><b>{title}</b><ChevronDown size={18} style={{transform:expanded.includes(id)?'rotate(180deg)':'none'}}/></button>{expanded.includes(id)&&<div className="mp-section-detail">{detail(id)}</div>}</article>)}
 {real&&renderDossier?renderDossier(p):<article className="mp-dossier" id="mp-dossier"><div className="mp-row"><Lock color="#7a8290" size={25}/><div><b>Expediente integral de respaldo</b><small>{p.plan==='Premium'?'Incluido en tu modalidad':'Servicio adicional'}</small></div></div><p>Conserva toda la documentación de tu proyecto en un expediente organizado.</p><small>Descarga PDF y ZIP pendiente de conectar a los permisos reales.</small></article>}
 <button className="btn out" onClick={()=>action('chat')}><MessageCircle size={18}/> Consultar conversación</button>
 </>}
 </section>
}
