import {NotificationCenter} from '../notifications/NotificationCenter.jsx'
import {GlobalHeaderContext,GlobalHeaderActions,GlobalHeaderDialog} from './GlobalHeader.jsx'
import {RealMyProjects} from './RealMyProjects.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowLeftRight,Check,ChevronDown,UserRound} from 'lucide-react'
import {ACCOUNT_TYPES,roleForLabel,displayRole} from './realAuthFlow.js'
import {RoleIcon} from './AuthPreview.jsx'
import './profileSwitch.css'
import './functionalNavigation.css'
import {IconNavigation,SettingsGear,SettingsPanel,useAppearance} from '../settings/Appearance.jsx'
import {Wallet,ShieldCheck,HardHat,Bell,Settings,ChevronRight,Scale,Star} from 'lucide-react'
import {PaymentAdminPanel,paymentAdminAccess} from './PaymentAdminPanel.jsx'
import {CaseNotices,InspectorAdministration,inspectorAdminAccess} from './CaseCompletionPanels.jsx'
import {messagesRequest} from './messagesApi.js'
import {RealWallet} from './RealWallet.jsx'
import {InspectorInbox} from './InspectionPanel.jsx'
import {MediationAdminCenter,mediationAccess} from './MediationPanel.jsx'
import {ClaimsCenter} from './StageClaimsPanel.jsx'
import {RealMessages} from './RealMessages.jsx'
import {RealSwipe} from './RealSwipe.jsx'
import {ProfileDetailsEditor} from './ProfileDetailsEditor.jsx'
import {ClientProfile,ClientProfilePage} from './ClientProfile.jsx'
import {ProfileRating,ReputationPage} from './ProfileReputation.jsx'
import {AvailabilityPage} from './ProviderAvailability.jsx'
const types=ACCOUNT_TYPES.map(t=>({label:t[1],role:roleForLabel(t[1]),icon:t[0]}))
export function ProfileSwitchIntro({onClose}){
 const button=useRef(null)
 useEffect(()=>{button.current?.focus()},[])
 return <div className="mt-intro-layer" role="presentation"><section className="mt-intro" role="alertdialog" aria-modal="true" aria-labelledby="mt-intro-title" aria-describedby="mt-intro-copy" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();onClose()}if(e.key==='Tab'){e.preventDefault();button.current?.focus()}}} onClick={e=>e.stopPropagation()}>
  <div className="mt-intro-top"><span className="mt-intro-icon"><ArrowLeftRight size={23}/></span><span className="mt-intro-tag">UNA CUENTA, CUATRO PERFILES</span></div>
  <h2 id="mt-intro-title">Tu elección es solo el comienzo</h2>
  <p id="mt-intro-copy">Elige tu perfil inicial. Podrás cambiarlo en cualquier momento desde <strong>“Mi perfil”</strong>, usando el botón junto a tu foto y nombre, sin cerrar sesión ni crear otra cuenta.</p>
  <div className="mt-intro-example" aria-label="Ejemplo del selector de perfiles">
   <small>Mi perfil · Ejemplo</small>
   <div className="mt-example-person"><span className="mt-example-avatar"><UserRound size={23}/></span><div><strong>Tu nombre</strong><small>Cliente</small></div><span className="mt-example-switch"><ArrowLeftRight size={14}/> Cambiar perfil <ChevronDown size={13}/></span></div>
   <div className="mt-example-menu">{types.map(t=><div key={t.role}><RoleIcon type={t.label} fallback={t.icon}/><span>{displayRole(t.role)}</span>{t.role==='Cliente'?<Check size={15} className="mt-orange"/>:<ArrowLeftRight size={15}/>}</div>)}</div>
  </div>
  <button ref={button} type="button" className="mt-primary" onClick={onClose}>Entendido, elegir mi perfil</button>
 </section></div>
}
async function profileRequest(client,path,body){
 const jwt=await client.getJWTToken()
 if(typeof jwt!=='string'||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(jwt))throw Error('No se pudo comprobar tu sesión')
 const r=await fetch('/api/auth-preview/profiles'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+jwt,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})
 const data=await r.json().catch(()=>null)
 if(!r.ok)throw Error(data?.message||'No se pudieron consultar tus perfiles (HTTP '+r.status+')')
 if(!Array.isArray(data?.profiles)||!data.profiles.some(p=>p.role===data.activeRole)||!data.profiles.every(p=>types.some(t=>t.role===p.role)))throw Error('Respuesta de perfiles no válida')
 return data
}
export function ProfileSwitchPanel({client,session,profile,onLogout,busy:parentBusy,error:parentError}){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[open,setOpen]=useState(false),[section,setSection]=useState('profile'),[messageView,setMessageView]=useState(null)
 const [appearance,setAppearance]=useAppearance()
 const [parents,setParents]=useState([]),[childHeader,setChildHeader]=useState(null),[messageDepth,setMessageDepth]=useState(false)
 const [swipeLeft,setSwipeLeft]=useState(null),[globalPanel,setGlobalPanel]=useState(null)
 const primary=['swipe','messages','projects','profile'].includes(section)
 const goPrimary=next=>{setChildHeader(null);setMessageDepth(false);setMessageView(null);setParents([]);setSection(next)}
 const openChild=next=>{if(next===section)return;setChildHeader(null);setParents(p=>[...p,section]);setSection(next)}
 const backSection=()=>{setChildHeader(null);setSection(parents.at(-1)||'profile');setParents(p=>p.slice(0,-1))}
 const subtitle=({swipe:'Conecta',favorites:'Mis favoritos',ratings:'Calificaciones',requests:'Mis solicitudes','provider-card':'Mi tarjeta de Explorar',portfolio:'Mi portafolio',availability:'Mi disponibilidad',workzone:'Mi zona de trabajo',professional:'Mis antecedentes profesionales',personal:'Mis datos personales','public-profile':'Mi perfil público',privacy:'Privacidad y seguridad',photo:'Fotografía de perfil',verification:'Verificación de identidad',messages:'Mensajes',projects:'Mis proyectos',profile:'Mi perfil',settings:'Ajustes',wallet:'Wallet',claims:'Reclamos',inspector:'Inspecciones técnicas','case-notices':'Avisos','project-notifications':'Notificaciones','inspector-admin':'Administrar inspectores',admin:'Administración','mediation-admin':'Mediación'})[section]||'Mi perfil'
 const [myProjectsEnabled,setMyProjectsEnabled]=useState(false)
 const [projectNoticesEnabled,setProjectNoticesEnabled]=useState(false),[projectNotices,setProjectNotices]=useState({role:null,items:[]}),[projectNoticeError,setProjectNoticeError]=useState('')
 const noticeScope=useRef(null)
 const [claimsEnabled,setClaimsEnabled]=useState(false),[inspectionsEnabled,setInspectionsEnabled]=useState(false),[completionEnabled,setCompletionEnabled]=useState(false),[inspectorAdmin,setInspectorAdmin]=useState(false),[unread,setUnread]=useState(0),[walletEnabled,setWalletEnabled]=useState(false)
 useEffect(()=>{let alive=true;fetch('/api/auth-preview/config').then(r=>r.ok?r.json():null).then(r=>{if(alive){setMyProjectsEnabled(r?.myProjectsEnabled===true);setProjectNoticesEnabled(r?.projectNotificationsEnabled===true);setClaimsEnabled(r?.stageClaimsEnabled===true);setInspectionsEnabled(r?.inspectionsEnabled===true);setCompletionEnabled(r?.caseCompletionEnabled===true);setWalletEnabled(r?.walletHistoryEnabled===true)}}).catch(()=>{});return()=>{alive=false}},[])
 const [mediatorAccess,setMediatorAccess]=useState(false)
 useEffect(()=>{let alive=true;setMediatorAccess(false);mediationAccess(client).then(r=>{if(alive)setMediatorAccess(r.authorized===true)}).catch(()=>{});return()=>{alive=false}},[client])
 const [adminAccess,setAdminAccess]=useState(false)
 useEffect(()=>{let alive=true;setAdminAccess(false);paymentAdminAccess(client).then(r=>{if(alive)setAdminAccess(r.authorized===true)}).catch(()=>{});return()=>{alive=false}},[client])
 const initial=useRef(false)
 const active=data?.activeRole||profile.role
 const modernProfile=active==='Cliente'||active==='Maestro o contratista'
 const [qaRating,setQaRating]=useState({role:null,value:null});
 const rating=qaRating.role===active?qaRating.value:null;
 useEffect(()=>{if(!data)return;let alive=true;setQaRating({role:active,value:null});async function loadRating(){try{const r=await messagesRequest(client,'qa-reputation',active);if(alive)setQaRating({role:active,value:r.reputation?.qa===true?r.reputation:null})}catch{}}loadRating();const t=setInterval(loadRating,15000);return()=>{alive=false;clearInterval(t)}},[client,active,!!data,section]);
 const visibleProjectNotices=projectNotices.role===active?projectNotices.items:[];
 const projectUnread=visibleProjectNotices.filter(n=>!n.read).length;
 useEffect(()=>{if(!projectNoticesEnabled||!data)return;const token={};noticeScope.current=token;let busy=false;setProjectNoticeError('');async function loadProjectNotices(){if(busy)return;busy=true;try{const r=await messagesRequest(client,'project-notifications',active);if(noticeScope.current===token){setProjectNotices({role:active,items:r.items});setProjectNoticeError('')}}catch(e){if(noticeScope.current===token)setProjectNoticeError(e.message)}finally{busy=false}}loadProjectNotices();const timer=setInterval(loadProjectNotices,15000);return()=>{if(noticeScope.current===token)noticeScope.current=null;clearInterval(timer)}},[projectNoticesEnabled,!!data,client,active]);
 async function markProjectNotices(ids){const token=noticeScope.current;try{const r=await messagesRequest(client,'project-notifications/read',active,{ids});if(token&&noticeScope.current===token)setProjectNotices({role:active,items:r.items})}catch(e){if(token&&noticeScope.current===token)setProjectNoticeError(e.message)}}
 function openProjectNotice(n){if(n.target==='requests')openChild('requests');else if(n.target==='chat'&&n.requestId)setMessageView({requestId:n.requestId})}
 useEffect(()=>{if(!completionEnabled)return;let alive=true;inspectorAdminAccess(client).then(r=>{if(alive)setInspectorAdmin(r.authorized===true)}).catch(()=>{});async function loadNotices(){try{const r=await messagesRequest(client,'case-notices',active);if(alive)setUnread(r.notices.filter(n=>!n.read).length)}catch{}}loadNotices();const timer=setInterval(loadNotices,15000);return()=>{alive=false;clearInterval(timer)}},[completionEnabled,client,active])
 async function load(){setBusy(true);setError('');try{setData(await profileRequest(client,''))}catch(e){setError(e.message)}finally{setBusy(false)}}
 useEffect(()=>{if(!initial.current){initial.current=true;load()}},[])
 async function select(role){setBusy(true);setError('');setNotice('');try{setData(await profileRequest(client,'/switch',{role}));setOpen(false);setNotice('Perfil activo actualizado.')}catch(e){setError(e.message)}finally{setBusy(false)}}
 const blocked=busy||parentBusy
 const navigation={explorar:()=>goPrimary('swipe'),mensajes:()=>goPrimary('messages'),proyectos:myProjectsEnabled?()=>goPrimary('projects'):null,perfil:()=>goPrimary('profile')};
 const activeTab=messageView||section==='messages'?'mensajes':section==='swipe'?'explorar':section==='projects'?'proyectos':'perfil';
 const availableTabs=blocked||!data?[]:Object.keys(navigation).filter(k=>navigation[k]);
 const roleMenu=<div className="mt-profile-menu"><strong>Cambiar perfil</strong>{types.map(t=>{const current=active===t.role;return <button key={t.role} type="button" disabled={blocked||current} onClick={()=>select(t.role)}><RoleIcon type={t.label} fallback={t.icon}/><span>{displayRole(t.role)}<small>{current?'Activo':'Cambiar a este perfil'}</small></span>{current?<Check size={18} className="mt-orange"/>:<ArrowLeftRight size={17}/>}</button>})}</div>
 const shortcuts=[['availability','Mi disponibilidad',active!=='Cliente'&&!modernProfile,Star],['favorites','Mis favoritos',active==='Cliente',Star],['wallet','Wallet',walletEnabled,Wallet],['claims','Reclamos',claimsEnabled,ShieldCheck],['inspector','Inspecciones técnicas',inspectionsEnabled&&active==='Profesional',HardHat],['case-notices','Avisos'+(unread>0?' ('+unread+')':''),completionEnabled,Bell],['inspector-admin','Administrar inspectores',inspectorAdmin,Settings],['admin','Administración',adminAccess,Settings],['mediation-admin','Mediación administrativa',mediatorAccess,Scale]];
 const renderProjectNotices=nested=>projectNoticesEnabled&&data?<>{projectNoticeError&&<p role="alert">{projectNoticeError}</p>}<NotificationCenter live items={visibleProjectNotices} read={visibleProjectNotices.filter(n=>n.read).map(n=>n.id)} onRead={id=>markProjectNotices([id])} onAll={()=>markProjectNotices(visibleProjectNotices.filter(n=>!n.read).map(n=>n.id))} onOpen={n=>{if(nested)setGlobalPanel(null);openProjectNotice(n)}}/>{completionEnabled&&<button type="button" className="mt-secondary-action" onClick={()=>{if(nested)setGlobalPanel(null);openChild('case-notices')}}>Avisos de reclamos e inspecciones</button>}</>:<section className="mt-global-notice-empty"><Bell size={32}/><h3>Notificaciones</h3><p>Las notificaciones del proyecto están en integración. No se mostrarán avisos ficticios como si fueran reales.</p></section>
 return <GlobalHeaderContext.Provider value={{count:projectUnread,onSettings:nested=>!nested&&primary&&!childHeader&&!messageDepth&&!messageView?openChild('settings'):setGlobalPanel('settings'),onNotifications:()=>setGlobalPanel('notifications')}}><div className="app mt-functional-shell"><header className={"hd mt-shared-header"+(section==='swipe'?' mt-swipe-header':'')}><div className="mt-head-left">{section==='swipe'&&<span className="sw-header-slot" ref={setSwipeLeft}/>}{(!primary||childHeader)&&<button type="button" className="chip mt-header-back" aria-label="Volver" onClick={childHeader?.back||backSection}><ArrowLeft size={20}/></button>}</div><span className="logo">Matchter<small>{childHeader?.title||subtitle}</small></span><GlobalHeaderActions/></header><main className="mai-page mt-functional-scroll"><section className="mai-card mt-profile-card">

 {section==='project-notifications'?renderProjectNotices(false):section==='messages'&&data?<RealMessages embedded onThreadChange={setMessageDepth} key={active} client={client} role={active}/>:section==='settings'?<><SettingsPanel mode={appearance} setMode={setAppearance} onProfile={()=>goPrimary('profile')} onWallet={walletEnabled?()=>openChild('wallet'):undefined} onLogout={onLogout} functional walletAvailable={walletEnabled}/></>:section==='projects'&&myProjectsEnabled&&data?<RealMyProjects onHeaderChange={setChildHeader} key={active} client={client} role={active} onPublic={()=>goPrimary('swipe')}/>:section==='wallet'&&walletEnabled?<RealWallet onHeaderChange={setChildHeader} key={active} client={client} role={active} onBack={backSection} onOpenContract={requestId=>setMessageView({requestId,target:'contract'})}/>:section==='case-notices'&&completionEnabled?<CaseNotices key={active} client={client} role={active} onCount={setUnread} onBack={backSection}/>:section==='inspector-admin'&&inspectorAdmin?<InspectorAdministration client={client} onBack={backSection}/>:section==='inspector'&&inspectionsEnabled&&active==='Profesional'?<InspectorInbox key={active} client={client} role={active} onBack={backSection}/>:section==='mediation-admin'&&mediatorAccess?<MediationAdminCenter client={client} onBack={backSection}/>:section==='claims'&&claimsEnabled?<ClaimsCenter key={active} client={client} role={active} onBack={backSection}/>:section==='admin'&&adminAccess?<PaymentAdminPanel client={client} onBack={backSection}/>:section==='favorites'&&data&&active==='Cliente'?<RealSwipe conectaAccountId={session?.user?.id||session?.data?.user?.id||profile?.accountId||null} favoritesOnly key={active+':favorites'} client={client} role={active} onOpenMessages={requestId=>setMessageView({requestId})}/>:section==='requests'&&data?<RealSwipe conectaAccountId={session?.user?.id||session?.data?.user?.id||profile?.accountId||null} requestsOnly key={active+':requests'} client={client} role={active} onOpenMessages={requestId=>setMessageView({requestId})}/>:section==='provider-card'&&data&&active!=='Cliente'?<RealSwipe conectaAccountId={session?.user?.id||session?.data?.user?.id||profile?.accountId||null} publishOnly key={active+':publish'} client={client} role={active} onOpenMessages={requestId=>setMessageView({requestId})}/>:section==='availability'&&data&&active!=='Cliente'?<AvailabilityPage key={active} client={client} role={active}/>:section==='ratings'&&data?<ReputationPage key={active} role={active} reviews={rating?.reviews??null} qa={!!rating}/>:['personal','public-profile','privacy','photo','verification','professional','workzone','portfolio'].includes(section)&&data&&modernProfile?<ClientProfilePage key={active+':'+section} section={section} client={client} session={session} role={active}/>:section==='profile'&&modernProfile?<><ClientProfile key={active} role={active} rating={rating} client={client} session={session} ready={!!data} blocked={blocked} open={open} onToggle={()=>setOpen(v=>!v)} roleMenu={roleMenu} onOpen={openChild} onProjects={()=>goPrimary('projects')} onLogout={onLogout} projectsEnabled={myProjectsEnabled} walletEnabled={walletEnabled} claimsEnabled={claimsEnabled} extraShortcuts={shortcuts.filter(x=>x[2]&&!['favorites','wallet','claims'].includes(x[0]))}/>{(error||parentError)&&<p className="mai-error" role="alert">{error||parentError}</p>}{notice&&<p className="mai-notice" role="status">{notice}</p>}{!data&&<button type="button" className="mai-secondary" disabled={blocked} onClick={load}>Reintentar carga del perfil</button>}</>:section==='profile'?<><h2>Mi perfil</h2><div className="card mt-person"><span className="mt-example-avatar"><UserRound size={27}/></span><div className="mt-person-name"><strong>{session?.user?.name||'Mi cuenta'}</strong><small>{displayRole(active)}</small></div><ProfileRating reviews={rating?.reviews??null} qa={!!rating} disabled={blocked||!data} onOpen={()=>openChild('ratings')}/><button type="button" className="mt-switch" aria-expanded={open} disabled={blocked||!data} onClick={()=>setOpen(v=>!v)}><ArrowLeftRight size={15}/> Cambiar perfil <ChevronDown size={15}/></button></div>
 <p className="mt-email">{session?.user?.email}</p>

 {open&&roleMenu}
 {(error||parentError)&&<p className="mai-error" role="alert">{error||parentError}</p>}{notice&&<p className="mai-notice" role="status">{notice}</p>}
 {data&&<ProfileDetailsEditor key={active} client={client} role={active}/>}
 <div className="mt-functional-shortcuts" aria-label="Accesos de perfil">{shortcuts.filter(x=>x[2]).map(([key,label,_enabled,Icon])=><button key={key} type="button" className="card" disabled={blocked||!data} onClick={()=>openChild(key)}><Icon size={20} aria-hidden="true"/><b>{label}</b><ChevronRight size={17} aria-hidden="true"/></button>)}</div>
 </>:data?<RealSwipe conectaAccountId={session?.user?.id||session?.data?.user?.id||profile?.accountId||null} key={active} headerLeft={swipeLeft} client={client} role={active} onOpenMessages={requestId=>setMessageView({requestId})}/>:null}
 {section==='profile'&&!modernProfile&&<div className="mt-account-actions">{!data&&<button type="button" className="mai-secondary" disabled={blocked} onClick={load}>Reintentar carga del perfil</button>}<button type="button" className="mai-secondary" disabled={blocked} onClick={onLogout}>Cerrar sesión</button></div>}
 </section></main>{primary&&!childHeader&&!messageDepth&&<IconNavigation functional availableTabs={availableTabs} tab={activeTab} role={active} goTab={key=>{if(availableTabs.includes(key))navigation[key]?.()}}/>}</div>{messageView&&data&&<RealMessages key={active+':'+messageView.requestId+':'+(messageView.target||'chat')} client={client} role={active} initialRequestId={messageView.requestId} initialTarget={messageView.target} onBack={()=>setMessageView(null)}/>}
 {globalPanel&&<GlobalHeaderDialog title={globalPanel==='settings'?'Ajustes':'Notificaciones'} onClose={()=>setGlobalPanel(null)}>{globalPanel==='settings'?<SettingsPanel mode={appearance} setMode={setAppearance} onProfile={()=>{setGlobalPanel(null);goPrimary('profile')}} onWallet={walletEnabled?()=>{setGlobalPanel(null);openChild('wallet')}:undefined} onLogout={onLogout} functional walletAvailable={walletEnabled}/>:renderProjectNotices(true)}</GlobalHeaderDialog>}
 </GlobalHeaderContext.Provider>
}
