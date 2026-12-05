import {ReputationPage} from './ProfileReputation.jsx'
import {CardMainPhoto,ProjectReferencePhoto} from './SwipeMedia.jsx'
import React,{useRef,useState} from 'react'
import {UserRound,MapPin,BadgeCheck,ImageOff,X,Star,ThumbsUp,ChevronRight,Zap,Clock,ShieldCheck,House,Ruler,CalendarDays,Briefcase} from 'lucide-react'
import {Overlay} from '../../approved/visual.js'
import {displayRole} from '../../profileRoles.js'
import {swipeDirection,publicSwipeCard} from './swipeVisualModel.js'
import {createPortal} from 'react-dom'
import {AvailabilityBadge} from './ProviderAvailability.jsx'
import {CoverageCard} from './ProviderCoverage.jsx'
import {ProjectSummary} from './PublicSwipeProjects.jsx'
import {FolderKanban} from 'lucide-react'

const initials=name=>name.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join('')
const modeLabel=v=>({Independiente:'Maestro independiente','Con equipo':'Maestro con cuadrilla',Contratista:'Contratista'})[v]||v
function ProfilePortrait({card}){
 const [failed,setFailed]=useState(false)
 return <div className="av sw-live-avatar">{card.publicProfilePhotoUrl&&!failed?<img src={card.publicProfilePhotoUrl} alt="" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:initials(card.name)}</div>
}
export function SwipeReputation({reputation}){
 const rated=reputation&&reputation.count>0;
 const score=rated?reputation.average.toLocaleString('es-CL',{minimumFractionDigits:1,maximumFractionDigits:1}):null;
 const label=rated?score+' de 5, '+reputation.count+' calificaciones':reputation?'Sin calificaciones':'Calificaciones aún no disponibles';
 return <div className="sw-live-reputation" aria-label={label}><Star size={14} fill="#ffd447" color="#ffd447" aria-hidden="true"/>{rated?<><strong>{score}</strong><span>({reputation.count.toLocaleString('es-CL')}){reputation.qa?' · Prueba':''}</span></>:<span className="sw-live-reputation-empty" title={label}>{reputation?'Sin calificaciones':'Sin calificaciones disponibles'}</span>}</div>
}
export function SwipeRealActions({card,onAct,busy=false,allowPass=true}){
 return <div className="acts sw-live-actions" role="group" aria-label="Acciones del perfil">
 {allowPass&&<div className="act sw-pass"><button type="button" disabled={busy} aria-label="Pasar" onClick={()=>onAct('pass')}><X size={46} strokeWidth={2.7}/></button>Pasar</div>}
 <div className="act sw-save"><button type="button" disabled={busy} aria-label={card.saved?'Quitar de favoritos':'Guardar perfil'} aria-pressed={!!card.saved} onClick={e=>onAct('save',e.currentTarget)}><Star size={29} strokeWidth={1.8} fill={card.saved?'#ffd447':'none'}/></button>{card.saved?'Guardado':'Guardar'}</div>
 <div className="act big sw-interest"><button type="button" disabled={busy} aria-label="Me interesa" onClick={()=>onAct('like')}><ThumbsUp size={43} strokeWidth={1.8}/></button>Me interesa</div>
 </div>
}
function SwipeKeyFacts({card,project}){
 const status={available:'Disponible',limited:'Cupos limitados',unavailable:'No disponible'}[card.availability];
 const coverage=card.coverageRadius==='national'?'Todo Chile':card.coverageRadius?card.coverageRadius+' km cobertura':'Cobertura sin indicar';
 const facts=project?[[House,card.specialty||'Sin categoría'],[Ruler,project.area||'Área sin indicar'],[CalendarDays,project.timeline||'Plazo sin indicar']]:[[Zap,card.specialty||'Oficio sin indicar'],[Clock,status||'Disponibilidad sin indicar'],[ShieldCheck,coverage]];
 return <div className="sw-v3-tags">{facts.map(([Icon,label],i)=><span className="sw-v3-tag" key={i} title={label}><Icon size={13}/><span>{label}</span></span>)}</div>
}
export function SwipeRealCard({client,role,card:source,onAct,onOpen,onPortfolio,quickFilter=null,busy=false,swipe=true,distance=''}){
 const card=publicSwipeCard(source),project=source.project,[dx,setDx]=useState(0),drag=useRef(null)
 function down(e){if(!swipe||busy||e.button!==0||e.target.closest('button,[data-no-swipe]'))return;drag.current={x:e.clientX,y:e.clientY,id:e.pointerId,captured:false}}
 function move(e){const d=drag.current;if(!d||d.id!==e.pointerId)return;const x=e.clientX-d.x,y=e.clientY-d.y;if(!d.captured&&Math.abs(x)>12&&Math.abs(x)>Math.abs(y)*1.4){d.captured=true;e.currentTarget.setPointerCapture?.(e.pointerId)}if(d.captured)setDx(x)}
 function end(e){const d=drag.current;drag.current=null;setDx(0);if(!d||d.id!==e.pointerId||busy)return;const result=swipeDirection(e.clientX-d.x,e.clientY-d.y);if(result)onAct(result)}
 return <article className="sw sw-live-card sw-v3-card" aria-label={(project?'Proyecto ':'Perfil de ')+card.name} style={{transform:'translateX('+dx+'px) rotate('+dx/18+'deg)',transition:drag.current?'none':'transform .25s'}} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={()=>{drag.current=null;setDx(0)}}>
  <div className={"hero sw-live-hero"+(project?" sw-v3-project-photo":"")+(quickFilter?" sw-v5-private-photo":"")}>{quickFilter}{!project&&<AvailabilityBadge status={card.availability} overlay/>}{project?<ProjectReferencePhoto key={card.id} client={client} role={role} projectId={project.id}><div className="sw-live-placeholder"><House size={52} strokeWidth={1.2}/><small>Sin fotografía del proyecto</small></div></ProjectReferencePhoto>:<CardMainPhoto key={card.id} client={client} role={role} profileId={card.id}><div className="sw-live-placeholder"><UserRound size={52} strokeWidth={1.2}/><small>Sin fotografía publicada</small></div></CardMainPhoto>}
   {dx>40&&<span className="stamp sw-live-like">ME INTERESA</span>}{dx< -40&&<span className="stamp sw-live-pass">PASAR</span>}
   <div className="cap"><div className="row">{project?<div className="av sw-live-avatar sw-v3-project-avatar"><House size={24}/></div>:<ProfilePortrait key={card.id+':'+(card.publicProfilePhotoUrl||'')} card={card}/>}<div className="sw-live-identity"><div className="sw-live-name"><b>{card.name}</b>{!project&&card.identityVerified&&<BadgeCheck className="sw-live-verified" size={18} aria-label="Identidad verificada"><title>Identidad verificada</title></BadgeCheck>}</div><div className="sw-live-modality-row"><div className="sw-live-modality">{project?'Publicado por '+project.ownerName:card.role==='Maestro o contratista'?(card.workMode?modeLabel(card.workMode):'Maestro'):card.role==='Profesional'?'Profesional':card.role==='Empresa'?'Empresa':displayRole(card.role)}</div>{!project&&<SwipeReputation reputation={card.qaReputation||card.reputation}/>}</div><div className="sw-v3-distance"><MapPin size={13}/><span>{card.city}{distance&&<><span aria-hidden="true"> · </span><strong className="sw-distance-label" title="Distancia aproximada en línea recta entre localidades de referencia">{distance}</strong></>}</span></div></div></div></div>
  </div>
  <div className="inf sw-v3-info"><SwipeKeyFacts card={card} project={project}/>
   <div className="sw-v3-links"><button type="button" className="sw-live-profile-link" onClick={onOpen}><UserRound size={15}/><span>{project?'Ver información del cliente':'Ver perfil completo'}</span><ChevronRight size={15}/></button><button type="button" className="sw-live-portfolio" onClick={onPortfolio}>{project?<FolderKanban size={15}/>:<Briefcase size={15}/>}<span>{project?'Ver información del proyecto':'Ver portafolio'}</span><ChevronRight size={15}/></button></div>
   <SwipeRealActions card={card} onAct={onAct} busy={busy} allowPass={swipe}/>
  </div>
 </article>
}
export function SwipeRealDetail({client,role,card:source,portfolio=false,clientInfo=false,onBack,onPortfolio,onAct,busy,allowPass=true,distance='',referenceCity=''}){
 const card=publicSwipeCard(source),project=source.project
 if(project&&clientInfo)return createPortal(<div className="sw-live-overlay"><Overlay title="Información del cliente" onBack={onBack}><div className="card row"><UserRound size={30}/><div><b>{project.ownerName||'Cliente'}</b><p className="mut">Perfil de cliente</p></div></div><div className="card"><p>Solo se muestran los antecedentes públicos disponibles. El perfil público del cliente aún está en integración.</p><p>Proyecto publicado: {project.title}</p><button type="button" className="chip" onClick={onPortfolio}>Ver información del proyecto</button></div></Overlay></div>,document.getElementById('root')||document.body)
 if(project)return createPortal(<div className="sw-live-overlay"><Overlay title="Información del proyecto" onBack={onBack} footer={<div className="matchter-explore-actions"><SwipeRealActions card={card} onAct={onAct} busy={busy} allowPass={allowPass}/></div>}><h2>{project.title}</h2><ProjectSummary client={client} role={role} project={project}/>{distance&&<p>{distance}</p>}</Overlay></div>,document.getElementById('root')||document.body)
 return createPortal(<div className="sw-live-overlay"><Overlay title={portfolio?'Portafolio':'Perfil profesional'} onBack={onBack} footer={<div className="matchter-explore-actions"><SwipeRealActions card={card} onAct={onAct} busy={busy} allowPass={allowPass}/></div>}>
  <div className="card row"><div className="av sw-live-detail-avatar">{initials(card.name)}</div><div><b>{card.name}</b><div className="mut">{displayRole(card.role)} · {card.city}</div>{distance&&<small className="sw-distance-label" title="Distancia aproximada en línea recta entre localidades de referencia">{distance}</small>}<small>Sin fotografía publicada</small><AvailabilityBadge status={card.availability}/></div></div>
  {portfolio?<div className="card sw-live-empty"><ImageOff size={30}/><b>Portafolio no disponible</b><p className="mut">La publicación de fotografías y videos aún no está conectada a SWIPE funcional.</p></div>:<><h2>Sobre mí</h2><div className="card"><b>{card.specialty}</b><p>{card.bio||'Sin descripción publicada.'}</p>{card.workMode&&<small>{modeLabel(card.workMode)}</small>}</div><div className="card"><div className="row sp"><b>Portafolio de proyectos</b><button type="button" className="chip" onClick={onPortfolio}>Ver portafolio</button></div><p className="mut">Contenido audiovisual aún no disponible.</p></div><div className="card"><b>Calificaciones y verificación</b>{card.qaReputation?<ReputationPage role={card.role} reviews={card.qaReputation.reviews} qa/>:<p className="mut">Sin datos de reputación o verificación disponibles. Los antecedentes visibles fueron declarados por el proveedor.</p>}</div><CoverageCard city={card.city} radius={card.coverageRadius??null} distance={distance} referenceCity={referenceCity}/></>}
 </Overlay></div>,document.getElementById('root')||document.body)
}
