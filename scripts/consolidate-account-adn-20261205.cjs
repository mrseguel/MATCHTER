// MATCHTER authenticated account design consolidation. Runs after the previously approved profile refinement.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{execFileSync}=require('node:child_process');
const base='client/src/features/';
function edit(p,f){const file=base+p,old=fs.readFileSync(file,'utf8'),out=f(old);assert.notEqual(old,out,p);fs.writeFileSync(file,out)}
function swap(s,a,b){assert.equal(s.split(a).length,2,'Expected single anchor '+a.slice(0,120));return s.replace(a,()=>b)}
function append(p,s){fs.appendFileSync(base+p,'\n'+s+'\n')}
fs.writeFileSync(base+'auth/AccountDesign.jsx',[
"import React from 'react'",
"import './walletApproved.css'",
"import './accountDesign.css'",
"export function ProfileIntro({eyebrow,title,copy,Icon,compact=false}){return <div className={'mw-approved mt-account-intro'+(compact?' mt-account-intro-compact':'')}><header className=\"mw-approved-intro\"><div className=\"mw-intro-copy\">{eyebrow&&<div className=\"mw-intro-eyebrow\"><span/> {eyebrow}</div>}<h2>{title}</h2><p>{copy}</p></div><span className=\"mw-approved-intro-icon\" aria-hidden=\"true\"><Icon size={compact?24:28}/></span></header></div>}",
"export function AccountPanel({title,children,className=''}){return <section className={'cp-panel mt-adn-panel '+className}>{title&&<h3>{title}</h3>}{children}</section>}"
].join('\n'));
fs.writeFileSync(base+'auth/accountDesign.css',[
'/* Shared light-mode ADN and contrast-safe dark-mode surfaces. Scope intentionally excludes special contract/payment screens. */',
'.mt-adn-screen,.mt-adn-surface,.mt-account-refined,.mt-live-notifications{--adn-ink:#142e50;--adn-orange:#ff5a00;--adn-surface:#f5f7fa;--adn-line:#e3e8f2;--adn-card:#fff;--adn-muted:#5b6785}',
':root:not([data-matchter-theme=dark]) :is(.mt-adn-screen,.mt-adn-surface,.mt-account-refined,.mt-live-notifications){--tx:var(--adn-ink);--mut:var(--adn-muted);--card:var(--adn-card);--line:var(--adn-line);color:var(--tx)}',
'[data-matchter-theme=dark] :is(.mt-adn-screen,.mt-adn-surface,.mt-account-refined,.mt-live-notifications){--adn-ink:var(--tx);--adn-surface:#293f55;--adn-card:var(--card);--adn-line:var(--line);--adn-muted:var(--mut)}',
'.mt-adn-screen .mt-account-intro,.mt-adn-surface .mt-account-intro,.mt-account-refined .mt-account-intro{display:block;width:100%;min-width:0;padding:0;margin:0 0 12px}',
'.mt-adn-screen .mt-account-intro h2,.mt-adn-surface .mt-account-intro h2,.mt-account-refined .mt-account-intro h2{font-weight:750;color:var(--adn-ink)}',
'.mt-adn-screen :is(h2,h3,h4),.mt-adn-surface :is(h2,h3,h4),.mt-account-refined :is(h2,h3,h4){color:var(--adn-ink);line-height:1.25}',
'.mt-adn-screen :is(h3,h4),.mt-adn-surface :is(h3,h4){font-weight:700}',
'.mt-adn-screen :is(.cp-panel,.mt-details,.mt-media-editor,.mt-adn-panel,.pa-option,.sw-real-form),.mt-adn-surface :is(.cp-panel,.mt-details,.mt-media-editor,.mt-adn-panel,.sw-real-form){background:var(--adn-card);color:var(--adn-ink);border:1px solid var(--adn-line);border-radius:16px;padding:14px;box-sizing:border-box;min-width:0}',
'.mt-adn-screen .mt-adn-panel,.mt-adn-surface .mt-adn-panel{display:grid;gap:11px}',
'.mt-adn-screen .mt-adn-panel>h3,.mt-adn-surface .mt-adn-panel>h3{margin:0;font-size:16px}',
'.mt-adn-screen :is(p,small,.mut),.mt-adn-surface :is(p,small,.mut){overflow-wrap:anywhere}',
'.mt-adn-screen :is(.mt-details-note,.pa-help,.cp-panel p,.mt-media-editor p,.sw-real-form p),.mt-adn-surface :is(.cp-panel p,.mt-media-editor p,.sw-real-form p){color:var(--adn-muted);font-size:13px;line-height:1.5}',
'.mt-functional-shell .mai-card.mt-adn-screen :is(.mt-details,.cp-panel,.mt-media-editor,.sw-real-form,.mt-adn-panel) label,.mt-adn-surface :is(.mt-media-editor,.sw-real-form) label{color:var(--adn-ink);font-weight:550;line-height:1.4}',
'.mt-functional-shell .mai-card.mt-adn-screen :is(input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]),select,textarea),.mt-adn-surface :is(input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range]),select,textarea){background:var(--adn-card);color:var(--adn-ink);border:1px solid var(--adn-line);border-radius:10px;min-width:0;font-size:16px}',
'.mt-adn-screen input[type=checkbox],.mt-adn-screen input[type=radio],.mt-adn-surface input[type=checkbox],.mt-adn-surface input[type=radio]{accent-color:#168747}',
'/* Only legacy text actions in designated account/support areas; never match headers, icon-only controls or semantic accept/reject buttons. */',
'.mt-functional-shell .mai-card.mt-adn-screen :is(.mt-media-editor,.sw-real-form,.mt-details,.mt-adn-panel,.mt-support-page) button:is(.btn,.mai-secondary):not(.gr):not(.dk):not([data-mt-back]),.mt-functional-shell .sw-real-form.mt-adn-surface>button:not(.mai-secondary),.mt-adn-surface .mt-media-editor button.btn:not(.out){background:#142e50;color:#fff;border:1px solid #142e50;border-radius:10px;font-weight:650;box-shadow:none}',
'.mt-functional-shell .mai-card.mt-adn-screen :is(.mt-media-editor,.sw-real-form,.mt-details,.mt-adn-panel,.mt-support-page) button:is(.btn.out,.mai-secondary):not([data-mt-back]),.mt-functional-shell .sw-real-form.mt-adn-surface .mai-secondary,.mt-adn-surface .mt-media-editor button.btn.out{background:var(--adn-surface);color:var(--adn-ink);border:1px solid var(--adn-line);border-radius:10px;font-weight:550}',
'.mt-functional-shell .mai-card.mt-adn-screen .mt-details button.mt-profile-save,.mt-functional-shell .sw-real-form.mt-adn-surface button.mt-adn-primary,.mt-functional-shell .mai-card.mt-adn-screen .mt-media-editor button.btn:not(.out){background:#ff5a00;color:white;border-color:#ff5a00}',
'.mt-adn-screen .mt-profile-summary,.mt-adn-screen .mt-public-identity,.mt-adn-surface .mt-profile-summary{background:var(--adn-surface)}',
'.mt-adn-screen .mt-profile-summary span{color:var(--adn-ink)}',
'.mt-adn-screen .cp-menu-row b,.mt-adn-screen .mt-profile-option>span:nth-child(2){font-weight:550}',
'.mt-adn-screen .cp-menu-row .cp-icon{background:transparent;color:var(--adn-ink);width:28px;height:28px;flex-basis:28px}',
'.mt-adn-screen .cp-group h3{font-size:12px;color:var(--adn-ink);font-weight:700;letter-spacing:.02em}',
'.mt-adn-screen .mt-adn-support{display:grid;gap:12px}',
'.mt-adn-screen .mt-support-page{border:1px solid var(--adn-line);border-radius:16px;background:var(--adn-card);padding:14px;display:grid;gap:10px}',
'.mt-adn-screen .mt-support-page>h2,.mt-adn-screen .mt-support-page>h3{margin:0;font-size:17px}',
'.mt-adn-screen .mt-support-page .card{background:var(--adn-card);color:var(--adn-ink);border:1px solid var(--adn-line);border-radius:12px;box-shadow:none}',
'.mt-adn-screen .mt-support-page .chip:not([data-mt-back]){background:var(--adn-surface);color:var(--adn-ink);border:1px solid var(--adn-line);width:auto;max-width:100%;font-weight:550}',
'.mt-adn-screen .pa-page>h3{margin:0;font-size:16px}',
'.mt-adn-screen .pc-save{background:#142e50;color:white;border:0}',
'.mt-adn-screen .pc-help{background:var(--adn-surface);color:var(--adn-ink)}',
'.mt-adn-screen .ms-row>svg:first-child,.mt-global-dialog .ms-row>svg:first-child{color:var(--tx)}',
'.mt-adn-screen .ms-row:not(.ms-logout),.mt-global-dialog .ms-row:not(.ms-logout){font-weight:500}',
'.mt-adn-screen .ms-modes button.chosen,.mt-global-dialog .ms-modes button.chosen{background:var(--adn-surface,#f5f7fa);border:1px solid #142e50;color:var(--tx)}',
'.mt-adn-screen .mt-public-identity .cp-person h2{font-size:20px}',
'.mt-adn-screen .mt-profile-view button.active{color:var(--adn-ink)}',
'.mt-adn-screen .mt-public-state{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--adn-muted);font-weight:500}',
'.mt-adn-screen .mt-public-meta{display:grid;gap:9px;border-radius:12px;padding:12px;background:var(--adn-surface)}',
'.mt-adn-screen .mt-public-meta>div{display:flex;gap:8px;align-items:flex-start;color:var(--adn-ink);font-size:13px;overflow-wrap:anywhere}',
'.mt-adn-screen .mt-public-meta svg{flex:none}',
'.mt-adn-screen .mt-profile-reputation>div{font-weight:500}',
'.mt-adn-screen .mt-adn-empty{display:flex;gap:12px;align-items:flex-start;padding:12px;background:var(--adn-surface);border-radius:12px;color:var(--adn-ink)}',
'.mt-adn-screen .mt-adn-empty svg{flex:none;color:var(--adn-ink)}',
'.mt-adn-screen .mt-adn-empty p{margin:0;color:var(--adn-muted)}',
'.mt-adn-screen .mt-account-intro-compact .mw-approved-intro{padding:10px 12px 12px}',
'.mt-adn-screen .mt-account-intro-compact .mw-approved-intro h2{font-size:16px}',
'.mt-adn-screen .mt-account-intro-compact .mw-approved-intro-icon{width:39px;height:39px;flex-basis:39px}',
'.mt-functional-shell .mai-card button:disabled{cursor:default}',
'[data-matchter-theme=dark] :is(.mt-adn-screen,.mt-adn-surface) .mt-profile-toggle.on{background:#4979ac}',
'[data-matchter-theme=dark] .mt-global-dialog .ms-modes button.chosen{background:#293f55;color:var(--tx)}'
].join('\n'));
edit('auth/authIntegration.css',s=>swap(s,'background:#ff790c;color:#131820;border:0;font:inherit;font-weight:700;cursor:pointer;margin-top:8px','background:#ff5a00;color:#fff;border:0;font:inherit;font-weight:650;cursor:pointer;margin-top:8px'));
edit('auth/profileDetails.css',s=>s.replaceAll('color:#17202a','color:var(--tx,#142e50)').replaceAll('color:#667085','color:var(--mut,#5b6785)'));
edit('auth/ProfileSwitch.jsx',s=>{
 s="import {ProfileIntro,AccountPanel} from './AccountDesign.jsx'\nimport {ContactRound,CalendarCheck,MapPin,FolderOpen,Images,ShieldAlert,Send,Settings2} from 'lucide-react'\n"+s;
 s=swap(s," const modernProfile=active==='Cliente'||active==='Maestro o contratista'"," const modernProfile=types.some(t=>t.role===active)");
 s=swap(s,"['favorites','Mis favoritos',active==='Cliente',Star]","['favorites','Mis favoritos',true,Star]");
 s=swap(s,"section==='favorites'&&data&&active==='Cliente'","section==='favorites'&&data&&modernProfile");
 s=swap(s,"<section className=\"mai-card mt-profile-card\">","<section className={'mai-card mt-profile-card'+(['profile','personal','public-profile','privacy','photo','verification','professional','workzone','portfolio','availability','provider-card','requests','favorites','ratings','settings','claims','inspector','case-notices','project-notifications'].includes(section)?' mt-adn-screen':'')} data-adn-screen={section}>");
 s=swap(s,"const subtitle=({","const subtitle=({"); // no alteration: verify navigation anchor
 // Remove the fallback profile markup so future valid modalities cannot accidentally use it.
 const start=s.indexOf(":section==='profile'?<>"),end=s.indexOf("</>:data?<RealSwipe",start);
 assert.ok(start>=0&&end>start,'Legacy profile branch expected');
 s=s.slice(0,start)+":data?<RealSwipe"+s.slice(end+"</>:data?<RealSwipe".length);
 const fallback=s.match(/\n \{section==='profile'&&!modernProfile&&<div className="mt-account-actions">[^\n]+\}/);
 assert.ok(fallback,'Legacy account action fallback expected');s=s.replace(fallback[0],'');
 s=swap(s,"section==='ratings'&&data?<ReputationPage key={active} role={active} reviews={rating?.reviews??null} qa={!!rating}/>","section==='ratings'&&data?<><ProfileIntro eyebrow=\"TU REPUTACIÓN, EN ORDEN\" title=\"Calificaciones\" copy=\"Consulta las opiniones recibidas en esta modalidad.\" Icon={Star}/><ReputationPage key={active} role={active} reviews={rating?.reviews??null} qa={!!rating}/></>");
 s=swap(s,"section==='claims'&&claimsEnabled?<ClaimsCenter key={active} client={client} role={active} onBack={backSection}/>","section==='claims'&&claimsEnabled?<div className=\"mt-adn-support\"><ProfileIntro eyebrow=\"GESTIÓN Y RESPALDO\" title=\"Mis reclamos\" copy=\"Consulta tus controversias y los antecedentes de los proyectos asociados.\" Icon={ShieldAlert}/><div className=\"mt-support-page\"><ClaimsCenter key={active} client={client} role={active} onBack={backSection}/></div></div>");
 s=swap(s,"section==='inspector'&&inspectionsEnabled&&active==='Profesional'?<InspectorInbox key={active} client={client} role={active} onBack={backSection}/>","section==='inspector'&&inspectionsEnabled&&active==='Profesional'?<div className=\"mt-adn-support\"><ProfileIntro eyebrow=\"GESTIÓN Y RESPALDO\" title=\"Inspecciones técnicas\" copy=\"Consulta y administra las solicitudes de inspección asignadas a tu perfil.\" Icon={HardHat}/><div className=\"mt-support-page\"><InspectorInbox key={active} client={client} role={active} onBack={backSection}/></div></div>");
 s=swap(s,"section==='case-notices'&&completionEnabled?<CaseNotices key={active} client={client} role={active} onCount={setUnread} onBack={backSection}/>","section==='case-notices'&&completionEnabled?<div className=\"mt-adn-support\"><ProfileIntro compact title=\"Avisos de reclamos e inspecciones\" copy=\"Consulta la actividad de tus expedientes.\" Icon={Bell}/><div className=\"mt-support-page\"><CaseNotices key={active} client={client} role={active} onCount={setUnread} onBack={backSection}/></div></div>");
 // Same account destination from settings. Keep the separate account nav and existing wallet route.
 s=swap(s,"onProfile={()=>goPrimary('profile')} onWallet=","onProfile={()=>openChild('personal')} onWallet=");
 s=swap(s,"onProfile={()=>{setGlobalPanel(null);goPrimary('profile')}} onWallet=","onProfile={()=>{setGlobalPanel(null);openChild('personal')}} onWallet=");
 // Keep pre-existing validity checks and permissions. No automatic profile publication.
 return s;
});
edit('auth/ClientProfile.jsx',s=>{
 s="import {ProfileIntro,AccountPanel} from './AccountDesign.jsx'\nimport {SwipeReputation} from './SwipeRealVisual.jsx'\n"+s;
 s=swap(s,"...(!provider?[['favorites','Mis favoritos','Perfiles que has guardado',Star,true]]:[]),","['favorites','Mis favoritos',provider?'Proyectos que has guardado':'Perfiles que has guardado',Star,true],");
 s=swap(s,"if(section==='professional')return <div className=\"cp-root\"><ProfileDetailsEditor client={client} role={role}/></div>","if(section==='professional')return <div className=\"cp-root mt-account-refined\"><ProfileIntro eyebrow=\"TU EXPERIENCIA, EN ORDEN\" title=\"Mis antecedentes profesionales\" copy=\"Administra los antecedentes privados de esta modalidad. Solo se publicarán los datos que autorices expresamente.\" Icon={HardHat}/><ProfileDetailsEditor client={client} role={role}/></div>");
 s=swap(s,"if(section==='portfolio')return <div className=\"cp-root\"><section className=\"cp-panel\"><span className=\"cp-icon\"><Images size={25}/></span><h3>Mi portafolio</h3><p>El almacenamiento de fotografías y videos de tus proyectos todavía no está habilitado.</p></section></div>","if(section==='portfolio')return <div className=\"cp-root mt-account-refined\"><ProfileIntro eyebrow=\"MUESTRA TU TRABAJO\" title=\"Mi portafolio\" copy=\"Reúne las fotografías y videos que presentan tu experiencia profesional.\" Icon={Images}/><AccountPanel title=\"Tus trabajos\"><div className=\"mt-adn-empty\"><Images size={24}/><p>La gestión de archivos del portafolio todavía está en integración. No se pueden subir ni guardar fotografías o videos desde esta sección por ahora.</p></div></AccountPanel></div>");
 const providerStart=s.indexOf(" if(section==='public-profile'&&provider)return ");
 const providerEnd=s.indexOf("\n if(section==='personal')",providerStart);
 assert.ok(providerStart>=0&&providerEnd>providerStart);
 s=s.slice(0,providerStart)+s.slice(providerEnd);
 const publicStart=s.indexOf(" if(section==='public-profile')return ");
 const publicEnd=s.indexOf("\n if(section==='privacy')return ",publicStart);
 assert.ok(publicStart>=0&&publicEnd>publicStart,'Expected prior approved client preview');
 const unified=[
" if(section==='public-profile'){",
"  const publicCard=provider&&published?{name:published.displayName,city:published.city,specialty:published.specialty,bio:published.bio,identityVerified:published.identityVerificationStatus==='verified',reputation:null}:null;",
"  const name=provider?(publicCard?.name||'Nombre público sin indicar'):(session?.user?.name||'Mi cuenta');",
"  const city=provider?publicCard?.city:details?.city, bio=provider?publicCard?.bio:details?.bio;",
"  const specialty=provider?publicCard?.specialty:null;",
"  return <div className=\"cp-root mt-account-refined\"><div className=\"mp-filter mt-profile-view\" role=\"group\" aria-label=\"Vista del perfil\"><button type=\"button\" className={view==='edit'?'active':''} aria-pressed={view==='edit'} onClick={()=>{setView('edit');setEditing(false)}}>Editar mi perfil</button><button type=\"button\" className={view==='preview'?'active':''} aria-pressed={view==='preview'} onClick={()=>{setView('preview');setEditing(false)}}>Vista pública</button></div>",
"  <AccountPanel className=\"mt-public-profile\"><div className=\"mt-public-state\"><Eye size={15}/>{provider?(loading?'Consultando tarjeta…':published?.published?'Tarjeta publicada · vista de consulta':'Vista previa · tarjeta no publicada'):'Vista previa privada · no publicado'}</div><div className=\"mt-public-identity\"><div className=\"cp-identity-row\"><Avatar/><div className=\"cp-person\"><h2>{name}</h2><span>{displayRole(role)}</span>{(provider||visible.city)&&<small><MapPin size={13}/>{city||'Localidad sin indicar'}</small>}</div>{view==='edit'&&<button type=\"button\" className=\"mt-profile-mini\" onClick={()=>provider?onOpen?.('provider-card'):setEditing(v=>!v)}><Pencil size={14}/> Editar</button>}</div></div>",
"  {(provider||visible.bio)&&<><h3>{provider?'Presentación profesional':'Acerca de mí'}</h3><div className=\"mt-public-meta\">{provider&&<div><Briefcase size={17}/><span>{specialty||'Especialidad sin indicar'}</span></div>}<div><Info size={17}/><span>{bio||'Sin descripción disponible.'}</span></div></div></>}",
"  <h3>Verificación y reputación</h3><div className=\"mt-profile-reputation\"><div><ShieldCheck size={19}/><span>{publicCard?.identityVerified?'Identidad verificada':'Estado de verificación no disponible'}</span></div><div>{publicCard?.reputation?<SwipeReputation reputation={publicCard.reputation}/>:<><Star color=\"#e8a000\" size={19}/><span>Calificaciones públicas no disponibles</span></>}</div></div><p>La verificación y las calificaciones válidas no se pueden ocultar individualmente en un perfil publicado.</p></AccountPanel>",
"  {view==='edit'&&<>{provider?<><AccountPanel title=\"Antecedentes visibles\"><p>Los datos de tu tarjeta de Explorar son los que autorizaste para publicar. Los antecedentes privados no se publican automáticamente.</p><div className=\"mt-profile-summary\"><div><small>Nombre público</small><span>{name}</span></div><div><small>Ciudad o localidad</small><span>{city||'Sin indicar'}</span></div><div><small>Especialidad</small><span>{specialty||'Sin indicar'}</span></div></div><button type=\"button\" className=\"mt-profile-primary\" onClick={()=>onOpen?.('provider-card')}>Administrar mi tarjeta pública</button></AccountPanel><MainPhotoEditor client={client} role={role}/></>:<>{editing&&<ProfileDetailsEditor client={client} role={role} initialEditing onSaved={()=>{setRev(v=>v+1);setEditing(false)}} onCancel={()=>setEditing(false)}/>}<AccountPanel title=\"Antecedentes visibles\"><p>Selecciona los datos que deseas mostrar en esta vista previa privada.</p><div className=\"mt-profile-summary mt-visibility\">{[['city','Ciudad o localidad'],['bio','Acerca de mí']].map(([k,t])=><label key={k}><span>{t}</span><input type=\"checkbox\" checked={visible[k]} onChange={e=>setVisible(old=>({...old,[k]:e.target.checked}))}/></label>)}</div><p>La publicación y persistencia de preferencias individuales aún no están habilitadas. Los documentos de identidad y datos de contacto privados no se incluyen.</p><button type=\"button\" className=\"mt-profile-primary\" onClick={()=>setEditing(true)}>Editar antecedentes</button></AccountPanel></>}</>}</div>",
" }"
].join('\n');
 s=s.slice(0,publicStart)+"\n"+unified+s.slice(publicEnd);
 // The earlier iteration used a local copy of the intro; retire it.
 const introDef=s.match(/\nfunction ProfileIntro\(\{eyebrow,title,copy,Icon\}\)\{[^\n]+\}/);
 assert.ok(introDef,'Prior local intro missing');s=s.replace(introDef[0],'');
 // Preserve the original information, but give the remaining informational pages a genuine structure.
 s=swap(s,"return <div className=\"cp-root\"><section className=\"cp-panel\"><span className=\"cp-icon\"><Icon size={25}/></span><h3>{title}</h3><p>{copy}</p>{section==='privacy'&&<><h3>Antecedentes privados</h3><p>RUT, dirección particular, contacto y documentación de identidad no deben mostrarse en un perfil público.</p></>}</section></div>","return <div className=\"cp-root mt-account-refined\"><ProfileIntro eyebrow=\"TU CUENTA, EN ORDEN\" title={title} copy={section==='verification'?'Consulta el estado y las condiciones de verificación de tu identidad.':'Administra la presentación visual de tu perfil.'} Icon={Icon}/><AccountPanel title={section==='verification'?'Estado de verificación':'Fotografía de perfil'}><div className=\"mt-adn-empty\"><Icon size={23}/><p>{copy}</p></div></AccountPanel></div>");
 return s;
});
edit('auth/ProviderAvailability.jsx',s=>{
 s="import {ProfileIntro} from './AccountDesign.jsx'\nimport {CalendarCheck} from 'lucide-react'\n"+s;
 return swap(s,'<section className="cp-root pa-page"><h3>Disponibilidad para nuevos proyectos</h3>','<section className="cp-root pa-page mt-account-refined"><ProfileIntro eyebrow="TU ACTIVIDAD, EN ORDEN" title="Mi disponibilidad" copy="Indica si puedes recibir nuevas solicitudes de trabajo." Icon={CalendarCheck}/><h3>Disponibilidad para nuevos proyectos</h3>');
});
edit('auth/ProviderCoverage.jsx',s=>{
 s="import {ProfileIntro} from './AccountDesign.jsx'\n"+s;
 return swap(s,'return <div className="cp-root"><CoverageCard','return <div className="cp-root mt-account-refined"><ProfileIntro eyebrow="TU ZONA DE TRABAJO" title="Mi cobertura laboral" copy="Define las localidades en las que puedes prestar tus servicios." Icon={MapPin}/><CoverageCard');
});
edit('auth/RealSwipe.jsx',s=>{
 s="import {ProfileIntro} from './AccountDesign.jsx'\nimport {ContactRound as AccountContact} from 'lucide-react'\n"+s;
 const fav=s.match(/<div className="mw-approved mt-profile-list-intro"><header className="mw-approved-intro"><div className="mw-intro-copy"><div className="mw-intro-eyebrow"><span\/> TUS FAVORITOS, EN ORDEN[\s\S]*?<\/header><\/div>/);
 assert.ok(fav,'Approved favorites intro');
 s=s.replace(fav[0],'<ProfileIntro eyebrow="TUS FAVORITOS, EN ORDEN" title={customer?"Perfiles guardados":"Proyectos guardados"} copy={customer?"Vuelve a encontrar los perfiles que te interesaron.":"Vuelve a encontrar los proyectos que te interesaron."} Icon={ProfileStar}/>');
 const req=s.match(/<div className="mw-approved mt-profile-list-intro"><header className="mw-approved-intro"><div className="mw-intro-copy"><div className="mw-intro-eyebrow"><span\/> TUS SOLICITUDES, EN ORDEN[\s\S]*?<\/header><\/div>/);
 assert.ok(req,'Approved request intro');
 s=s.replace(req[0],'<ProfileIntro eyebrow="TUS SOLICITUDES, EN ORDEN" title="Mis solicitudes" copy="Consulta el estado de tus solicitudes y Matches." Icon={Inbox}/>');
 s=swap(s,"tab==='publish'&&ready?<form className=\"sw-real-form\" onSubmit={publish}>","tab==='publish'&&ready?<><ProfileIntro eyebrow=\"TU PRESENTACIÓN PROFESIONAL\" title=\"Mi tarjeta de Explorar\" copy=\"Administra la información que los clientes pueden consultar en Swipe.\" Icon={AccountContact}/><form className=\"sw-real-form mt-adn-surface\" onSubmit={publish}>");
 s=swap(s,"<button disabled={busy||!consent}>{published?'Actualizar tarjeta visible':'Publicar tarjeta'}</button>","<button className=\"mt-adn-primary\" disabled={busy||!consent}>{published?'Actualizar tarjeta visible':'Publicar tarjeta'}</button>");
 s=swap(s,"</form>:null}\n {!ready&&busy","</form></>:null}\n {!ready&&busy");
 return s;
});
// Real stylesheet fix, not simulated data. Preserve special buttons and semantic status colors.
append('auth/accountDesign.css',[
'.mt-functional-shell .sw-real .mt-account-intro{display:block;padding:0;margin:0 0 12px}',
'.mt-functional-shell .sw-real .mt-account-intro .mw-approved-intro h2{color:var(--tx)}',
'.mt-functional-shell .mai-card.mt-adn-screen .sw-real .mt-account-intro .mw-approved-intro h2{color:var(--adn-ink)}',
'.mt-functional-shell .mai-card.mt-adn-screen .mt-details .mt-profile-primary{background:#142e50;color:#fff}',
'.mt-functional-shell .mai-card.mt-adn-screen .mt-details .mt-profile-secondary{background:var(--adn-surface);color:var(--adn-ink);border:1px solid var(--adn-line)}'
].join('\n'));
const shell=fs.readFileSync(base+'auth/ProfileSwitch.jsx','utf8');
assert.doesNotMatch(shell,/active==='Cliente'\|\|active==='Maestro o contratista'/);
assert.doesNotMatch(shell,/section==='profile'\?<>/);
assert.match(shell,/section==='favorites'&&data&&modernProfile/);
assert.match(shell,/onProfile=\{\(\)=>openChild\('personal'\)\}/);
const profile=fs.readFileSync(base+'auth/ClientProfile.jsx','utf8');
assert.doesNotMatch(profile,/if\(section==='public-profile'&&provider\)return/);
assert.match(profile,/name:published\.displayName,city:published\.city/);
assert.match(profile,/onOpen\?\.\('provider-card'\)/);
assert.match(fs.readFileSync(base+'auth/authIntegration.css','utf8'),/background:#ff5a00;color:#fff/);
console.log('MATCHTER_ADN_SOURCE_CONSOLIDATION_OK');
// Run a real rendered, role-specific route matrix against isolated fixture data. No live account writes.
const smoke=path.resolve('scripts/.adn-route-smoke.cjs');
const fixture="\nconst assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');\n(async()=>{\n const bundle=path.resolve('scripts/.adn-route-bundle.cjs');\n buildSync({stdin:{contents:\"export {ProfileSwitchPanel} from './client/src/features/auth/ProfileSwitch.jsx'\",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty','.js':'jsx','.webp':'dataurl','.png':'dataurl','.svg':'dataurl'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:bundle,logLevel:'silent'});\n const dom=new JSDOM('<div id=\"root\"></div>',{url:'https://matchter.example.invalid/',pretendToBeVisual:true});\n global.window=dom.window;global.document=dom.window.document;global.FormData=dom.window.FormData;global.sessionStorage=dom.window.sessionStorage;global.localStorage=dom.window.localStorage;global.IS_REACT_ACT_ENVIRONMENT=true;\n window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});window.HTMLElement.prototype.scrollIntoView=()=>{};\n const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{ProfileSwitchPanel}=require(bundle);\n const roles=['Cliente','Maestro o contratista','Profesional','Empresa'];let role='Cliente';\n global.fetch=async(url,opts)=>{const p=new URL(url,'https://matchter.example.invalid').pathname;let data={},ok=true;\n if(p.endsWith('/profiles/switch')){role=JSON.parse(opts.body).role;data={activeRole:role,profiles:[{role,id:'fixture-role'}]}}\n else if(p.endsWith('/profiles'))data={activeRole:role,profiles:[{role,id:'fixture-role'}]};\n else if(p.endsWith('/config'))data={myProjectsEnabled:true,walletHistoryEnabled:true,projectNotificationsEnabled:true,stageClaimsEnabled:true,inspectionsEnabled:true};\n else if(p.endsWith('/profiles/details'))data={role,details:{city:'Temuco',specialty:'Electricidad',bio:'PRIVATE_FIXTURE',workMode:role==='Maestro o contratista'?'Contratista':'',businessName:role==='Empresa'?'Empresa QA':''}};\n else if(p.endsWith('/swipe/own'))data={card:{displayName:'PUBLIC_FIXTURE',city:'Carahue',specialty:'Especialidad pública',bio:'PUBLIC_BIO',workMode:'Contratista',published:true}};\n else if(p.endsWith('/swipe/main-photo'))data={photo:null};\n else if(p.endsWith('/swipe/availability'))data={role,status:null};\n else if(p.endsWith('/swipe/coverage'))data={role,city:'Temuco',radius:null};\n else if(p.endsWith('/swipe/requests'))data={requests:[]};\n else if(p.endsWith('/swipe/project-favorites'))data={projects:[]};\n else if(p.endsWith('/swipe/favorites'))data={cards:[]};\n else if(p.endsWith('/swipe/public-projects'))data={projects:[],welcomeSeen:true,selectedProjectId:null};\n else if(p.endsWith('/chat-privacy'))data={enabled:true};\n else if(p.endsWith('/project-notifications'))data={items:[]};\n else if(p.endsWith('/messages'))data={threads:[]};\n else{ok=false;data={message:'Fixture: no disponible'}}\n return {ok,status:ok?200:403,json:async()=>data};};\n const client={getJWTToken:async()=>'aaa.bbb.ccc'},root=createRoot(document.getElementById('root'));\n const wait=()=>new Promise(r=>setTimeout(r,25));\n const click=async(el)=>{assert.ok(el,'Expected navigation control');await act(async()=>{el.click();await wait()});await act(wait)};\n const main=()=>document.querySelector('.mt-profile-card'),header=()=>document.querySelector('.mt-shared-header .logo small'),action=t=>[...document.querySelectorAll('.cp-menu-row')].find(b=>b.textContent.includes(t)),back=()=>document.querySelector('.mt-shared-header .mt-header-back');\n const route=async(label,selector,extra)=>{await click(action(label));assert.ok(main().classList.contains('mt-adn-screen'),role+' '+label);assert.ok(main().querySelector(selector),role+' '+label+' '+selector);if(extra)await extra();await click(back());assert.equal(header().textContent,'Mi perfil')};\n try{\n await act(async()=>{root.render(React.createElement(ProfileSwitchPanel,{client,session:{user:{name:'Cuenta QA',email:'private@example.invalid'}},profile:{role:'Cliente'},onLogout(){}}));await wait()});await act(wait);\n for(const wanted of roles){\n if(role!==wanted){await click(document.querySelector('.cp-switch'));const label={'Maestro o contratista':'Maestros y contratistas','Profesional':'Profesionales','Empresa':'Empresa'}[wanted];await click([...document.querySelectorAll('.mt-profile-menu button')].find(b=>b.textContent.includes(label)));assert.equal(role,wanted)}\n assert.ok(main().querySelector('.cp-root .cp-identity'),wanted+' modern home');\n await route('Mis datos personales','.mt-details .mt-profile-summary',async()=>{assert.match(main().textContent,/private@example.invalid/);await click(main().querySelector('.mt-details .mt-profile-primary'));assert.ok(main().querySelector('.mt-details form'));await click(main().querySelector('.mt-profile-secondary'));assert.ok(main().querySelector('.mt-profile-summary'))});\n await route('Mi perfil público','.mt-public-profile',async()=>{assert.doesNotMatch(main().textContent,/private@example.invalid/);if(role!=='Cliente'){assert.match(main().textContent,/PUBLIC_FIXTURE/);assert.doesNotMatch(main().textContent,/PRIVATE_FIXTURE/);const go=[...main().querySelectorAll('button')].find(b=>b.textContent.includes('Administrar mi tarjeta pública'));await click(go);assert.equal(header().textContent,'Mi tarjeta de Explorar');assert.ok(main().querySelector('.sw-real-form.mt-adn-surface'));await click(back());assert.ok(main().querySelector('.mt-public-profile'))}const preview=[...main().querySelectorAll('.mt-profile-view button')].find(b=>b.textContent==='Vista pública');await click(preview);assert.ok(main().querySelector('.mt-public-profile'));assert.doesNotMatch(main().textContent,/private@example.invalid/)});\n await route('Privacidad y seguridad','.mt-profile-options',async()=>{assert.ok(main().querySelector('[role=switch]'));assert.equal(main().querySelector('[role=switch]').getAttribute('aria-checked'),'true')});\n await route('Mis solicitudes','.sw-request-filters');\n await route('Mis favoritos','.mt-account-intro');\n await click(document.querySelector('.cp-avatar-wrap>.cp-camera'));assert.ok(main().querySelector('.mt-account-intro'));await click(back());\n await click(action('Mis reclamos'));assert.ok(main().querySelector('.mt-adn-support'));await click(back());\n if(role!=='Cliente'){\n await route('Mi disponibilidad','.pa-options');\n await route('Mi zona de trabajo','.pc-card');\n await route('Mis antecedentes profesionales','.mt-details');\n await route('Mi portafolio','.mt-adn-panel');\n await route('Mi tarjeta de Explorar','.sw-real-form.mt-adn-surface');\n }\n await click(document.querySelector('.pr-rating'));assert.ok(main().querySelector('.pr-summary'));await click(back());\n console.log('MATCHTER_ADN_ROLE_RENDER_OK '+wanted);\n }\n console.log('MATCHTER_ADN_ALL_FOUR_ROLES_OK');\n }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(bundle,{force:true})}\n})().catch(e=>{console.error(e);process.exitCode=1});\n";
fs.writeFileSync(smoke,fixture);try{execFileSync(process.execPath,[smoke],{stdio:'inherit'})}finally{fs.rmSync(smoke,{force:true})}
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
console.log('MATCHTER_ADN_TRANSVERSAL_BUILD_OK');
