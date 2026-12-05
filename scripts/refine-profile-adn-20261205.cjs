// Apply the approved account visual refinements to the assembled functional beta.
// Existing authentication, payment, contract, and project code remains unchanged.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const base='client/src/features/';
function edit(path,fn){const p=base+path,old=fs.readFileSync(p,'utf8'),next=fn(old);assert.notEqual(next,old,path);fs.writeFileSync(p,next)}
function swap(s,a,b){assert.equal(s.split(a).length,2,'Anchor missing or repeated: '+a.slice(0,100));return s.replace(a,()=>b)}
function append(path,css){fs.appendFileSync(base+path,'\n'+css+'\n')}
edit('auth/RealSwipe.jsx',s=>{
 s=swap(s,"{favoritesOnly&&<div className=\"row sp\"><b>Perfiles guardados</b><button type=\"button\" className=\"chip\" disabled={busy} onClick={refresh}><RefreshCw size={16}/></button></div>}","{tab==='favorites'&&<div className=\"mw-approved mt-profile-list-intro\"><header className=\"mw-approved-intro\"><div className=\"mw-intro-copy\"><div className=\"mw-intro-eyebrow\"><span/> TUS FAVORITOS, EN ORDEN</div><h2>Perfiles guardados</h2><p>Vuelve a encontrar los perfiles que te interesaron.</p></div><span className=\"mw-approved-intro-icon\"><ProfileStar size={27}/></span></header></div>}");
 s=swap(s,"tab==='inbox'?<><div className=\"mp-filter sw-request-filters\"","tab==='inbox'?<><div className=\"mw-approved mt-profile-list-intro\"><header className=\"mw-approved-intro\"><div className=\"mw-intro-copy\"><div className=\"mw-intro-eyebrow\"><span/> TUS SOLICITUDES, EN ORDEN</div><h2>Mis solicitudes</h2><p>Consulta el estado de tus solicitudes y Matches.</p></div><span className=\"mw-approved-intro-icon\"><Inbox size={27}/></span></header></div><div className=\"mp-filter sw-request-filters\"");
 return "import {Star as ProfileStar} from 'lucide-react'\nimport './walletApproved.css'\n"+s;
});
append('auth/swipeReal.css',[
'.mt-functional-shell .sw-real .mt-profile-list-intro.mw-approved{display:block;padding:0;margin:0 0 12px}',
'.mt-functional-shell .sw-real .sw-live-favorite>.sw-v3-card.sw-live-card>.sw-live-hero{height:clamp(150px,46vw,210px);aspect-ratio:auto;min-height:0;flex:none;border-radius:16px 16px 0 0}',
'.mt-functional-shell .sw-real .sw-live-favorite .sw-live-placeholder{transform:translateY(-24px)}',
'.mt-functional-shell .sw-real .sw-live-favorite .sw-live-placeholder svg{width:30px;height:30px}',
'.mt-functional-shell .sw-real .sw-live-favorite .sw-v3-card .sw-live-actions .act>button,.mt-functional-shell .sw-real .sw-live-favorite .sw-v3-card .sw-live-actions .act:not(.sw-save)>button{width:46px;height:46px}',
'.mt-functional-shell .sw-real .sw-live-favorite .sw-v3-card .sw-live-actions .act>button svg,.mt-functional-shell .sw-real .sw-live-favorite .sw-v3-card .sw-live-actions .act:not(.sw-save)>button svg{width:24px;height:24px}',
'.mt-functional-shell .sw-real .sw-live-favorite .sw-v3-card .sw-live-actions .act{font-weight:600}',
'.mt-functional-shell .sw-real .sw-real-request{padding:15px;border:1px solid var(--line);border-radius:16px;background:var(--card);color:var(--tx);overflow-wrap:anywhere;box-shadow:0 2px 9px #13202d09}',
'.mt-functional-shell .sw-real .sw-real-request h3{font-size:18px;margin:10px 0 6px;color:var(--tx)}',
'.mt-functional-shell .sw-real .sw-real-request p{font-size:13px;line-height:1.5;margin:10px 0;color:var(--tx)}',
'.mt-functional-shell .sw-real .sw-real-request small{color:var(--mut)}',
'.mt-functional-shell .sw-real .sw-real-request button{background:#142e50;color:#fff;border:0;border-radius:9px;font-weight:650;padding:10px}',
'.mt-functional-shell .sw-real .sw-real-request .mai-secondary{background:#edf1f6;color:#142e50}',
':root:not([data-matchter-theme=dark]) .mt-functional-shell .sw-real :is(.sw-real-request,.mt-profile-list-intro){--tx:#142e50}'
].join('\n'));
edit('notifications/NotificationCenter.jsx',s=>{
 s=swap(s,'<div className="mt-nc-hero"><Bell size={32}/><div><h2>Tus notificaciones, en orden</h2><p>Consulta la actividad de tus proyectos y las novedades de MATCHTER.</p><b>{items.filter(n=>!read.includes(n.id)).length} sin leer</b></div></div>','<div className="mw-approved mt-nc-intro"><header className="mw-approved-intro"><div className="mw-intro-copy"><h2>Tus notificaciones, en orden</h2><p>Consulta la actividad de tus proyectos y las novedades de MATCHTER.</p></div><span className="mw-approved-intro-icon" aria-hidden="true"><Bell size={24}/></span></header></div>');
 s=swap(s,'<span className="mt-nc-icon"><Icon size={22} strokeWidth={1.8}/></span>','<span className="mt-nc-icon" data-category={n.category}><Icon size={22} strokeWidth={1.8}/></span>');
 return "import '../auth/walletApproved.css';\n"+s;
});
append('notifications/notifications.css',[
'.mt-live-notifications .mt-nc-intro.mw-approved{display:block;padding:0;margin:0}',
'.mt-live-notifications .mt-nc-intro .mw-approved-intro{padding:10px 12px 12px;gap:10px;min-height:0}',
'.mt-live-notifications .mt-nc-intro .mw-intro-copy{gap:3px}',
'.mt-live-notifications .mt-nc-intro .mw-approved-intro h2{font-size:16px;line-height:1.25}',
'.mt-live-notifications .mt-nc-intro .mw-intro-copy p{font-size:11px;line-height:1.35}',
'.mt-live-notifications .mt-nc-intro .mw-approved-intro-icon{width:39px;height:39px;flex-basis:39px;border-radius:11px}',
'.mt-live-notifications .nc-item.unread{background:#eef2f6;border:1px solid #dce3eb}',
'.mt-live-notifications .nc-item:not(.unread){background:var(--card,#fff);border:1px solid var(--line)}',
'.mt-live-notifications .nc-item .nc-dot{width:11px;height:11px;align-self:center;flex:0 0 11px}',
'.mt-live-notifications .nc-item.unread .nc-dot{background:#ff5a00}',
'.mt-live-notifications .nc-item:not(.unread) .nc-dot{visibility:hidden}',
'.mt-live-notifications .nc-item>svg:last-child{flex:none;color:var(--tx)}',
'.mt-live-notifications .nc-content b{font-weight:600;color:var(--tx)}',
'.mt-live-notifications .nc-item.unread .nc-content b{font-weight:700}',
'.mt-nc-icon[data-category="Solicitudes"]{background:#e6effa;color:#245587}',
'.mt-nc-icon[data-category="Contratos"]{background:#e5f4ed;color:#197554}',
'.mt-nc-icon[data-category="Reclamos"]{background:#efedf8;color:#6550a0}',
'.mt-nc-icon[data-category="Sistema"]{background:#fff3dc;color:#a66609}',
'.mt-nc-icon[data-category="Mensajes"]{background:#e6effa;color:#245587}',
'.mt-nc-icon[data-category="Pagos"]{background:#e5f4ed;color:#197554}',
'.mt-nc-icon[data-category="Cotizaciones"]{background:#fff0e8;color:#c54d00}',
'.mt-nc-icon[data-category="Empleos"]{background:#efedf8;color:#6550a0}',
'.mt-nc-icon[data-category="Interacciones"]{background:#fff0e8;color:#c54d00}',
':root:not([data-matchter-theme=dark]) .mt-live-notifications{--tx:#142e50}',
'.mt-global-dialog:has(.mt-live-notifications) .mt-context-header>.logo{color:#ed7925!important}',
'.mt-global-dialog:has(.mt-live-notifications) .mt-context-header>.logo small{color:#142e50!important}',
'[data-matchter-theme=dark] .mt-global-dialog:has(.mt-live-notifications) .mt-context-header>.logo small{color:var(--tx)!important}',
'[data-matchter-theme=dark] .mt-live-notifications .nc-item.unread{background:#293f55;border-color:#36495c}'
].join('\n'));
append('auth/globalHeaderApproved.css',[
'.mt-global-dialog .mt-context-header>button[aria-label="Volver"]:focus:not(:focus-visible){outline:none!important;box-shadow:none!important}',
'.mt-global-dialog .mt-context-header>button[aria-label="Volver"]:focus-visible{outline:2px solid #ff5a00!important;outline-offset:2px}'
].join('\n'));
edit('auth/ProfileDetailsEditor.jsx',s=>{
 s=swap(s,'export function ProfileDetailsEditor({client,role}){','export function ProfileDetailsEditor({client,role,onSaved,onCancel,initialEditing=false}){\n const [editing,setEditing]=useState(initialEditing)');
 s=swap(s,"setNotice('Antecedentes guardados en Neon.')","setNotice('Antecedentes guardados en Neon.');setEditing(false);onSaved?.(data)");
 s=swap(s,'</>:<form onSubmit={submit}>','</>:!editing?<><div className="mt-profile-summary"><div><small>Ciudad o localidad</small><span>{saved.city||\'Sin indicar\'}</span></div>{!clientMode&&<div><small>Especialidad</small><span>{saved.specialty||\'Sin indicar\'}</span></div>}{company&&<div><small>Nombre o razón social</small><span>{saved.businessName||\'Sin indicar\'}</span></div>}{trade&&<div><small>Modalidad de trabajo</small><span>{saved.workMode||\'Sin indicar\'}</span></div>}<div><small>{clientMode?\'Acerca de mí\':\'Descripción de mis servicios\'}</small><span>{saved.bio||\'Sin indicar\'}</span></div></div><button className="mt-profile-primary" type="button" onClick={()=>{setDraft(saved);setEditing(true)}}>Editar antecedentes</button></>:<form onSubmit={submit}>');
 s=swap(s,"<button type=\"submit\" disabled={busy||!dirty}>{busy?'Guardando…':'Guardar antecedentes'}</button>","<button className=\"mt-profile-save\" type=\"submit\" disabled={busy||!dirty}>{busy?'Guardando…':'Guardar antecedentes'}</button><button className=\"mt-profile-secondary\" type=\"button\" disabled={busy} onClick={()=>{setDraft(saved);setEditing(false);onCancel?.()}}>Cancelar</button>");
 return s;
});
edit('auth/ClientProfile.jsx',s=>{
 s="import {KeyRound,Smartphone,BellRing,CheckCheck,Flag,UserX,Lock,Check,Mail,Briefcase,Info,Pencil} from 'lucide-react'\nimport {messagesRequest} from './messagesApi.js'\nimport './walletApproved.css'\n"+s;
 s=swap(s,"function usePrivateDetails(client,enabled=true,role='Cliente'){","function usePrivateDetails(client,enabled=true,role='Cliente',revision=0){");
 s=swap(s,"[client,enabled,role])","[client,enabled,role,revision])");
 s=swap(s,"export function ClientProfilePage({section,client,session,role='Cliente'}){\n const provider=role!=='Cliente',details=usePrivateDetails(client,section==='public-profile',role)","export function ClientProfilePage({section,client,session,role='Cliente',onOpen,rating}){\n const [rev,setRev]=useState(0),[editing,setEditing]=useState(false),[view,setView]=useState('edit'),[visible,setVisible]=useState({city:true,bio:true}),[receipts,setReceipts]=useState(null),[privacyError,setPrivacyError]=useState(''),[privacyBusy,setPrivacyBusy]=useState(false);\n const provider=role!=='Cliente',details=usePrivateDetails(client,section==='public-profile',role,rev)\n useEffect(()=>{let alive=true;if(section==='privacy')messagesRequest(client,'chat-privacy',role).then(r=>{if(alive)setReceipts(r.enabled===true)}).catch(e=>{if(alive)setPrivacyError(e.message)});return()=>{alive=false}},[client,role,section]);\n async function toggleReceipts(){if(privacyBusy||receipts===null)return;setPrivacyBusy(true);setPrivacyError('');try{const r=await messagesRequest(client,'chat-privacy',role,{enabled:!receipts});setReceipts(r.enabled===true)}catch(e){setPrivacyError(e.message)}finally{setPrivacyBusy(false)}}");
 s=swap(s,"if(section==='personal')return <div className=\"cp-root\"><section className=\"cp-panel\"><h3>Datos de la cuenta</h3><dl><dt>Nombre</dt><dd>{session?.user?.name||'No indicado'}</dd><dt>Correo electrónico</dt><dd>{session?.user?.email||'No indicado'}</dd></dl><p>Los datos de la cuenta provienen de tu sesión. La edición de RUT, teléfono y dirección todavía no está habilitada.</p></section>{!provider&&<ProfileDetailsEditor client={client} role=\"Cliente\"/>}</div>","if(section==='personal')return <div className=\"cp-root mt-account-refined\"><ProfileIntro eyebrow=\"TU INFORMACIÓN, EN ORDEN\" title=\"Mis datos personales\" copy=\"Administra los datos de tu cuenta y los antecedentes de cada modalidad.\" Icon={ContactRound}/><section className=\"cp-panel\"><h3>Datos de la cuenta</h3><div className=\"mt-profile-summary\"><div><small>Nombre</small><span>{session?.user?.name||'No indicado'}</span></div><div><small>Correo electrónico</small><span>{session?.user?.email||'No indicado'}</span></div></div><p>Los datos de la cuenta provienen de tu sesión.</p></section><section className=\"cp-panel\"><h3>Identificación y contacto</h3><div className=\"mt-profile-summary\">{['RUT personal','Teléfono','Dirección particular','Fecha de nacimiento'].map(t=><div key={t}><small>{t}</small><span>Edición aún no habilitada</span></div>)}</div><p>Estos antecedentes son privados. Los cambios de identidad requieren validación de seguridad.</p></section><ProfileDetailsEditor client={client} role={role}/>{provider&&<section className=\"cp-panel\"><h3>Antecedentes comerciales</h3><p>El RUT tributario, domicilio y representante legal requieren una integración segura antes de habilitar su edición.</p></section>}</div>");
 s=swap(s,"if(section==='public-profile')return <div className=\"cp-root\"><section className=\"cp-panel\"><small className=\"cp-preview\">Vista previa privada · no publicado</small><div className=\"cp-identity-row\"><Avatar/><div className=\"cp-person\"><h2>{session?.user?.name||'Mi cuenta'}</h2><span>Cliente</span><small>{details?.city||'Localidad sin indicar'}</small></div></div><h3>Acerca de mí</h3><p>{details?.bio||'Sin descripción disponible.'}</p><h3>Verificación y reputación</h3><p>Sin datos públicos disponibles. Esta vista previa solo es visible para ti; no publica tus antecedentes.</p></section></div>","if(section==='public-profile')return <div className=\"cp-root mt-account-refined\"><div className=\"mp-filter mt-profile-view\" role=\"group\" aria-label=\"Vista del perfil\"><button type=\"button\" className={view==='edit'?'active':''} aria-pressed={view==='edit'} onClick={()=>{setView('edit');setEditing(false)}}>Editar mi perfil</button><button type=\"button\" className={view==='preview'?'active':''} aria-pressed={view==='preview'} onClick={()=>{setView('preview');setEditing(false)}}>Vista pública</button></div><section className=\"cp-panel mt-public-profile\"><small className=\"cp-preview\"><Eye size={14}/> Vista previa privada · no publicado</small><div className=\"mt-public-identity\"><div className=\"cp-identity-row\"><Avatar/><div className=\"cp-person\"><h2>{session?.user?.name||'Mi cuenta'}</h2><span>Cliente</span>{visible.city&&<small><MapPin size={13}/>{details?.city||'Localidad sin indicar'}</small>}</div>{view==='edit'&&<button type=\"button\" className=\"mt-profile-mini\" onClick={()=>setEditing(v=>!v)}><Pencil size={14}/> Editar</button>}</div></div>{visible.bio&&<><h3>Acerca de mí</h3><div className=\"mt-profile-summary\"><div><span>{details?.bio||'Sin descripción disponible.'}</span></div></div></>}<h3>Verificación y reputación</h3><div className=\"mt-profile-reputation\"><div><ShieldCheck size={19}/><span>Estado de verificación no disponible</span></div><div><Star color=\"#e8a000\" size={19}/><span>Calificaciones públicas no disponibles</span></div></div><p>El estado de verificación y las calificaciones válidas se mostrarán en perfiles publicados, sin opción de ocultarlos individualmente.</p></section>{view==='edit'&&<>{editing&&<ProfileDetailsEditor client={client} role={role} initialEditing onSaved={()=>{setRev(v=>v+1);setEditing(false)}} onCancel={()=>setEditing(false)}/>}<section className=\"cp-panel\"><h3>Antecedentes visibles</h3><p>Selecciona lo que quieres mostrar en esta vista previa privada.</p><div className=\"mt-profile-summary mt-visibility\">{[['city','Ciudad o localidad'],['bio','Acerca de mí']].map(([k,t])=><label key={k}><span>{t}</span><input type=\"checkbox\" checked={visible[k]} onChange={e=>setVisible(old=>({...old,[k]:e.target.checked}))}/></label>)}</div><p>La publicación y persistencia de preferencias individuales aún no están habilitadas. Nunca se muestran RUT, contacto privado ni documentos.</p><button type=\"button\" className=\"mt-profile-primary\" onClick={()=>setEditing(true)}>Editar antecedentes</button></section></>}</div>");
 s=swap(s," const info={"," if(section==='privacy')return <div className=\"cp-root mt-account-refined\"><ProfileIntro eyebrow=\"TU CUENTA, PROTEGIDA\" title=\"Privacidad y seguridad\" copy=\"Administra la seguridad de tu cuenta y controla la información que compartes.\" Icon={ShieldCheck}/><section className=\"cp-panel\"><h3>Seguridad de mi cuenta</h3><div className=\"mt-profile-options\"><ProfileOption Icon={KeyRound} title=\"Cambiar contraseña\" note=\"En integración\"/><ProfileOption Icon={ShieldCheck} title=\"Verificación en dos pasos\" note=\"En integración\"/><ProfileOption Icon={Smartphone} title=\"Dispositivos y sesiones\" note=\"En integración\"/><ProfileOption Icon={BellRing} title=\"Alertas de inicio de sesión\" note=\"En integración\"/></div></section><section className=\"cp-panel\"><h3>Privacidad e interacciones</h3><div className=\"mt-profile-options\"><ProfileOption Icon={Eye} title=\"Visibilidad de mi perfil\" onClick={()=>onOpen?.('public-profile')}/><button className=\"mt-profile-option\" type=\"button\" role=\"switch\" aria-checked={receipts===true} disabled={privacyBusy||receipts===null} onClick={toggleReceipts}><CheckCheck size={19}/><span>Confirmaciones de lectura<small>Configuración recíproca en los chats</small></span><span className={'mt-profile-toggle'+(receipts?' on':'')} aria-hidden=\"true\"/></button><ProfileOption Icon={UserX} title=\"Usuarios bloqueados\" note=\"En integración\"/><ProfileOption Icon={Flag} title=\"Mis reportes\" note=\"En integración\"/></div>{privacyError&&<p role=\"alert\">{privacyError}</p>}</section><section className=\"cp-panel\"><h3>Tus antecedentes privados</h3><p>Tu RUT personal, dirección particular, datos de contacto privados y documentos de identidad no se muestran en tu perfil público.</p><div className=\"mt-profile-options\"><ProfileOption Icon={Lock} title=\"Administrar mis datos personales\" onClick={()=>onOpen?.('personal')}/></div></section></div>;\n const info={");
 s += '\nfunction ProfileIntro({eyebrow,title,copy,Icon}){return <div className="mw-approved mt-account-intro"><header className="mw-approved-intro"><div className="mw-intro-copy"><div className="mw-intro-eyebrow"><span/> {eyebrow}</div><h2>{title}</h2><p>{copy}</p></div><span className="mw-approved-intro-icon"><Icon size={28}/></span></header></div>}\nfunction ProfileOption({Icon,title,note,onClick}){return <button type="button" className="mt-profile-option" disabled={!onClick} onClick={onClick}><Icon size={19}/><span>{title}{note&&<small>{note}</small>}</span>{onClick&&<ChevronRight size={15}/>}</button>}\n';
 return s;
});
edit('auth/ProfileSwitch.jsx',s=>swap(s,'<ClientProfilePage key={active+\':\'+section} section={section} client={client} session={session} role={active}/>','<ClientProfilePage key={active+\':\'+section} section={section} client={client} session={session} role={active} onOpen={openChild} rating={rating}/>'));
append('auth/clientProfile.css',[
'.mt-account-refined{gap:12px}',
':root:not([data-matchter-theme=dark]) .mt-account-refined{--tx:#142e50}',
'.mt-account-refined .mt-account-intro.mw-approved{display:block;padding:0;margin:0}',
'.mt-account-refined .cp-panel{padding:15px;gap:12px}',
'.mt-account-refined .cp-panel h3{font-size:17px;font-weight:700}',
'.mt-profile-summary{display:grid;gap:0;padding:4px 12px;background:#f5f7fa;border:1px solid var(--line);border-radius:12px;color:var(--tx)}',
'.mt-profile-summary>div,.mt-profile-summary>label{display:grid;gap:5px;padding:11px 0;min-width:0}',
'.mt-profile-summary>div+div,.mt-profile-summary>label+label{border-top:1px solid var(--line)}',
'.mt-profile-summary small{font-size:11px;color:var(--mut);font-weight:400}',
'.mt-profile-summary span{font-size:13px;font-weight:500;line-height:1.45;overflow-wrap:anywhere}',
'.mt-account-refined .mt-profile-options{display:grid;gap:0}',
'.mt-account-refined .mt-profile-option{width:100%;display:flex;align-items:center;gap:11px;min-height:45px;padding:10px 0;margin:0;border:0;border-radius:0;background:transparent;color:var(--tx);text-align:left;font:500 13px system-ui;box-shadow:none}',
'.mt-account-refined .mt-profile-option+ .mt-profile-option{border-top:1px solid var(--line)}',
'.mt-account-refined .mt-profile-option>svg{flex:none}',
'.mt-account-refined .mt-profile-option>span:nth-child(2){flex:1;min-width:0}',
'.mt-account-refined .mt-profile-option small{display:block;font-size:11px;color:var(--mut);font-weight:400;margin-top:3px}',
'.mt-account-refined .mt-profile-option:disabled{opacity:.7;cursor:default}',
'.mt-profile-toggle{width:36px;height:21px;flex:0 0 36px;background:#c4ced9;border-radius:20px;position:relative}',
'.mt-profile-toggle.on{background:#142e50}',
'.mt-profile-toggle:after{content:"";width:15px;height:15px;position:absolute;left:3px;top:3px;border-radius:50%;background:white}',
'.mt-profile-toggle.on:after{left:18px}',
'.mt-account-refined .mt-profile-view{display:flex;background:#f0f2f5;border-radius:12px;padding:4px;gap:4px}',
'.mt-account-refined .mt-profile-view button{flex:1;width:auto;margin:0;background:transparent;border:0;border-radius:9px;color:var(--mut);padding:10px 4px;font:600 12px system-ui}',
'.mt-account-refined .mt-profile-view button.active{background:var(--card);color:var(--tx);box-shadow:0 1px 4px #13202d12}',
'.mt-account-refined .cp-preview{display:flex;align-items:center;gap:5px}',
'.mt-public-identity{background:linear-gradient(125deg,#f5f7fa,#eef2f6);border:1px solid var(--line);border-radius:14px;padding:14px 10px}',
'.mt-public-identity .cp-avatar-wrap{width:60px;height:60px;flex-basis:60px}',
'.mt-account-refined .mt-profile-mini{display:flex;align-items:center;justify-content:center;gap:4px;width:auto;padding:7px;margin:0;background:var(--card);color:var(--tx);border:1px solid var(--line);border-radius:8px;font:600 11px system-ui}',
'.mt-profile-reputation{display:grid;gap:8px}',
'.mt-profile-reputation>div{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:500}',
'.mt-profile-reputation svg{flex:none}',
'.mt-profile-summary.mt-visibility label{display:flex;align-items:center;justify-content:space-between;gap:12px}',
'.mt-visibility input[type=checkbox]{accent-color:#168747;width:19px;height:19px;flex:none;margin:0}',
'.mt-account-refined .mt-profile-primary,.mt-details .mt-profile-primary,.mt-details .mt-profile-save,.mt-details .mt-profile-secondary{display:flex;justify-content:center;align-items:center;width:100%;margin:4px 0 0;padding:12px;border-radius:10px;border:0;background:#142e50;color:white;font:650 13px system-ui}',
'.mt-details .mt-profile-save{background:#ff5a00;color:white}',
'.mt-details .mt-profile-secondary{background:#edf1f6;color:#142e50}',
':root:not([data-matchter-theme=dark]) .mt-details{--tx:#142e50;color:var(--tx)}',
'.mt-details .mt-details-title h3,.mt-details label,.mt-details input,.mt-details select,.mt-details textarea{color:var(--tx)}',
'.mt-details .mt-profile-summary{margin:12px 0}',
'[data-matchter-theme=dark] :is(.mt-profile-summary,.mt-public-identity,.mt-account-refined .mt-profile-view){background:var(--card);color:var(--tx)}',
'[data-matchter-theme=dark] .mt-details .mt-profile-secondary{background:#293f55;color:var(--tx)}'
].join('\n'));
// Build and test the new rendered components, not just the old archive.
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
const source=fs.readFileSync(base+'auth/RealSwipe.jsx','utf8');
assert.match(source,/sw-live-favorite/);assert.match(source,/cardView\(c\)/);assert.match(source,/TUS SOLICITUDES, EN ORDEN/);
const n=fs.readFileSync(base+'notifications/NotificationCenter.jsx','utf8'),css=fs.readFileSync(base+'notifications/notifications.css','utf8');
assert.match(n,/mt-nc-intro/);assert.match(n,/onRead\(n.id\);onOpen\(n\)/);assert.match(css,/nc-item\.unread\{background:#eef2f6/);assert.match(css,/width:11px;height:11px/);
const p=fs.readFileSync(base+'auth/ClientProfile.jsx','utf8');assert.match(p,/messagesRequest\(client,'chat-privacy',role,\{enabled:!receipts\}\)/);assert.match(p,/ProfileDetailsEditor client=\{client\} role=\{role\} initialEditing/);
console.log('MATCHTER_PROFILE_ADN_REFINEMENT_BUILD_OK');
