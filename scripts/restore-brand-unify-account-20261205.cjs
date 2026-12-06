// Protect exclusive brand assets and consolidate the authenticated profile's account routes.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{execFileSync}=require('node:child_process');
const base='client/src/features/';
function edit(p,f){const file=base+p,old=fs.readFileSync(file,'utf8'),out=f(old);assert.notEqual(old,out,p);fs.writeFileSync(file,out)}
function swap(s,a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,120));return s.replace(a,()=>b)}
const accountPage=[
"import React from 'react'",
"import {ContactRound,ShieldCheck,BadgeCheck,LockKeyhole,ChevronRight} from 'lucide-react'",
"import {ProfileIntro,AccountPanel} from './AccountDesign.jsx'",
"import {ClientProfilePage} from './ClientProfile.jsx'",
"import {RealSwipe} from './RealSwipe.jsx'",
"import {plans} from '../discover/verificationModel.js'",
"export const accountTitle=role=>role==='Empresa'?'Mis datos de empresa':role==='Cliente'?'Mis datos personales':'Mis antecedentes profesionales'",
"export function UnifiedAccountPage({client,role,session,rating,tab,onTab,onOpen,onOpenMessages}){",
" const provider=role!=='Cliente';const current=tab==='publish'&&provider?'publish':tab==='public'?'public':'private';",
" return <div className=\"cp-root mt-account-refined mt-unified-account\"><ProfileIntro eyebrow=\"TU INFORMACIÓN, EN ORDEN\" title={accountTitle(role)} copy=\"Administra tus antecedentes y decide qué información compartir en tu perfil público.\" Icon={ContactRound}/>",
" <div className=\"mp-filter mt-profile-view\" role=\"group\" aria-label=\"Antecedentes y visibilidad\"><button type=\"button\" className={current==='private'?'active':''} aria-pressed={current==='private'} onClick={()=>onTab('private')}>Mis datos</button><button type=\"button\" className={current!=='private'?'active':''} aria-pressed={current!=='private'} onClick={()=>onTab('public')}>Perfil público</button></div>",
" {current==='publish'?<><button type=\"button\" className=\"mt-profile-mini\" onClick={()=>onTab('public')}>Volver a vista pública</button><RealSwipe key={role+':account-publication'} publishOnly client={client} role={role} onOpenMessages={onOpenMessages}/></>:<ClientProfilePage key={role+':'+current} embedded section={current==='private'?'personal':'public-profile'} client={client} session={session} role={role} rating={rating} onOpen={next=>{if(next==='provider-card'){onTab('publish');return}onOpen?.(next)}}/>}</div>",
"}",
"export function VerificationPage(){return <div className=\"cp-root mt-account-refined\"><ProfileIntro eyebrow=\"CONFIANZA Y SEGURIDAD\" title=\"Mis verificaciones\" copy=\"Distingue la acreditación de tu identidad del distintivo de perfil.\" Icon={ShieldCheck}/><AccountPanel title=\"Verificación de identidad\"><div className=\"mt-adn-empty\"><ShieldCheck size={23}/><div><b>Validación de identidad</b><p>La comprobación de documentos de identidad debe realizarse mediante un servicio seguro. Por ahora no está habilitada en esta cuenta de pruebas.</p></div></div><p>Esta verificación es independiente de la suscripción al distintivo azul. No se solicitan documentos desde esta pantalla.</p></AccountPanel><AccountPanel title=\"Verificación de perfil\"><div className=\"mt-adn-empty\"><BadgeCheck color=\"#2684ff\" size={25}/><div><b>Distintivo azul de perfil</b><p>Planes definidos en MATCHTER. La activación real requiere comprobar la identidad y confirmar el pago correspondiente.</p></div></div><div className=\"mt-verification-plans\">{Object.entries(plans).map(([id,p])=><div key={id} className=\"mt-profile-summary\"><div><small>{p.name}</small><span className=\"mt-verify-price\">{'$'+p.amount.toLocaleString('es-CL')}</span><small>Por {p.label}</small></div></div>)}</div><p>Contratación y pago aún no habilitados. No se efectuará ningún cobro ni se mostrará un distintivo sin validación.</p></AccountPanel></div>}"
].join('\n');
fs.writeFileSync(base+'auth/UnifiedAccountPage.jsx',accountPage+'\n');
edit('auth/ProfileSwitch.jsx',s=>{
 s="import {UnifiedAccountPage,VerificationPage,accountTitle} from './UnifiedAccountPage.jsx'\nimport {SwipeNavIcon} from '../settings/SwipeNavIcon.jsx'\n"+s;
 s=swap(s," const [parents,setParents]=useState([]),[childHeader,setChildHeader]=useState(null),[messageDepth,setMessageDepth]=useState(false)"," const [parents,setParents]=useState([]),[childHeader,setChildHeader]=useState(null),[messageDepth,setMessageDepth]=useState(false)\n const [accountTab,setAccountTab]=useState('private')");
 s=swap(s,"const openChild=next=>{if(next===section)return;setChildHeader(null);setParents(p=>[...p,section]);setSection(next)}","const openChild=next=>{const accountRoutes={personal:'private',professional:'private','public-profile':'public','provider-card':'publish','account-data':'private'};if(Object.hasOwn(accountRoutes,next)){setAccountTab(accountRoutes[next]);next='account-data'}if(next===section)return;setChildHeader(null);setParents(p=>[...p,section]);setSection(next)}");
 s=swap(s,"personal:'Mis datos personales','public-profile':'Mi perfil público'","'account-data':accountTitle(data?.activeRole||profile.role),personal:'Mis datos personales','public-profile':'Mi perfil público'");
 s=swap(s,"verification:'Verificación de identidad'","verification:'Mis verificaciones'");
 s=swap(s,'<span className="logo">Matchter<small>{childHeader?.title||subtitle}</small></span><GlobalHeaderActions/>','{section===\'swipe\'&&!childHeader?<span className="logo mt-swipe-brand" aria-label="Swipe"><span>Swipe</span><SwipeNavIcon size={30}/></span>:<span className="logo">Matchter<small>{childHeader?.title||subtitle}</small></span>}<GlobalHeaderActions/>');
 s=swap(s,"['profile','personal','public-profile','privacy','photo','verification','professional','workzone','portfolio','availability','provider-card','requests','favorites','ratings','settings','claims','inspector','case-notices','project-notifications']","['profile','account-data','privacy','photo','verification','workzone','portfolio','availability','requests','favorites','ratings','settings','claims','inspector','case-notices','project-notifications']");
 s=swap(s,"section==='provider-card'&&data&&active!=='Cliente'?<RealSwipe publishOnly key={active+':publish'} client={client} role={active} onOpenMessages={requestId=>setMessageView({requestId})}/>:","section==='account-data'&&data&&modernProfile?<UnifiedAccountPage key={active} client={client} session={session} role={active} rating={rating} tab={accountTab} onTab={setAccountTab} onOpen={openChild} onOpenMessages={requestId=>setMessageView({requestId})}/>:section==='verification'&&data&&modernProfile?<VerificationPage/>:");
 s=swap(s,"['personal','public-profile','privacy','photo','verification','professional','workzone','portfolio'].includes(section)","['privacy','photo','workzone','portfolio'].includes(section)");
 return s;
});
edit('auth/ClientProfile.jsx',s=>{
 s="import {BadgeCheck,Building2} from 'lucide-react'\n"+s;
 const start=s.indexOf(' const groups=[\n'),end=s.indexOf(' return <div className="cp-root" aria-label=',start);
 assert.ok(start>=0&&end>start,'Profile group anchors missing');
 s=s.slice(0,start)+[
" const groups=[",
" ['Mis proyectos y actividad',[",
" ['projects','Mis proyectos',provider?'Obras en ejecución y finalizadas':'Gestiona tus obras y contratos',FolderOpen,projectsEnabled],",
" ['requests','Mis solicitudes',provider?'Solicitudes recibidas y Matches':'Solicitudes enviadas y Matches',Send,true],",
" ['favorites','Mis favoritos',provider?'Proyectos que has guardado':'Perfiles que has guardado',Star,true],",
" ...(provider?[['portfolio','Mi portafolio','Fotografías y videos de tus trabajos',Images,true],['availability','Mi disponibilidad',null,CalendarCheck,true],['workzone','Mi zona de trabajo','Ubicación y cobertura geográfica',MapPin,true]]:[])]],",
" ['Gestión y respaldo',[[ 'wallet','Wallet','Medios de pago y movimientos',Wallet,walletEnabled],['claims','Mis reclamos','Seguimiento y resolución de casos',ShieldAlert,claimsEnabled]]]]",
" if(extraShortcuts.length)groups.push(['Otros accesos',extraShortcuts.map(([key,label,_enabled,Icon])=>[key,label,'',Icon,true])])",
" groups.push(['Configuración y seguridad',[['privacy','Privacidad y seguridad','Controla la seguridad y visibilidad de tu información',LockKeyhole,true]]])",
" const company=role==='Empresa',accountLabel=company?'Mis datos de empresa':provider?'Mis antecedentes profesionales':'Mis datos personales';",
" const accountCopy=company?'Datos empresariales, representante y presentación pública':provider?'Datos personales, experiencia y presentación pública':'Datos personales y presentación pública';",
""
].join('\n')+s.slice(end);
 s=swap(s,'<Camera size={14}/></button>','<Pencil size={14}/></button>');
 s=swap(s,"<h2>{session?.user?.name||'Mi cuenta'}</h2><span>{provider?displayRole(role):\"Perfil de cliente\"}</span>","<h2>{company?details?.businessName||'Mi empresa':session?.user?.name||'Mi cuenta'}</h2><span>{provider?displayRole(role):\"Perfil de cliente\"}</span>");
 const verificationStart=s.indexOf(' <section className="cp-verification">'),verificationEnd=s.indexOf('\n {groups.map',verificationStart);
 assert.ok(verificationStart>=0&&verificationEnd>verificationStart,'Profile verification section missing');
 s=s.slice(0,verificationStart)+[
" <section className=\"cp-group mt-account-first\"><div className=\"cp-menu mt-functional-shortcuts\"><button type=\"button\" className=\"cp-menu-row\" disabled={blocked||!ready} onClick={()=>onOpen('account-data')}><span className=\"cp-icon\">{company?<Building2 size={23}/>:<ContactRound size={23}/>}</span><span className=\"cp-menu-copy\"><b>{accountLabel}</b><small>{accountCopy}</small></span><Pencil size={16}/><ChevronRight size={17}/></button></div></section>",
" <section className=\"cp-group mt-account-verification\"><h3>Mis verificaciones</h3><div className=\"cp-menu mt-functional-shortcuts\"><button type=\"button\" className=\"cp-menu-row\" disabled={blocked||!ready} onClick={()=>onOpen('verification')}><span className=\"cp-icon\"><ShieldCheck size={22}/></span><span className=\"cp-menu-copy\"><b>Verificación de identidad</b><small>Acreditación de tu identidad</small></span><ChevronRight size={17}/></button><button type=\"button\" className=\"cp-menu-row\" disabled={blocked||!ready} onClick={()=>onOpen('verification')}><span className=\"cp-icon mt-verify-icon\"><BadgeCheck size={22} color=\"#2684ff\"/></span><span className=\"cp-menu-copy\"><b>Verificación de perfil</b><small>Distintivo azul · planes de verificación</small></span><ChevronRight size={17}/></button></div></section>"
].join('\n')+s.slice(verificationEnd);
 s=swap(s,"role='Cliente',onOpen,rating}){","role='Cliente',onOpen,rating,embedded=false}){");
 s=swap(s,'<ProfileIntro eyebrow="TU INFORMACIÓN, EN ORDEN" title="Mis datos personales" copy="Administra los datos de tu cuenta y los antecedentes de cada modalidad." Icon={ContactRound}/>','{!embedded&&<ProfileIntro eyebrow="TU INFORMACIÓN, EN ORDEN" title="Mis datos personales" copy="Administra los datos de tu cuenta y los antecedentes de cada modalidad." Icon={ContactRound}/>}');
 s=swap(s,'<section className="cp-panel"><h3>Datos de la cuenta</h3>','<section className="cp-panel"><h3>{role===\'Empresa\'?\'Titular de la cuenta / representante\':\'Datos de la cuenta\'}</h3>');
 s=swap(s,"<h3>Identificación y contacto</h3>","<h3>{role==='Empresa'?'Identificación privada del representante':'Identificación y contacto'}</h3>");
 s=swap(s,"{provider&&<section className=\"cp-panel\"><h3>Antecedentes comerciales</h3><p>El RUT tributario, domicilio y representante legal requieren una integración segura antes de habilitar su edición.</p></section>}","{provider&&<AccountPanel title={role==='Empresa'?'Datos legales de la empresa':'Antecedentes comerciales'}><div className=\"mt-profile-summary\">{(role==='Empresa'?['RUT de empresa · requerido para formalizar','Nombre de fantasía · opcional','Giro o actividad económica · requerido para formalizar','Domicilio tributario · privado','Representante legal · requerido para formalizar','RUT del representante · privado','Correo comercial · opcional','Teléfono comercial · opcional']:['RUT tributario, cuando corresponda','Nombre comercial · opcional','Giro o actividad económica','Domicilio tributario · privado']).map(t=><div key={t}><small>{t}</small><span>Edición pendiente de integración</span></div>)}</div><p>La razón social declarada se puede editar en tus antecedentes. Los demás campos legales necesitan almacenamiento y validación seguros antes de habilitarse. No se publican automáticamente.</p></AccountPanel>}");
 return s;
});
edit('auth/ProfileDetailsEditor.jsx',s=>{
 s=swap(s,'<h3>Mis antecedentes</h3>','<h3>{company?\'Antecedentes de la empresa\':clientMode?\'Mis antecedentes\':\'Antecedentes profesionales\'}</h3>');
 s=s.replaceAll('Nombre o razón social','Razón social declarada');
 return s;
});
fs.appendFileSync(base+'auth/accountDesign.css','\n'+[
'.mt-functional-shell>.mt-shared-header>.logo.mt-swipe-brand{color:#142e50!important;display:flex;flex-direction:row;align-items:center;gap:4px;font-size:clamp(19px,5vw,25px);font-weight:800;letter-spacing:-.6px;white-space:nowrap}',
'.mt-functional-shell>.mt-shared-header>.logo.mt-swipe-brand .mn-swipe-icon{flex:none;overflow:visible;width:clamp(22px,7vw,30px);height:clamp(22px,7vw,30px)}',
'.mt-swipe-brand .mn-swipe-icon>rect{fill:#ffad66;stroke:none}',
'.mt-swipe-brand .mn-swipe-icon .mn-swipe-front-card{fill:#ff5a00;stroke:none}',
'[data-matchter-theme=dark] .mt-functional-shell>.mt-shared-header>.logo.mt-swipe-brand{color:var(--tx)!important}',
'@media(max-width:365px){.mt-functional-shell>.mt-shared-header>.logo.mt-swipe-brand{font-size:19px!important;gap:2px}}',
'@media(prefers-reduced-motion:reduce){.mt-swipe-brand .mw-swipe-front{animation:none}}',
'.mt-adn-screen .mt-account-first .cp-menu{margin:0}',
'.mt-adn-screen .mt-account-first .cp-menu-row{border:1px solid var(--adn-line);border-radius:14px;background:var(--adn-surface);padding:14px 11px;min-height:66px}',
'.mt-adn-screen .mt-account-first .cp-menu-copy b{font-weight:700;font-size:15px;color:var(--adn-ink)}',
'.mt-adn-screen .mt-account-first .cp-menu-row>svg{flex:none;color:var(--adn-ink)}',
'.mt-adn-screen .mt-account-verification .cp-menu{margin:0}',
'.mt-adn-screen .mt-account-verification .mt-verify-icon svg{color:#2684ff}',
'.mt-unified-account>.cp-root{padding:0;margin:0}',
'.mt-verification-plans{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
'.mt-verification-plans .mt-verify-price{font-size:21px;font-weight:750}',
'.mt-adn-screen .mt-unified-account .mt-profile-view{margin:0}',
'.mt-adn-screen .mt-unified-account .sw-real .mt-account-intro{display:none}'
].join('\n')+'\n');
// Source and emitted startup composition are protected independently from the application's visual transforms.
const approved=fs.readFileSync('.matchter-functional-source/client/index.html','utf8');
const styleRe=/<style id="matchter-approved-splash">[\s\S]*?<\/style>/;
const splashRe=/<div id="matchter-startup"[^>]*>[\s\S]*?<\/div>(?=\s*<div id="root")/;
const originalSplash=approved.match(splashRe)?.[0],originalStyle=approved.match(styleRe)?.[0];
assert.ok(originalSplash&&originalStyle&&originalSplash.includes('matchter-splash-helmet')&&originalSplash.includes('matchter-splash-wordmark'),'Original splash assets missing');
let html=fs.readFileSync('client/index.html','utf8');
assert.ok(splashRe.test(html),'Startup boundary missing from assembled archive');
html=html.replace(splashRe,()=>originalSplash).replace(styleRe,'').replace('</head>',originalStyle+'\n</head>');
fs.writeFileSync('client/index.html',html);
// Source-level guard: a single account destination, exceptional header only in primary Swipe.
const shell=fs.readFileSync(base+'auth/ProfileSwitch.jsx','utf8'),home=fs.readFileSync(base+'auth/ClientProfile.jsx','utf8');
assert.match(shell,/section==='swipe'&&!childHeader\?<span className="logo mt-swipe-brand"/);
assert.match(shell,/'account-data':accountTitle/);
assert.match(shell,/next='account-data'/);
assert.doesNotMatch(home,/\['personal','Mis datos personales'/);
assert.doesNotMatch(home,/\['public-profile','Mi perfil público'/);
assert.doesNotMatch(home,/\['professional','Mis antecedentes profesionales'/);
assert.ok(home.indexOf('className="cp-identity"')<home.indexOf('className="cp-group mt-account-first"'));
assert.ok(home.indexOf('className="cp-group mt-account-first"')<home.indexOf('className="cp-group mt-account-verification"'));
assert.ok(home.indexOf('className="cp-group mt-account-verification"')<home.indexOf('{groups.map'));
console.log('MATCHTER_IDENTITY_PROFILE_SOURCE_GUARDS_OK');
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
// The legacy postbuild wordmark task may overwrite startup. Restore the approved, original assets LAST.
fs.copyFileSync('.matchter-functional-source/scripts/beta-approved-splash.cjs','scripts/beta-approved-splash.cjs');
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
const output=fs.readFileSync('client/dist/index.html','utf8');
assert.equal(output.match(splashRe)?.[0],originalSplash,'Final startup image bytes/structure differ from original');
assert.equal(output.match(styleRe)?.[0],originalStyle,'Final startup layout differs from original');
assert.equal((output.match(/class="matchter-splash-helmet"/g)||[]).length,1);
assert.equal((output.match(/class="matchter-splash-wordmark"/g)||[]).length,1);
console.log('MATCHTER_ORIGINAL_SPLASH_EXACT_OUTPUT_OK');
console.log('MATCHTER_IDENTITY_PROFILE_RELEASE_BUILD_OK');
