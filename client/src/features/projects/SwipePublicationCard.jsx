import React from 'react'
import {Folder,ChevronRight} from 'lucide-react'
import {SwipeNavIcon} from '../settings/SwipeNavIcon.jsx'
import './myProjects.css'
import {surfaceLabel} from './surface.js'
const clp=n=>n==null?'Por definir':new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP'}).format(n)
export function SwipePublicationCard({publication:x,busy=false,showSwipeLabel=true,onOpen,onUse,onClose}){
 return <article className="mp-card mp-swipe-project" data-publication-id={x.id}>
 <div className="mp-row"><Folder size={24} color="var(--o,#f58220)"/>{showSwipeLabel&&<span className="mp-swipe-lockup"><SwipeNavIcon size={26}/><b>Swipe</b></span>}</div>
 <div><h3>{x.details.projectTitle}</h3><small>{x.details.location}{x.details.area?' · '+surfaceLabel(x.details.area):''}</small></div>
 <div className="mp-row"><span className="mp-swipe-status">{x.published?'Proyecto activo en Swipe':'Retirado de Swipe'}</span><b>{clp(x.details.budget)}</b></div>
 <button type="button" className="mp-primary mp-primary-swipe" onClick={()=>onOpen(x.id,'view')}>Ver proyecto <ChevronRight size={17}/></button>
 {x.published&&<><div className="mp-actions"><button type="button" disabled={busy} onClick={()=>onOpen(x.id,'edit')}>Modificar proyecto</button><button type="button" disabled={busy} onClick={()=>onUse(x.id)}>Explorar en Swipe</button></div><button type="button" className="mp-withdraw" disabled={busy} onClick={()=>{if(window.confirm('¿Retirar este proyecto de Swipe? Dejará de aparecer como activo.'))onClose(x.id)}}>Retirar de Swipe</button></>}
 </article>
}
