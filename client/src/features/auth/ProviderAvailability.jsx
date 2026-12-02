import React,{useEffect,useState} from 'react'
import {CheckCircle2,Circle} from 'lucide-react'
import {swipeRequest} from './swipeApi.js'
import './providerAvailability.css'
export const AVAILABILITY=Object.freeze([
 {key:'available',name:'Disponible',color:'#22a35a',desc:'Puedo recibir nuevos proyectos.'},
 {key:'limited',name:'Disponibilidad limitada',color:'#e5a423',desc:'Tengo trabajos en ejecución, pero puedo evaluar nuevas solicitudes.'},
 {key:'unavailable',name:'No disponible',color:'#d94a4a',desc:'Por ahora no puedo asumir nuevos proyectos.'}
])
export function availabilityOption(value){return AVAILABILITY.find(x=>x.key===value)||null}
export function useProviderAvailability(client,role,enabled=true){
 const [data,setData]=useState({status:null,ready:false,error:''}),[version,setVersion]=useState(0)
 useEffect(()=>{let alive=true;setData({status:null,ready:false,error:''});if(enabled)swipeRequest(client,'availability',role).then(r=>{if(!alive)return;if(r.role!==role||r.status!==null&&!availabilityOption(r.status))throw Error('Disponibilidad no válida');setData({status:r.status,ready:true,error:''})}).catch(e=>{if(alive)setData({status:null,ready:false,error:e.message})});return()=>{alive=false}},[client,role,enabled,version])
 return {...data,reload:()=>setVersion(v=>v+1),confirm:status=>setData({status,ready:true,error:''})}
}
export function AvailabilityBadge({status,overlay=false}){
 const option=availabilityOption(status)
 if(!option)return overlay?null:<span className="pa-inline pa-unknown">Disponibilidad sin indicar</span>
 return <span className={overlay?'pa-badge':'pa-inline'} data-status={option.key} style={{'--pa-color':option.color}}><i aria-hidden="true"/>{option.name}</span>
}
export function AvailabilityPage({client,role}){
 const {status,ready,error,reload,confirm}=useProviderAvailability(client,role)
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[saveError,setSaveError]=useState('')
 async function select(value){if(busy||!ready||value===status)return;setBusy(true);setNotice('');setSaveError('');try{const r=await swipeRequest(client,'availability',role,{status:value});if(r.role!==role||r.status!==value)throw Error('No se confirmó el cambio');confirm(r.status);setNotice('Disponibilidad actualizada.')}catch(e){setSaveError(e.message)}finally{setBusy(false)}}
 return <section className="cp-root pa-page"><h3>Disponibilidad para nuevos proyectos</h3><p className="pa-help">Tu selección será visible en tu tarjeta publicada en Explorar. Puedes cambiarla cuando quieras; no afecta tu reputación.</p>{!ready&&<p role="status">{error?'No se pudo consultar tu disponibilidad.':'Consultando disponibilidad…'}</p>}{error&&<button type="button" className="mai-secondary" onClick={reload}>Reintentar</button>}<div className="pa-options" role="group" aria-label="Disponibilidad para nuevos proyectos">{AVAILABILITY.map(o=><button key={o.key} type="button" className="pa-option" data-status={o.key} style={{'--pa-color':o.color}} aria-pressed={ready&&status===o.key} disabled={!ready||busy} onClick={()=>select(o.key)}><i aria-hidden="true"/><span><b>{o.name}</b><small>{o.desc}</small></span>{ready&&status===o.key?<CheckCircle2 size={22}/>:<Circle size={22}/>}</button>)}</div>{notice&&<p className="mai-notice" role="status">{notice}</p>}{saveError&&<p className="mai-error" role="alert">{saveError}</p>}</section>
}
