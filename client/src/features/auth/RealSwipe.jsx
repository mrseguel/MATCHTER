import React,{useEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,Bookmark,Check,Heart,RefreshCw,Send,UserRound,X,MapPin,Hammer,Inbox,Eye,EyeOff,Filter} from 'lucide-react'
import {displayRole} from '../../profileRoles.js'
import {ARAUCANIA_CITIES} from './araucaniaCities.js'
import {swipeRequest} from './swipeApi.js'
import './swipeReal.css'
import {SwipeRealCard,SwipeRealDetail} from './SwipeRealVisual.jsx'
import {invitationDetails} from './swipeVisualModel.js'
import {RequestForm} from '../../components/RequestForm.jsx'
import {createPortal} from 'react-dom'
import {MatchScreen} from '../../approved/visual.js'
const modes=['Maestro o contratista','Profesional','Empresa']
const money=n=>new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(n)
const statusLabel={pending:'Pendiente',accepted:'Match',rejected:'Rechazada'}
const emptyCard=()=>({displayName:'',city:'',specialty:'',bio:'',workMode:''})
const modeLabel=v=>({Independiente:'Maestro independiente','Con equipo':'Maestro con equipo',Contratista:'Contratista'})[v]||v
export function RealSwipe({client,role,onOpenMessages}){
 const customer=role==='Cliente'
 const [tab,setTab]=useState(customer?'discover':'inbox')
 const [cards,setCards]=useState([]),[passed,setPassed]=useState([]),[filters,setFilters]=useState({search:'',city:'',kind:''}),[applied,setApplied]=useState({search:'',city:'',kind:''}),[requests,setRequests]=useState([]),[card,setCard]=useState(emptyCard),[published,setPublished]=useState(false),[consent,setConsent]=useState(false),[invite,setInvite]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[ready,setReady]=useState(false),[version,setVersion]=useState(0)
 const lock=useRef(false)
 const [details,setDetails]=useState(null),[filterOpen,setFilterOpen]=useState(false),[match,setMatch]=useState(null)
 const refresh=()=>setVersion(v=>v+1)
 const active=cards.find(c=>!passed.includes(c.id))
 useEffect(()=>{
  let alive=true
  setBusy(true);setReady(false);setError('')
  const call=tab==='discover'?swipeRequest(client,'cards',role,undefined,applied):tab==='favorites'?swipeRequest(client,'favorites',role):tab==='inbox'?swipeRequest(client,'requests',role):swipeRequest(client,'own',role)
  call.then(d=>{if(!alive)return
   if(tab==='discover'||tab==='favorites')setCards(Array.isArray(d.cards)?d.cards:[])
   else if(tab==='inbox')setRequests(Array.isArray(d.requests)?d.requests:[])
   else{setCard(d.card?Object.fromEntries(Object.keys(emptyCard()).map(k=>[k,d.card[k]||''])):emptyCard());setPublished(d.card?.published===true);setConsent(false)}
   setReady(true)
  }).catch(e=>{if(alive)setError(e.message)}).finally(()=>{if(alive)setBusy(false)})
  return()=>{alive=false}
 },[client,role,tab,applied,version])
 function navigate(next){if(busy||lock.current)return;setDetails(null);setFilterOpen(false);setTab(next);setPassed([]);setInvite(null);setNotice('');setError('');setReady(false)}
 async function run(fn){if(lock.current||busy)return false;lock.current=true;setBusy(true);setError('');setNotice('');try{await fn();return true}catch(e){setError(e.message);return false}finally{lock.current=false;setBusy(false)}}
 function pass(c){if(c&&!busy)setPassed(p=>p.includes(c.id)?p:[...p,c.id])}
 function startInvite(c){if(!c||busy||lock.current)return;setDetails(null);setInvite(c);setError('');setNotice('')}
 async function saveFavorite(c){await run(async()=>{const saved=!c.saved;await swipeRequest(client,'favorite',role,{targetId:c.id,saved});setCards(prev=>tab==='favorites'&&!saved?prev.filter(p=>p.id!==c.id):prev.map(p=>p.id===c.id?{...p,saved}:p));setNotice(saved?'Perfil guardado. No se ha enviado ninguna solicitud.':'Perfil eliminado de favoritos.')})}
 async function send(values){return run(async()=>{
  const current=invite;if(!current)throw Error('Selecciona un perfil');
  const d=await swipeRequest(client,'invite',role,{targetId:current.id,details:invitationDetails(values)})
  setNotice(d.duplicate?'Esta solicitud ya existe: '+(statusLabel[d.request.status]||d.request.status)+'.':'Solicitud privada enviada. Habrá Match solo si el destinatario acepta.')
  setPassed(p=>p.includes(current.id)?p:[...p,current.id]);setInvite(null)
 })}
 async function respond(r,decision){await run(async()=>{const d=await swipeRequest(client,'respond',role,{requestId:r.id,decision});setRequests(prev=>prev.map(x=>x.id===r.id?{...x,...d.request}:x));if(d.match&&d.request?.status==='accepted'&&d.match.requestId===r.id){setMatch({id:r.id,name:'Cliente'});setNotice('¡Es un Match! La solicitud fue aceptada.')}else setNotice(d.request?.status==='rejected'?'Solicitud rechazada.':'Solicitud actualizada.')})}
 async function publish(e){e.preventDefault();await run(async()=>{if(!consent)throw Error('Confirma qué datos serán visibles para otros usuarios de prueba');const d=await swipeRequest(client,'publish',role,{card});setPublished(d.card.published===true);setConsent(false);setNotice('Tarjeta publicada en el directorio privado de pruebas.')})}
 async function hide(){await run(async()=>{await swipeRequest(client,'hide',role,{});setPublished(false);setConsent(false);setNotice('Tarjeta retirada. Tus antecedentes y solicitudes anteriores se conservan.')})}
 const field=(key,setter)=>e=>setter(v=>({...v,[key]:e.target.value}))
 function act(c,action){if(busy||lock.current)return;if(action==='pass'){setDetails(null);pass(c)}else if(action==='save')saveFavorite(c);else if(action==='like')startInvite(c)}
 const cardView=(c,swipe=false)=><div className={swipe?'deck sw-live-deck':'sw-live-favorite'} key={c.id}><SwipeRealCard card={c} swipe={swipe} busy={busy} onAct={action=>act(c,action)} onOpen={()=>setDetails({id:c.id,portfolio:false})} onPortfolio={()=>setDetails({id:c.id,portfolio:true})}/></div>
 const detailCard=details?cards.find(c=>c.id===details.id):null
 useEffect(()=>{if(details&&!detailCard)setDetails(null)},[details,detailCard])
 return <section className="sw-real" aria-label="SWIPE real">
 <div className="sw-real-title"><h2>{customer?"Explorar":"SWIPE"}</h2><div className="sw-live-tools">{customer&&tab==="discover"&&<button type="button" className="chip mn-filter" aria-expanded={filterOpen} aria-label="Filtros de búsqueda" onClick={()=>setFilterOpen(v=>!v)}><Filter size={18}/> Filtros</button>}<button type="button" className="chip sw-refresh" disabled={busy} aria-label="Actualizar" onClick={refresh}><RefreshCw size={18}/></button></div></div>
 <nav className="sw-real-tabs" aria-label="Secciones SWIPE">{(customer?[['discover','Explorar'],['favorites','Favoritos'],['inbox','Solicitudes']]:[['inbox','Solicitudes'],['publish','Mi tarjeta']]).map(([k,l])=><button type="button" key={k} disabled={busy} aria-current={tab===k?'page':undefined} className={tab===k?'on':'mai-secondary'} onClick={()=>navigate(k)}>{l}</button>)}</nav>
 {error&&<p className="mai-error" role="alert">{error}</p>}{notice&&<p className="mai-notice" role="status">{notice}</p>}
 {tab==='discover'?<>
 {filterOpen&&<form className="fp sw-real-filters" onSubmit={e=>{e.preventDefault();setPassed([]);setApplied({...filters});setFilterOpen(false)}}><div className="row sp"><b>Filtros</b><button type="button" className="chip" disabled={busy} onClick={()=>{const clean={search:"",city:"",kind:""};setFilters(clean);setApplied(clean);setPassed([]);setFilterOpen(false)}}>Limpiar</button></div>
 <label>Especialidad o nombre<input maxLength={120} value={filters.search} onChange={field('search',setFilters)} placeholder="Ej. Electricidad"/></label>
 <label>Ciudad<select value={filters.city} onChange={field('city',setFilters)}><option value="">Todas las ciudades</option>{ARAUCANIA_CITIES.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Tipo de proveedor<select value={filters.kind} onChange={field('kind',setFilters)}><option value="">Todos</option>{modes.map(m=><option key={m} value={m}>{displayRole(m)}</option>)}</select></label>
 <p className="mut">Los filtros por distancia, disponibilidad y verificación aún no están conectados.</p><button className="btn" disabled={busy}>Aplicar filtros</button></form>}
 {ready&&(active?<><p className="sw-real-hint">Desliza hacia la izquierda para pasar o hacia la derecha para enviar una solicitud.</p>{cardView(active,true)}</>:<div className="sw-real-empty"><Inbox size={32}/><h3>{cards.length?'Ya exploraste estas tarjetas':'Aún no hay tarjetas disponibles'}</h3><p>{cards.length?'Puedes volver a recorrerlas.':'Amplía los filtros o espera a que otros usuarios de prueba publiquen sus servicios.'}</p>{cards.length>0&&<button type="button" className="mai-secondary" onClick={()=>setPassed([])}>Volver a explorar</button>}</div>)}
 </>:tab==='favorites'?ready&&(cards.length?cards.map(c=>cardView(c)): <p>No tienes perfiles guardados disponibles.</p>):tab==='inbox'?ready&&(requests.length?requests.map(r=><article key={r.id} className="card private-request sw-real-request"><span className={"tag "+(r.status==="accepted"?"g":r.status==="rejected"?"r":"")}>{statusLabel[r.status]||r.status}</span><h3>{r.details?.projectTitle}</h3><small>{r.direction==='outgoing'?'Enviada a '+r.providerName:'Solicitud recibida de un cliente'}</small><p>{r.details?.description}</p>{r.details?.specifications&&<p>Especificaciones: {r.details.specifications}</p>}<p>{r.details?.location}{r.details?.budget!=null?' · '+money(r.details.budget):''}</p>{r.details?.antecedents&&<p>Antecedentes: {r.details.antecedents}</p>}
 {r.status==='pending'&&r.direction==='incoming'&&<div className="sw-real-actions"><button className="mai-secondary" disabled={busy} onClick={()=>respond(r,'rejected')}>Rechazar</button><button disabled={busy} onClick={()=>respond(r,'accepted')}>Aceptar y crear Match</button></div>}
 {r.status==='accepted'&&<><p className="mai-notice">Match confirmado.</p><button type="button" disabled={busy} onClick={()=>onOpenMessages(r.id)}>Iniciar conversación</button></>}</article>):<div className="sw-real-empty"><Inbox size={30}/><p>Aún no tienes solicitudes.</p></div>):tab==='publish'&&ready?<form className="sw-real-form" onSubmit={publish}>
 <h3>{published?'Tu tarjeta está visible':'Publica tu tarjeta de servicios'}</h3><p>Elige expresamente la información que podrán ver los demás usuarios autenticados del entorno de pruebas. Tus antecedentes privados no se publican automáticamente.</p>
 <label>Nombre visible *<input required value={card.displayName} maxLength={150} onChange={field('displayName',setCard)} placeholder="Nombre de prueba o nombre comercial"/></label>
 <label>Ciudad *<select required value={card.city} onChange={field('city',setCard)}><option value="">Selecciona tu ciudad</option>{ARAUCANIA_CITIES.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Especialidad *<input required value={card.specialty} maxLength={120} onChange={field('specialty',setCard)}/></label>
 {role==='Maestro o contratista'&&<label>Modalidad *<select required value={card.workMode} onChange={field('workMode',setCard)}><option value="">Selecciona</option><option value="Independiente">Maestro independiente</option><option value="Con equipo">Maestro con equipo</option><option value="Contratista">Contratista</option></select></label>}
 <label>Descripción visible<textarea rows={4} maxLength={600} value={card.bio} onChange={field('bio',setCard)}/></label>
 <label className="sw-real-consent"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/> Autorizo mostrar estos campos a otros usuarios de prueba. No contienen datos sensibles.</label>
 <button disabled={busy||!consent}>{published?'Actualizar tarjeta visible':'Publicar tarjeta'}</button>
 {published&&<button disabled={busy} type="button" className="mai-secondary" onClick={hide}><EyeOff size={16}/> Retirar tarjeta</button>}
 </form>:null}
 {!ready&&busy&&<p role="status">Cargando SWIPE…</p>}
 {detailCard&&!invite&&<SwipeRealDetail card={detailCard} portfolio={details.portfolio} onBack={()=>setDetails(details.portfolio?{id:detailCard.id,portfolio:false}:null)} onPortfolio={()=>setDetails({id:detailCard.id,portfolio:true})} onAct={action=>act(detailCard,action)} busy={busy} allowPass={tab==="discover"}/>}
 {invite&&createPortal(<div className="sw-live-overlay"><RequestForm functional draft={{kind:"profile_invitation",client:{id:"active-authenticated-profile",loc:""},provider:{id:invite.id,name:invite.displayName}}} onClose={()=>{if(!lock.current){setInvite(null);setError("")}}} onSubmit={send} error={error}/></div>,document.getElementById("root")||document.body)}
 {match&&createPortal(<div className="sw-live-overlay"><MatchScreen p={{name:match.name,c:"#16334e",e:"👤"}} onContract={()=>{const id=match.id;setMatch(null);onOpenMessages(id)}} onClose={()=>setMatch(null)}/></div>,document.getElementById("root")||document.body)}
 </section>
}
