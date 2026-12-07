import {ConectaFeed} from './ConectaFeed.jsx'
import {boundedIndex,nextCardIndex} from './conectaNavigation.mjs'
import React,{useEffect,useRef,useState} from 'react'
import {RefreshCw,Inbox,EyeOff,SlidersHorizontal,Bell,Compass,Hammer,Zap,Wrench,Ruler,BrickWall,PaintRoller,House,Briefcase,Layers,Flame,Plus} from 'lucide-react'
import {displayRole} from '../../profileRoles.js'
import {ARAUCANIA_CITIES} from './araucaniaCities.js'
import {swipeRequest} from './swipeApi.js'
import './swipeReal.css'
import {SwipeRealCard,SwipeRealDetail} from './SwipeRealVisual.jsx'
import {MainPhotoEditor} from './SwipeMedia.jsx'
import {invitationDetails} from './swipeVisualModel.js'
import {detailsRequest} from './profileDetailsApi.js'
import {referenceLocality,localityDistance,distanceLabel,withinRadius} from './localityDistance.js'
import {RequestForm} from '../../components/RequestForm.jsx'
import {createPortal} from 'react-dom'
import {MatchScreen,Overlay} from '../../approved/visual.js'
import {CaseNotices} from './CaseCompletionPanels.jsx'
import {messagesRequest} from './messagesApi.js'
import {SwipeWelcome,ProjectContext,PublicProjectsPanel,projectCard,PROJECT_CATEGORIES,PROJECT_TARGETS} from './PublicSwipeProjects.jsx'
const quickSpecialties=[['','Todos',Compass],['obra-gruesa','Obra gruesa',Hammer],['electricidad','Electricidad',Zap],['gasfiteria','Gasfitería',Wrench],['carpinteria','Carpintería',Ruler],['albanileria','Albañilería',BrickWall],['enfierradura','Enfierradura',Layers],['soldadura','Soldadura',Flame],['pintura','Pintura',PaintRoller],['techumbres','Techumbres',House],['remodelacion','Remodelación',Hammer],['arquitectura','Arquitectura',Ruler],['ingenieria','Ingeniería',Briefcase],['ceramica','Cerámica',BrickWall],['yeso','Yeso-cartón',Layers],['climatizacion','Climatización',Wrench]]
function QuickSpecialties({value,onSelect,busy,scrollPosition}){
 const sc=useRef(null);
 useEffect(()=>{if(sc.current)sc.current.scrollLeft=scrollPosition.current},[scrollPosition]);
 return <div className="sw-quick-specialties" data-no-swipe><span className="sw-quick-title">Especialidades</span><div ref={sc} className="sw-quick-scroll" onScroll={e=>{scrollPosition.current=e.currentTarget.scrollLeft}} role="group" aria-label="Filtro rápido de especialidades">{quickSpecialties.map(([id,label,Icon])=><button key={id} type="button" aria-pressed={value===id} disabled={busy} onClick={()=>onSelect(id)}><Icon size={12} aria-hidden="true"/><span>{label}</span></button>)}</div></div>
}
const modes=['Maestro o contratista','Profesional','Empresa']
const money=n=>new Intl.NumberFormat('es-CL',{style:'currency',currency:'CLP',maximumFractionDigits:0}).format(n)
const statusLabel={pending:'Pendiente',accepted:'Conexión',rejected:'Rechazada'}
const emptyCard=()=>({displayName:'',city:'',specialty:'',bio:'',workMode:''})
export function RealSwipe({client,role,onOpenMessages,headerLeft,headerRight,favoritesOnly=false,requestsOnly=false,publishOnly=false,conectaAccountId=null}){
 const customer=role==='Cliente'
 const [referenceCity,setReferenceCity]=useState(null),[radius,setRadius]=useState(null),[appliedRadius,setAppliedRadius]=useState(null)
 useEffect(()=>{let alive=true;setReferenceCity(null);setRadius(null);setAppliedRadius(null);const getPrivate=()=>detailsRequest(client,role).then(d=>referenceLocality(d.city));const lookup=customer?getPrivate():swipeRequest(client,'own',role).then(d=>referenceLocality(d.card?.city)||getPrivate()).catch(getPrivate);lookup.then(city=>{if(alive)setReferenceCity(city)}).catch(()=>{});return()=>{alive=false}},[client,role,customer])
 const [tab,setTab]=useState(favoritesOnly?'favorites':requestsOnly?'inbox':publishOnly?'publish':'discover')
 const [cards,setCards]=useState([]),[passed,setPassed]=useState([]),[filters,setFilters]=useState({search:'',city:'',kind:'',availability:''}),[applied,setApplied]=useState({search:'',city:'',kind:'',availability:''}),[requests,setRequests]=useState([]),[card,setCard]=useState(emptyCard),[published,setPublished]=useState(false),[consent,setConsent]=useState(false),[invite,setInvite]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[ready,setReady]=useState(false),[version,setVersion]=useState(0)
 const [quickSpecialty,setQuickSpecialty]=useState(''),quickScroll=useRef(0)
 const [noticesOpen,setNoticesOpen]=useState(false),[noticesEnabled,setNoticesEnabled]=useState(false),[noticeCount,setNoticeCount]=useState(0)
 useEffect(()=>{if(!headerRight)return;let alive=true;fetch('/api/auth-preview/config').then(r=>r.ok?r.json():null).then(r=>{if(alive)setNoticesEnabled(r?.caseCompletionEnabled===true)}).catch(()=>{});return()=>{alive=false}},[headerRight])
 useEffect(()=>{if(!noticesEnabled)return;let alive=true;setNoticeCount(0);async function load(){try{const r=await messagesRequest(client,'case-notices',role);if(alive)setNoticeCount(r.notices.filter(n=>!n.read).length)}catch{}}load();const timer=setInterval(load,15000);return()=>{alive=false;clearInterval(timer)}},[noticesEnabled,client,role])
 const [favoriteNotice,setFavoriteNotice]=useState('')
 useEffect(()=>{if(!favoriteNotice)return;const timer=setTimeout(()=>setFavoriteNotice(''),2000);return()=>clearTimeout(timer)},[favoriteNotice])
 const [publicProjects,setPublicProjects]=useState([]),[projectsReady,setProjectsReady]=useState(!customer),[selectedProjectId,setSelectedProjectId]=useState(null),[projectLoadError,setProjectLoadError]=useState(''),[welcomeSeen,setWelcomeSeen]=useState(false),[projectMode,setProjectMode]=useState('create')
 const selectedProject=publicProjects.find(p=>p.published&&p.id===selectedProjectId)
 useEffect(()=>{if(!customer)return;let alive=true;setProjectsReady(false);setProjectLoadError('');swipeRequest(client,'public-projects',role).then(r=>{if(alive){setPublicProjects(r.projects||[]);setSelectedProjectId(r.selectedProjectId??null);setWelcomeSeen(r.welcomeSeen===true);setProjectsReady(true)}}).catch(e=>{if(alive)setProjectLoadError(e.message)});return()=>{alive=false}},[client,role,customer,version])
 const showWelcome=customer&&tab==='discover'&&projectsReady&&!welcomeSeen&&!favoritesOnly&&!requestsOnly&&!publishOnly
 const [addProjectTip,setAddProjectTip]=useState(false),addTipShown=useRef(false)
 const addProjectVisible=customer&&projectsReady&&welcomeSeen&&tab!=='projects'&&!favoritesOnly&&!requestsOnly&&!publishOnly&&!!headerLeft
 useEffect(()=>{if(!addProjectVisible||addTipShown.current)return;addTipShown.current=true;setAddProjectTip(true);const timer=setTimeout(()=>setAddProjectTip(false),2800);return()=>{clearTimeout(timer);setAddProjectTip(false)}},[addProjectVisible])
 const lock=useRef(false),favoriteTab=useRef(null),mounted=useRef(true),animation=useRef(null)
 const [passHistory,setPassHistory]=useState([]),[requestFilter,setRequestFilter]=useState('pending')
 const [conectaIndex,setConectaIndex]=useState(0)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;animation.current?.cancel?.()}},[])
 const filteredRequests=requests.filter(r=>requestFilter==='history'?r.status==='rejected':r.status===(requestFilter==='matches'?'accepted':'pending'))
 const [details,setDetails]=useState(null),[filterOpen,setFilterOpen]=useState(false),[match,setMatch]=useState(null)
 const refresh=()=>{if(!busy&&!lock.current){setDetails(null);setVersion(v=>v+1)}}
 const visibleCards=cards.filter(c=>withinRadius(referenceCity,c.city,appliedRadius))
 const deckIndex=boundedIndex(conectaIndex,visibleCards.length)
 const active=visibleCards[deckIndex]
 function advance(c){if(c)setConectaIndex(i=>nextCardIndex(visibleCards,c.id,i))}
 useEffect(()=>{
  let alive=true
  setBusy(true);setReady(false);setError('')
  if(tab==='projects'||customer&&tab==='discover'&&(!projectsReady||!welcomeSeen)){setReady(false);setBusy(false);return()=>{alive=false}}
  const query=customer?{...applied,...(!selectedProject&&quickSpecialty?{specialtyFilter:quickSpecialty}:{}),...(selectedProject&&selectedProject.targetRole!=='Todos'?{kind:selectedProject.targetRole,workMode:selectedProject.details?.targetWorkMode||''}:{})}:{search:applied.search,city:applied.city,category:applied.kind}
  const call=tab==='discover'?swipeRequest(client,customer?'cards':'project-cards',role,undefined,query):tab==='favorites'?swipeRequest(client,customer?'favorites':'project-favorites',role):tab==='inbox'?swipeRequest(client,'requests',role):swipeRequest(client,'own',role)
  call.then(d=>{if(!alive)return
   if(tab==='discover'||tab==='favorites')setCards(customer?(Array.isArray(d.cards)?d.cards:[]):(Array.isArray(d.projects)?d.projects.map(projectCard):[]))
   else if(tab==='inbox')setRequests(Array.isArray(d.requests)?d.requests:[])
   else{setCard(d.card?Object.fromEntries(Object.keys(emptyCard()).map(k=>[k,d.card[k]||''])):emptyCard());setPublished(d.card?.published===true);setConsent(false)}
   setReady(true)
  }).catch(e=>{if(alive)setError(e.message)}).finally(()=>{if(alive)setBusy(false)})
  return()=>{alive=false}
 },[client,role,tab,applied,version,selectedProject?.id,selectedProject?.targetRole,selectedProject?.details?.targetWorkMode,projectsReady,welcomeSeen,quickSpecialty])
 function chooseQuickSpecialty(id){if(busy||lock.current||quickSpecialty===id)return;setDetails(null);setInvite(null);setPassed([]);setPassHistory([]);setConectaIndex(0);setNotice('');setFavoriteNotice('');setReady(false);setQuickSpecialty(id)}
 function navigate(next){if(busy||lock.current||next===tab)return;setDetails(null);setFilterOpen(false);setTab(next);setInvite(null);setNotice('');setFavoriteNotice('');setError('');setReady(false)}
 async function run(fn){if(lock.current||busy)return false;lock.current=true;setBusy(true);setError('');setNotice('');setFavoriteNotice('');try{await fn();return true}catch(e){setError(e.message);return false}finally{lock.current=false;setBusy(false)}}
 function pass(c){if(c&&!busy){setPassed(p=>p.includes(c.id)?p:[...p,c.id]);advance(c)}}
 function startInvite(c){if(!c||busy||lock.current)return;setDetails(null);setError('');setNotice('');if(customer&&!projectsReady){setError(projectLoadError||'Espera a que se consulten tus proyectos.');return}if(customer&&selectedProject){run(async()=>{const d=await swipeRequest(client,'project-invite',role,{targetId:c.id,projectId:selectedProject.id});setNotice(d.duplicate?'Esta solicitud ya existe.':'Proyecto enviado. Habrá una conexión solo si el destinatario acepta.');setPassed(p=>p.includes(c.id)?p:[...p,c.id]);setPassHistory(p=>p.filter(id=>id!==c.id));advance(c)});return}setInvite(c)}
 async function createProject(project){return run(async()=>{const r=await swipeRequest(client,'public-projects',role,{project});setPublicProjects(p=>[r.project,...p]);setSelectedProjectId(r.project.id);setWelcomeSeen(true);setPassed([]);setPassHistory([]);setConectaIndex(0);setTab('discover');setNotice('Proyecto publicado y seleccionado para Explorar.')})}
 async function closeProject(projectId){return run(async()=>{await swipeRequest(client,'close-project',role,{projectId});setPublicProjects(p=>p.map(x=>x.id===projectId?{...x,published:false}:x));if(selectedProject?.id===projectId)setSelectedProjectId('');setNotice('Proyecto retirado de Explorar.')})}
 async function editProject(projectId,project){return run(async()=>{const r=await swipeRequest(client,'edit-project',role,{projectId,project});setPublicProjects(p=>p.map(x=>x.id===projectId?r.project:x));setTab('discover');setNotice('Proyecto actualizado.')})}
 async function selectProject(id){return run(async()=>{const r=await swipeRequest(client,'select-project',role,{projectId:id});if(r.welcomeSeen!==true||r.selectedProjectId!==id)throw Error('No se pudo confirmar la selección del proyecto');setSelectedProjectId(r.selectedProjectId);setWelcomeSeen(true);setPassed([]);setPassHistory([]);setConectaIndex(0);setDetails(null);setFilterOpen(false);setQuickSpecialty('');quickScroll.current=0;setTab('discover')})}
 function openProjectForm(){setProjectMode(selectedProject?'edit':'create');navigate('projects')}
 function openNewProjectForm(){setProjectMode('create');navigate('projects')}
 function celebrate(button){
  const target=favoriteTab.current;
  if(!button?.isConnected||!target?.isConnected||details||tab!=='discover')return;
  if(typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const svg=button.querySelector('svg');if(!svg||typeof button.animate!=='function')return;
  animation.current?.cancel?.();
  const a=button.getBoundingClientRect(),b=target.getBoundingClientRect();
  const fly=document.createElement('span');fly.className='sw-favorite-flight';fly.setAttribute('aria-hidden','true');
  const icon=svg.cloneNode(true);icon.setAttribute('fill','#ffd447');icon.setAttribute('stroke','#dca817');fly.appendChild(icon);
  Object.assign(fly.style,{left:(a.left+a.width/2-18)+'px',top:(a.top+a.height/2-18)+'px'});document.body.appendChild(fly);
  const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2;
  button.animate([{transform:'scale(1)'},{transform:'scale(1.19)'},{transform:'scale(1)'}],{duration:330});
  const anim=fly.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:'translate('+(dx+35)+'px,'+(dy*.45)+'px) rotate(20deg) scale(.85)',opacity:1,offset:.45},{transform:'translate('+dx+'px,'+dy+'px) scale(.3)',opacity:.15}],{duration:720,easing:'cubic-bezier(.4,0,.2,1)'});
  animation.current=anim;anim.oncancel=()=>fly.remove();anim.onfinish=()=>{fly.remove();if(target.isConnected)target.animate([{transform:'scale(1)'},{transform:'scale(1.06)',background:'#fff4c9'},{transform:'scale(1)'}],{duration:480});animation.current=null}
 }
 async function saveFavorite(c,button){await run(async()=>{const saved=!c.saved;const result=await swipeRequest(client,customer?'favorite':'project-favorite',role,customer?{targetId:c.id,saved}:{projectId:c.id,saved});if((customer?result?.targetId:result?.projectId)!==c.id||result?.saved!==saved)throw Error('El servidor no confirmó el cambio de favoritos');if(!mounted.current)return;setCards(prev=>tab==='favorites'&&!saved?prev.filter(p=>p.id!==c.id):prev.map(p=>p.id===c.id?{...p,saved}:p));setFavoriteNotice(customer?(saved?'Perfil guardado en Favoritos.':'Perfil eliminado de favoritos.'):(saved?'Proyecto guardado en Favoritos.':'Proyecto eliminado de favoritos.'));if(saved){try{celebrate(button)}catch{/* animation is optional, saved state remains confirmed */}}})}
 async function send(values){return run(async()=>{
  const current=invite;if(!current)throw Error('Selecciona un perfil');
  const d=customer?await swipeRequest(client,'invite',role,{targetId:current.id,details:invitationDetails(values)}):await swipeRequest(client,'project-interest',role,{projectId:current.id,message:values.message,budget:values.budget===''||values.budget==null?null:Number(values.budget),antecedents:values.antecedents||''})
  setNotice(d.duplicate?'Esta solicitud ya existe: '+(statusLabel[d.request.status]||d.request.status)+'.':(customer?'Solicitud privada enviada. Habrá una conexión solo si el destinatario acepta.':'Solicitud de interés enviada al cliente. Habrá una conexión solo si acepta.'))
  setPassed(p=>p.includes(current.id)?p:[...p,current.id]);setPassHistory(p=>p.filter(id=>id!==current.id));setInvite(null);advance(current)
 })}
 async function respond(r,decision){await run(async()=>{const d=await swipeRequest(client,'respond',role,{requestId:r.id,decision});setRequests(prev=>prev.map(x=>x.id===r.id?{...x,...d.request}:x));if(d.match&&d.request?.status==='accepted'&&d.match.requestId===r.id){setMatch({id:r.id,name:customer?r.providerName:'Cliente'});setRequestFilter('matches');setNotice('¡Nueva conexión! La solicitud fue aceptada.')}else setNotice(d.request?.status==='rejected'?'Solicitud rechazada.':'Solicitud actualizada.')})}
 async function publish(e){e.preventDefault();await run(async()=>{if(!consent)throw Error('Confirma qué datos serán visibles para otros usuarios de prueba');const d=await swipeRequest(client,'publish',role,{card});setPublished(d.card.published===true);setConsent(false);setNotice('Tarjeta publicada en el directorio privado de pruebas.')})}
 async function hide(){await run(async()=>{await swipeRequest(client,'hide',role,{});setPublished(false);setConsent(false);setNotice('Tarjeta retirada. Tus antecedentes y solicitudes anteriores se conservan.')})}
 const field=(key,setter)=>e=>setter(v=>({...v,[key]:e.target.value}))
 function act(c,action,button){if(busy||lock.current)return;if(action==='pass'){setDetails(null);pass(c)}else if(action==='save')saveFavorite(c,button);else if(action==='like')startInvite(c)}
 const quickFilter=customer&&projectsReady&&welcomeSeen&&!selectedProject&&tab==='discover'?<QuickSpecialties value={quickSpecialty} onSelect={chooseQuickSpecialty} busy={busy} scrollPosition={quickScroll}/>:null
 const fitScreen=tab==='discover'&&ready&&!!active&&!filterOpen&&!showWelcome&&!favoritesOnly&&!requestsOnly&&!publishOnly
 const cardView=(c,swipe=false)=><div className={swipe?'deck sw-live-deck':'sw-live-favorite'} key={c.id}><SwipeRealCard client={client} role={role} card={c} quickFilter={swipe?quickFilter:null} distance={distanceLabel(localityDistance(referenceCity,c.city))} swipe={swipe} busy={busy} onAct={(action,button)=>act(c,action,button)} onOpen={()=>setDetails({id:c.id,portfolio:false,clientInfo:!!c.project})} onPortfolio={()=>setDetails({id:c.id,portfolio:!c.project,clientInfo:false})}/></div>
 const detailCard=details?cards.find(c=>c.id===details.id):null
 useEffect(()=>{if(details&&!detailCard)setDetails(null)},[details,detailCard])
 return <section className={"sw-real"+(fitScreen?" sw-screen-fit":"")} aria-label="Conecta">
 {headerRight&&createPortal(<button type="button" className="sw-header-control mt-notifications-bell" aria-label="Notificaciones" title="Notificaciones" onClick={()=>setNoticesOpen(true)}><Bell size={22} strokeWidth={1.8}/>{noticesEnabled&&noticeCount>0&&<span className="mt-notifications-count" aria-label={noticeCount+' sin leer'}>{noticeCount>99?'99+':noticeCount}</span>}</button>,headerRight)}
 {noticesOpen&&createPortal(<div className="sw-live-overlay"><Overlay title="Notificaciones" onBack={()=>setNoticesOpen(false)}>{noticesEnabled?<CaseNotices client={client} role={role} onCount={setNoticeCount} onBack={()=>setNoticesOpen(false)}/>:<section className="mt-notifications-empty"><Bell size={32} strokeWidth={1.5}/><h2>Notificaciones</h2><p>El centro de notificaciones aún está en integración.</p><p className="mut">No hay notificaciones disponibles para mostrar.</p></section>}</Overlay></div>,document.getElementById('root')||document.body)}

 {!showWelcome&&tab!=='projects'&&!favoritesOnly&&!requestsOnly&&!publishOnly&&headerLeft&&createPortal(<button type="button" className="sw-header-control" aria-label="Filtros de búsqueda" title="Filtros" aria-expanded={filterOpen} disabled={busy} onClick={()=>{if(tab!=='discover'){navigate('discover');setFilterOpen(true)}else setFilterOpen(v=>!v)}}><SlidersHorizontal size={22}/></button>,headerLeft)}
 {addProjectVisible&&createPortal(<span className="sw-add-project-anchor"><button type="button" className="sw-header-control" aria-label="Agregar nuevo proyecto" title="Agregar nuevo proyecto" disabled={busy} onClick={()=>{setAddProjectTip(false);openNewProjectForm()}}><Plus size={22} strokeWidth={2}/></button>{addProjectTip&&<span className="sw-add-project-tip" role="status">Agregar nuevo proyecto</span>}</span>,headerLeft)}

 {!showWelcome&&tab!=='projects'&&!favoritesOnly&&!requestsOnly&&!publishOnly&&<div className="mp-filter sw-real-tabs sw-section-tabs" role="group" aria-label="Secciones de Conecta">{([['discover','Explorar'],['favorites','Favoritos'],['inbox','Solicitudes'],...(!customer?[['publish','Mi tarjeta']]:[])]).map(([k,l])=><button ref={k==='favorites'?favoriteTab:null} type="button" key={k} disabled={busy} aria-pressed={tab===k} className={'sw-section-tab'+(tab===k?' active':'')} data-swipe-section={k} onClick={()=>navigate(k)}>{l}</button>)}</div>}
 {favoritesOnly&&<div className="row sp"><b>Perfiles guardados</b><button type="button" className="chip" disabled={busy} onClick={refresh}><RefreshCw size={16}/></button></div>}
 {error&&<p className="mai-error" role="alert">{error}</p>}{notice&&<p className="mai-notice" role="status">{notice}</p>}{favoriteNotice&&<div className="sw-favorite-toast" role="status" aria-live="polite">{favoriteNotice}</div>}
 {customer&&tab==='discover'&&projectLoadError&&<p role="alert">{projectLoadError} <button className="chip" onClick={refresh}>Reintentar</button></p>}
 {showWelcome?<SwipeWelcome busy={busy} onPublish={openProjectForm} onExplore={()=>selectProject(null)}/>:tab==='projects'&&customer?<PublicProjectsPanel client={client} role={role} key={projectMode+':'+(selectedProject?.id||'new')} projects={publicProjects} selectedId={selectedProject?.id} busy={busy} error={error} onCreate={createProject} onEdit={editProject} onClose={closeProject} onUse={selectProject} onBack={()=>navigate('discover')} initialMode={projectMode} initialProjectId={selectedProject?.id}/>:tab==='discover'?<>
 {customer&&selectedProject&&<ProjectContext projects={publicProjects} project={selectedProject} onManage={openProjectForm} onCreate={openNewProjectForm} onSelect={selectProject} ready={projectsReady&&welcomeSeen} busy={busy}/>}
  {customer&&!projectsReady&&!projectLoadError&&<p role="status">Consultando tus proyectos…</p>}
 {filterOpen&&<form className="fp sw-real-filters" onSubmit={e=>{e.preventDefault();setPassed([]);setPassHistory([]);setConectaIndex(0);setApplied({...filters});setAppliedRadius(referenceCity?radius:null);setFilterOpen(false)}}><div className="row sp"><b>Filtros</b><button type="button" className="chip" disabled={busy} onClick={()=>{const clean={search:"",city:"",kind:"",availability:""};setFilters(clean);setApplied(clean);setQuickSpecialty('');setRadius(null);setAppliedRadius(null);setPassed([]);setPassHistory([]);setConectaIndex(0);setFilterOpen(false)}}>Limpiar</button></div>
 {customer&&!selectedProject&&<ProjectContext projects={publicProjects} project={null} onManage={openProjectForm} onCreate={openNewProjectForm} onSelect={selectProject} ready={projectsReady&&welcomeSeen} busy={busy}/>}
 <label>Especialidad o nombre<input maxLength={120} value={filters.search} onChange={field('search',setFilters)} placeholder="Ej. Electricidad"/></label>
 <label>Ciudad<select value={filters.city} onChange={field('city',setFilters)}><option value="">Todas las ciudades</option>{ARAUCANIA_CITIES.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>{customer?'Tipo de proveedor':'Categoría del proyecto'}<select value={customer&&selectedProject&&selectedProject.targetRole!=='Todos'?(selectedProject.details?.targetWorkMode||selectedProject.targetRole):filters.kind} disabled={customer&&!!selectedProject&&selectedProject.targetRole!=='Todos'} onChange={field('kind',setFilters)}><option value="">Todos</option>{(customer?PROJECT_TARGETS.filter(([v])=>v!=='Todos'&&(!['Independiente','Con equipo','Contratista'].includes(v)||selectedProject?.details?.targetWorkMode===v)).map(([v,l])=>[v,l]):PROJECT_CATEGORIES.map(v=>[v,v])).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
 <label>Radio de búsqueda <strong>{radius===null?'Sin límite':radius+' km'}</strong><input type="range" min="5" max="150" step="5" value={radius===null?150:radius} disabled={!referenceCity} onChange={e=>setRadius(Number(e.target.value)===150?null:Number(e.target.value))} aria-label="Radio de búsqueda"/></label>
 <p className="mut">{referenceCity?'Referencia: '+referenceCity+'. Distancias aproximadas en línea recta entre localidades.':'Indica tu localidad en Mi perfil > Mis datos personales para calcular distancias.'} El filtro se aplica a los perfiles disponibles en la búsqueda actual.</p>
 <p className="mut sw-distance-credits">Datos geográficos: <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a>, <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>, <a href="https://github.com/srestre/world-countries-cities-db" target="_blank" rel="noreferrer">World countries and cities</a> (ODbL), SUBTEL.</p>
 {customer&&<label>Disponibilidad<select aria-label="Disponibilidad" value={filters.availability} onChange={field('availability',setFilters)}><option value="">Todos los prestadores</option><option value="available">Solo disponibles</option><option value="available_limited">Disponibles y disponibilidad limitada</option></select></label>}<p className="mut">Verificación aún no conectada.</p><button className="btn" disabled={busy}>Aplicar filtros</button></form>}
 {!active&&quickFilter}
 {ready&&(active?(fitScreen?<ConectaFeed cards={visibleCards} index={deckIndex} onIndex={setConectaIndex} renderCard={c=>cardView(c,true)} disabled={busy||!!invite||!!details||!!match||noticesOpen} accountId={conectaAccountId}/>:cardView(active,true)):<div className="sw-real-empty"><Inbox size={32}/><h3>{visibleCards.length?'Ya exploraste estas tarjetas':'Aún no hay tarjetas disponibles'}</h3><p>{visibleCards.length?'Puedes volver a recorrerlas.':'Amplía los filtros o espera a que otros usuarios de prueba publiquen sus servicios.'}</p>{visibleCards.length>0&&<button type="button" className="mai-secondary" onClick={()=>{setPassed([]);setPassHistory([]);setConectaIndex(0)}}>Volver a explorar</button>}</div>)}
 </>:tab==='favorites'?ready&&(cards.length?cards.map(c=>cardView(c)): <p>{customer?'No tienes perfiles guardados disponibles.':'No tienes proyectos guardados disponibles.'}</p>):tab==='inbox'?<><div className="mp-filter sw-request-filters" role="group" aria-label="Filtrar solicitudes">{[['pending','Pendientes'],['matches','Conexiones'],['history','Historial']].map(([k,label])=><button key={k} type="button" className={requestFilter===k?'active':''} aria-pressed={requestFilter===k} onClick={()=>setRequestFilter(k)}>{label}</button>)}</div>{ready&&(filteredRequests.length?filteredRequests.map(r=><article key={r.id} className="card private-request sw-real-request"><span className={"tag "+(r.status==="accepted"?"g":r.status==="rejected"?"r":"")}>{statusLabel[r.status]||r.status}</span><h3>{r.details?.projectTitle}</h3><small>{r.direction==='outgoing'?'Enviada a '+(customer?r.providerName:'Cliente'):customer?'Solicitud recibida de '+r.providerName:'Solicitud recibida de un cliente'}</small><p>{r.details?.description}</p>{r.details?.specifications&&<p>Especificaciones: {r.details.specifications}</p>}<p>{r.details?.location}{r.direction==='incoming'&&distanceLabel(localityDistance(referenceCity,r.details?.location))&&<span className="sw-distance-request"> · {distanceLabel(localityDistance(referenceCity,r.details?.location))}<small> (referencia aproximada de la obra)</small></span>}{r.details?.budget!=null?' · '+money(r.details.budget):''}</p>{r.details?.antecedents&&<p>Antecedentes: {r.details.antecedents}</p>}{r.details?.interestMessage&&<p>Mensaje del prestador: {r.details.interestMessage}</p>}{r.details?.proposedBudget!=null&&<p>Presupuesto propuesto: {money(r.details.proposedBudget)}</p>}{r.details?.interestAntecedents&&<p>Otros antecedentes: {r.details.interestAntecedents}</p>}
 {r.status==='pending'&&r.direction==='incoming'&&<div className="sw-real-actions"><button className="mai-secondary" disabled={busy} onClick={()=>respond(r,'rejected')}>Rechazar</button><button disabled={busy} onClick={()=>respond(r,'accepted')}>Aceptar y conectar</button></div>}
 {r.status==='accepted'&&<><p className="mai-notice">Conexión confirmada.</p><button type="button" disabled={busy} onClick={()=>onOpenMessages(r.id)}>Iniciar conversación</button></>}</article>):<div className="sw-real-empty"><Inbox size={30}/><p>{requestFilter==='matches'?'Aún no tienes conexiones.':requestFilter==='history'?'No tienes solicitudes rechazadas.':'Aún no tienes solicitudes pendientes.'}</p></div>)}</>:tab==='publish'&&ready?<form className="sw-real-form" onSubmit={publish}>
 <h3>{published?'Tu tarjeta está visible':'Publica tu tarjeta de servicios'}</h3><MainPhotoEditor client={client} role={role}/><p>Elige expresamente la información que podrán ver los demás usuarios autenticados del entorno de pruebas. Tus antecedentes privados no se publican automáticamente.</p>
 <label>Nombre visible *<input required value={card.displayName} maxLength={150} onChange={field('displayName',setCard)} placeholder="Nombre de prueba o nombre comercial"/></label>
 <label>Ciudad *<select required value={card.city} onChange={field('city',setCard)}><option value="">Selecciona tu ciudad</option>{ARAUCANIA_CITIES.map(c=><option key={c}>{c}</option>)}</select></label>
 <label>Especialidad *<input required value={card.specialty} maxLength={120} onChange={field('specialty',setCard)}/></label>
 {role==='Maestro o contratista'&&<label>Modalidad *<select required value={card.workMode} onChange={field('workMode',setCard)}><option value="">Selecciona</option><option value="Independiente">Maestro independiente</option><option value="Con equipo">Maestro con equipo</option><option value="Contratista">Contratista</option></select></label>}
 <label>Descripción visible<textarea rows={4} maxLength={600} value={card.bio} onChange={field('bio',setCard)}/></label>
 <label className="sw-real-consent"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/> Autorizo mostrar estos campos a otros usuarios de prueba. No contienen datos sensibles.</label>
 <button disabled={busy||!consent}>{published?'Actualizar tarjeta visible':'Publicar tarjeta'}</button>
 {published&&<button disabled={busy} type="button" className="mai-secondary" onClick={hide}><EyeOff size={16}/> Retirar tarjeta</button>}
 </form>:null}
 {!ready&&busy&&<p role="status">Cargando Conecta…</p>}
 {detailCard&&!invite&&<SwipeRealDetail client={client} role={role} card={detailCard} referenceCity={referenceCity} distance={distanceLabel(localityDistance(referenceCity,detailCard.city))} portfolio={details.portfolio} clientInfo={details.clientInfo} onBack={()=>setDetails(details.portfolio?{id:detailCard.id,portfolio:false}:null)} onPortfolio={()=>setDetails({id:detailCard.id,portfolio:!detailCard.project,clientInfo:false})} onAct={(action,button)=>act(detailCard,action,button)} busy={busy} allowPass={tab==="discover"}/>}
 {invite&&createPortal(<div className="sw-live-overlay"><RequestForm functional draft={customer?{kind:"profile_invitation",client:{id:"active-authenticated-profile",loc:""},provider:{id:invite.id,name:invite.displayName}}:{kind:"project_interest",project:invite.project,provider:{id:"active-authenticated-profile",name:"Prestador"}}} onClose={()=>{if(!lock.current){setInvite(null);setError("")}}} onSubmit={send} error={error}/></div>,document.getElementById("root")||document.body)}
 {match&&createPortal(<div className="sw-live-overlay"><MatchScreen p={{name:match.name,c:"#16334e",e:"👤"}} onContract={()=>{const id=match.id;setMatch(null);onOpenMessages(id)}} onClose={()=>setMatch(null)}/></div>,document.getElementById("root")||document.body)}
 </section>
}
