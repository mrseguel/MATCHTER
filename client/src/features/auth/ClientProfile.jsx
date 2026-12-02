import React,{useEffect,useState} from 'react'
import {UserRound,Camera,MapPin,ArrowLeftRight,ChevronDown,ChevronRight,ShieldCheck,Star,Send,FolderOpen,Wallet,ShieldAlert,ContactRound,Eye,LockKeyhole,LogOut,Images,CalendarCheck,HardHat} from 'lucide-react'
import {detailsRequest} from './profileDetailsApi.js'
import {ProfileDetailsEditor} from './ProfileDetailsEditor.jsx'
import './clientProfile.css'
import {ProfileRating} from './ProfileReputation.jsx'
import {AvailabilityBadge,useProviderAvailability} from './ProviderAvailability.jsx'
import {displayRole} from '../../profileRoles.js'
import {swipeRequest} from './swipeApi.js'
import {ProviderCoveragePage} from './ProviderCoverage.jsx'

function usePrivateDetails(client,enabled=true,role='Cliente'){
 const [details,setDetails]=useState(null)
 useEffect(()=>{let alive=true;if(enabled)detailsRequest(client,role).then(d=>{if(alive)setDetails(d)}).catch(()=>{});return()=>{alive=false}},[client,enabled,role])
 return details
}
function Avatar({onPhoto,disabled=false}){
 return <span className="cp-avatar-wrap"><span className="cp-avatar"><UserRound size={36} strokeWidth={1.5}/></span>{onPhoto&&<button type="button" className="cp-camera" aria-label="Cambiar fotografía de perfil" disabled={disabled} onClick={onPhoto}><Camera size={14}/></button>}</span>
}
export function ClientProfile({client,session,ready,blocked,open,onToggle,roleMenu,onOpen,onProjects,onLogout,projectsEnabled,walletEnabled,claimsEnabled,extraShortcuts=[],role='Cliente'}){
 const provider=role!=='Cliente',details=usePrivateDetails(client,ready,role)
 const availability=useProviderAvailability(client,role,ready&&provider)
 const groups=[
 ['Mi actividad',[
 ...(!provider?[['favorites','Mis favoritos','Perfiles que has guardado',Star,true]]:[]),
 ['requests','Mis solicitudes',provider?'Solicitudes recibidas y Matches':'Solicitudes enviadas y Matches',Send,true],
 ['projects','Mis proyectos',provider?'Obras en ejecución y finalizadas':'Gestiona tus obras y contratos',FolderOpen,projectsEnabled]]],
 ['Gestión y respaldo',[
 ['wallet','Wallet','Medios de pago y movimientos',Wallet,walletEnabled],
 ['claims','Mis reclamos','Seguimiento y resolución de casos',ShieldAlert,claimsEnabled]]],
 ['Mi cuenta',[
 ...(provider?[['professional','Mis antecedentes profesionales','Oficios, especialidades y experiencia',HardHat,true]]:[]),
 ['personal','Mis datos personales','Administra tus antecedentes privados',ContactRound,true],
 ['public-profile','Mi perfil público','Vista previa de tu presentación',Eye,true],
 ['privacy','Privacidad y seguridad','Información y visibilidad de tus datos',LockKeyhole,true]]]]
 if(provider)groups.unshift(['Mi actividad profesional',[
 ['provider-card','Mi tarjeta de Explorar','Administra tu presentación y visibilidad',ContactRound,true],
 ['portfolio','Mi portafolio','Fotografías y videos de tus trabajos',Images,true],
 ['availability','Mi disponibilidad',null,CalendarCheck,true],
 ['workzone','Mi zona de trabajo','Ubicación y cobertura geográfica',MapPin,true]]])
 if(extraShortcuts.length)groups.push(['Otros accesos',extraShortcuts.map(([key,label,_enabled,Icon])=>[key,label,'',Icon,true])])
 return <div className="cp-root" aria-label={provider?"Mi perfil profesional":"Mi perfil de cliente"}>
 <section className="cp-identity"><div className="cp-identity-row"><Avatar disabled={blocked||!ready} onPhoto={()=>onOpen('photo')}/><div className="cp-person"><h2>{session?.user?.name||'Mi cuenta'}</h2><span>{provider?displayRole(role):"Perfil de cliente"}</span><small><MapPin size={13}/>{details?.city||'Localidad sin indicar'}</small></div><ProfileRating disabled={blocked||!ready} onOpen={()=>onOpen('ratings')}/></div>
 <button type="button" className="cp-switch" aria-expanded={open} disabled={blocked||!ready} onClick={onToggle}><ArrowLeftRight size={17}/><span>Cambiar perfil</span><ChevronDown size={17}/></button>{open&&roleMenu}</section>
 <section className="cp-verification"><div className="cp-verification-row"><span className="cp-icon"><ShieldCheck size={25}/></span><div><strong>Verificación de identidad</strong><p>{provider?"Genera mayor confianza con tus clientes.":"Genera mayor confianza al contratar."}</p></div></div><button type="button" className="cp-verify" disabled={blocked||!ready} onClick={()=>onOpen('verification')}>Verificar mi identidad</button></section>
 {groups.map(([title,items])=><section key={title} className="cp-group"><h3>{title}</h3><div className="cp-menu mt-functional-shortcuts">{items.map(([key,label,desc,Icon,enabled])=><button key={key} type="button" className="cp-menu-row" disabled={blocked||!ready||!enabled} onClick={()=>key==='projects'?onProjects():onOpen(key)}><span className="cp-icon"><Icon size={20}/></span><span className="cp-menu-copy"><b>{label}</b><small>{key==='availability'?<AvailabilityBadge status={availability.status}/>:enabled?desc:'En integración'}</small></span><ChevronRight size={17}/></button>)}</div></section>)}
 <button type="button" className="cp-logout" disabled={blocked} onClick={onLogout}><LogOut size={17}/> Cerrar sesión</button></div>
}
export function ClientProfilePage({section,client,session,role='Cliente'}){
 const provider=role!=='Cliente',details=usePrivateDetails(client,section==='public-profile',role)
 const [published,setPublished]=useState(null),[loading,setLoading]=useState(false)
 useEffect(()=>{let alive=true;if(provider&&section==='public-profile'){setLoading(true);swipeRequest(client,'own',role).then(r=>{if(alive)setPublished(r.card||null)}).catch(()=>{}).finally(()=>{if(alive)setLoading(false)})}return()=>{alive=false}},[client,section,role,provider])
 if(section==='workzone'&&provider)return <ProviderCoveragePage client={client} role={role}/>
 if(section==='professional')return <div className="cp-root">{section==='workzone'&&<section className="cp-panel"><h3>Localidad de referencia</h3><p>Actualiza tu localidad privada. La ubicación pública y las distancias de Explorar se basan en la ciudad de tu tarjeta publicada. El radio máximo de trabajo aún no está integrado.</p></section>}<ProfileDetailsEditor client={client} role={role}/></div>
 if(section==='portfolio')return <div className="cp-root"><section className="cp-panel"><span className="cp-icon"><Images size={25}/></span><h3>Mi portafolio</h3><p>El almacenamiento de fotografías y videos de tus proyectos todavía no está habilitado.</p></section></div>
 if(section==='public-profile'&&provider)return <div className="cp-root"><section className="cp-panel"><small className="cp-preview">Vista previa de tu tarjeta de Explorar</small>{loading?<p>Consultando tarjeta…</p>:published?<><h3>{published.displayName}</h3><p>{published.city} · {published.specialty}</p><p>{published.bio||'Sin descripción publicada.'}</p><p>{published.published?'Tarjeta publicada en el directorio de pruebas.':'Tarjeta no publicada.'}</p></>:<p>No hay una tarjeta disponible. Puedes prepararla desde Mi tarjeta de Explorar.</p>}</section></div>
 if(section==='personal')return <div className="cp-root"><section className="cp-panel"><h3>Datos de la cuenta</h3><dl><dt>Nombre</dt><dd>{session?.user?.name||'No indicado'}</dd><dt>Correo electrónico</dt><dd>{session?.user?.email||'No indicado'}</dd></dl><p>Los datos de la cuenta provienen de tu sesión. La edición de RUT, teléfono y dirección todavía no está habilitada.</p></section>{!provider&&<ProfileDetailsEditor client={client} role="Cliente"/>}</div>
 if(section==='public-profile')return <div className="cp-root"><section className="cp-panel"><small className="cp-preview">Vista previa privada · no publicado</small><div className="cp-identity-row"><Avatar/><div className="cp-person"><h2>{session?.user?.name||'Mi cuenta'}</h2><span>Cliente</span><small>{details?.city||'Localidad sin indicar'}</small></div></div><h3>Acerca de mí</h3><p>{details?.bio||'Sin descripción disponible.'}</p><h3>Verificación y reputación</h3><p>Sin datos públicos disponibles. Esta vista previa solo es visible para ti; no publica tus antecedentes.</p></section></div>
 const info={
 photo:['Fotografía de perfil','La selección y publicación de fotografías se habilitará cuando se complete el almacenamiento seguro de imágenes. Por ahora no se suben ni guardan fotografías.',Camera],
 verification:['Verificación de identidad','La verificación requiere integrar un proveedor habilitado. Por ahora no se solicitan documentos ni se otorgan distintivos de verificación.',ShieldCheck],
 privacy:['Privacidad y seguridad','Tus antecedentes de cada modalidad se guardan por separado. El correo de la cuenta y los antecedentes privados no se publican desde este módulo. Los controles individuales de visibilidad aún no están disponibles.',LockKeyhole]}
 const [title,copy,Icon]=info[section]||info.privacy
 return <div className="cp-root"><section className="cp-panel"><span className="cp-icon"><Icon size={25}/></span><h3>{title}</h3><p>{copy}</p>{section==='privacy'&&<><h3>Antecedentes privados</h3><p>RUT, dirección particular, contacto y documentación de identidad no deben mostrarse en un perfil público.</p></>}</section></div>
}
