import React,{useRef,useState} from 'react'
import {UserRound,MapPin,Info,ImageOff,X,Star,ThumbsUp,ChevronRight} from 'lucide-react'
import {Overlay} from '../../approved/visual.js'
import {displayRole} from '../../profileRoles.js'
import {swipeDirection,publicSwipeCard} from './swipeVisualModel.js'
import {createPortal} from 'react-dom'
import {AvailabilityBadge} from './ProviderAvailability.jsx'
import {CoverageCard} from './ProviderCoverage.jsx'
import {ProjectSummary} from './PublicSwipeProjects.jsx'
import {FolderKanban} from 'lucide-react'

const initials=name=>name.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0].toUpperCase()).join('')
const modeLabel=v=>({Independiente:'Maestro independiente','Con equipo':'Maestro con equipo',Contratista:'Contratista'})[v]||v
export function SwipeRealActions({card,onAct,busy=false,allowPass=true}){
 return <div className="acts sw-live-actions" role="group" aria-label="Acciones del perfil">
 {allowPass&&<div className="act sw-pass"><button type="button" disabled={busy} aria-label="Pasar" onClick={()=>onAct('pass')}><X size={39} strokeWidth={2.7}/></button>Pasar</div>}
 <div className="act sw-save"><button type="button" disabled={busy} aria-label={card.saved?'Quitar de favoritos':'Guardar perfil'} aria-pressed={!!card.saved} onClick={e=>onAct('save',e.currentTarget)}><Star size={29} strokeWidth={1.8} fill={card.saved?'#ffd447':'none'}/></button>{card.saved?'Guardado':'Guardar'}</div>
 <div className="act big sw-interest"><button type="button" disabled={busy} aria-label="Me interesa" onClick={()=>onAct('like')}><ThumbsUp size={36} strokeWidth={1.8}/></button>Me interesa</div>
 </div>
}
export function SwipeRealCard({card:source,onAct,onOpen,onPortfolio,busy=false,swipe=true,distance=''}){
 const card=publicSwipeCard(source),project=source.project,[dx,setDx]=useState(0),drag=useRef(null)
 function down(e){if(!swipe||busy||e.button!==0||e.target.closest('button'))return;drag.current={x:e.clientX,y:e.clientY,id:e.pointerId,captured:false}}
 function move(e){const d=drag.current;if(!d||d.id!==e.pointerId)return;const x=e.clientX-d.x,y=e.clientY-d.y;if(!d.captured&&Math.abs(x)>12&&Math.abs(x)>Math.abs(y)*1.4){d.captured=true;e.currentTarget.setPointerCapture?.(e.pointerId)}if(d.captured)setDx(x)}
 function end(e){const d=drag.current;drag.current=null;setDx(0);if(!d||d.id!==e.pointerId||busy)return;const result=swipeDirection(e.clientX-d.x,e.clientY-d.y);if(result)onAct(result)}
 return <article className="sw sw-live-card" aria-label={(project?'Proyecto ':'Perfil de ')+card.name} style={{transform:'translateX('+dx+'px) rotate('+dx/18+'deg)',transition:drag.current?'none':'transform .25s'}} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={()=>{drag.current=null;setDx(0)}}>
  <div className="hero sw-live-hero">{!project&&<AvailabilityBadge status={card.availability} overlay/>}<div className="sw-live-placeholder">{project?<FolderKanban size={64} strokeWidth={1.2}/>:<UserRound size={64} strokeWidth={1.2}/>}<small>{project?'Proyecto público':'Sin fotografía publicada'}</small></div>
   {dx>40&&<span className="stamp sw-live-like">ME INTERESA</span>}{dx< -40&&<span className="stamp sw-live-pass">PASAR</span>}
   <div className="cap"><div className="row"><div className="av">{initials(card.name)}</div><div className="sw-live-identity"><b>{card.name}</b><div>{project?'Proyecto de construcción':displayRole(card.role)}{card.workMode?' · '+modeLabel(card.workMode):''}</div></div></div></div>
  </div>
  <div className="inf"><div className="row sw-live-meta"><b>{card.specialty}</b><span className="mut sw-location-meta"><MapPin size={14}/><span>{card.city}{distance&&<><span aria-hidden="true"> · </span><strong className="sw-distance-label" title="Distancia aproximada en línea recta entre localidades de referencia">{distance}</strong></>}</span></span></div><div className="sw-live-about"><strong>{project?'Sobre el proyecto':card.role==='Empresa'?'Sobre la empresa':'Sobre mí'}</strong><p className="sw-live-bio">{card.bio||'Sin descripción publicada.'}</p>{card.workMode&&<small className="sw-live-mode">{modeLabel(card.workMode)}</small>}{project&&<strong>Presupuesto: {'$'+Number(project.budget).toLocaleString('es-CL')}</strong>}</div>
   <button type="button" className="chip sw-live-more" onClick={onOpen}><Info size={16}/> Más información <ChevronRight size={16}/></button>
   <SwipeRealActions card={card} onAct={onAct} busy={busy} allowPass={swipe}/>
   {!project&&<button type="button" className="btn sw-live-portfolio" onClick={onPortfolio}>Ver portafolio completo <ChevronRight size={16}/></button>}
  </div>
 </article>
}
export function SwipeRealDetail({card:source,portfolio=false,onBack,onPortfolio,onAct,busy,allowPass=true,distance='',referenceCity=''}){
 const card=publicSwipeCard(source),project=source.project
 if(project)return createPortal(<div className="sw-live-overlay"><Overlay title="Información del proyecto" onBack={onBack} footer={<div className="matchter-explore-actions"><SwipeRealActions card={card} onAct={onAct} busy={busy} allowPass={allowPass}/></div>}><h2>{project.title}</h2><ProjectSummary project={project}/>{distance&&<p>{distance}</p>}</Overlay></div>,document.getElementById('root')||document.body)
 return createPortal(<div className="sw-live-overlay"><Overlay title={portfolio?'Portafolio':'Perfil profesional'} onBack={onBack} footer={<div className="matchter-explore-actions"><SwipeRealActions card={card} onAct={onAct} busy={busy} allowPass={allowPass}/></div>}>
  <div className="card row"><div className="av sw-live-detail-avatar">{initials(card.name)}</div><div><b>{card.name}</b><div className="mut">{displayRole(card.role)} · {card.city}</div>{distance&&<small className="sw-distance-label" title="Distancia aproximada en línea recta entre localidades de referencia">{distance}</small>}<small>Sin fotografía publicada</small><AvailabilityBadge status={card.availability}/></div></div>
  {portfolio?<div className="card sw-live-empty"><ImageOff size={30}/><b>Portafolio no disponible</b><p className="mut">La publicación de fotografías y videos aún no está conectada a SWIPE funcional.</p></div>:<><h2>Sobre mí</h2><div className="card"><b>{card.specialty}</b><p>{card.bio||'Sin descripción publicada.'}</p>{card.workMode&&<small>{modeLabel(card.workMode)}</small>}</div><div className="card"><div className="row sp"><b>Portafolio de proyectos</b><button type="button" className="chip" onClick={onPortfolio}>Ver portafolio</button></div><p className="mut">Contenido audiovisual aún no disponible.</p></div><div className="card"><b>Calificaciones y verificación</b><p className="mut">Sin datos de reputación o verificación disponibles. Los antecedentes visibles fueron declarados por el proveedor.</p></div><CoverageCard city={card.city} radius={card.coverageRadius??null} distance={distance} referenceCity={referenceCity}/></>}
 </Overlay></div>,document.getElementById('root')||document.body)
}
