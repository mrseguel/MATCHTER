const fs=require('node:fs'),assert=require('node:assert/strict');
function edit(p,fn){fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8')))}
function once(s,a,b){assert.equal(s.split(a).length,2,'Expected exact anchor: '+a);return s.replace(a,()=>b)}
const dir='client/src/features/auth/experience';
edit(dir+'/ApprovedHomeExperience.jsx',s=>{
 const i=s.indexOf('export function ApprovedHomeSettings(');assert.ok(i>0);
 return s.slice(0,i)+`export function HomeSettingsEntry({value,onOpen}){const entry=HOME_OPTIONS.find(o=>o[0]===value);const Icon=entry?icons[entry[3]]:LayoutDashboard;return <><button type="button" className="mt-home-entry" onClick={onOpen}><Icon size={22}/><span><small>Pantalla de inicio</small><b>{entry?.[1]||'Consultar preferencia'}</b></span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m9 5 7 7-7 7"/></svg></button><p className="mt-home-description">Elige con qué interfaz quieres iniciar MATCHTER cada día.</p></>}
export function ApprovedHomeSettings({value='swipe',available,onSave,onDone}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function save(key){if(busy||!(key==='last'||available.includes(key)))return;setBusy(true);setError('');try{await onSave(key);onDone?.()}catch(e){setError(e.message||'No se pudo guardar la preferencia.')}finally{setBusy(false)}}
 return <section className="mx-home-settings"><div className="mx-intro"><span className="mx-introicon"><LayoutDashboard/></span><div className="mx-introtext"><h2>Pantalla de inicio</h2><p>Elige cómo quieres comenzar tu experiencia en MATCHTER de aquí en adelante.</p></div></div><div className="mx-options" role="group" aria-label="Pantalla de inicio">{HOME_OPTIONS.map(([key,label,copy,icon])=>{const Icon=icons[icon];return <button key={key} className="mx-option" type="button" disabled={busy||key!=='last'&&!available.includes(key)} onClick={()=>save(key)}><span className="mx-icon"><Icon/></span><span className="mx-copy"><b>{label}</b><small>{copy}{key!=='last'&&!available.includes(key)?' · En integración':''}</small></span></button>})}</div>{error&&<div className="mx-message" role="alert">{error}</div>}</section>;
}
`;
});
edit('client/src/features/auth/ProfileSwitch.jsx',s=>{
 s='import {SquarePlus,Search} from "lucide-react";\nimport {HomeSettingsEntry} from "./experience/ApprovedHomeExperience.jsx";\n'+s;
 s=once(s,"const [identityTarget,setIdentityTarget]=useState(null)","const [identityTarget,setIdentityTarget]=useState(null)\n const [socialPanel,setSocialPanel]=useState(null)");
 s=once(s,"const goPrimary=next=>{","const goPrimary=next=>{setSocialPanel(null);");
 s=once(s,"perfil:()=>goPrimary('profile')","perfil:()=>goPrimary('social')");
 s=once(s,"social:'Perfil social','professional-public':'Perfil profesional','identity-visitor':'Perfil social'","social:'Social','professional-public':'Profesional','identity-visitor':identityTarget?.kind==='professional'?'Profesional':'Social'");
 s=once(s,"<div className=\"mt-head-left\">","<div className=\"mt-head-left\">{section==='social'&&data&&<span className=\"mt-social-tools\"><button type=\"button\" aria-label=\"Nueva publicación\" onClick={()=>setSocialPanel('create')}><SquarePlus/></button><button type=\"button\" aria-label=\"Buscar en Social\" onClick={()=>setSocialPanel('search')}><Search/></button></span>}");
 s=once(s," onBack={backSection}/>:section==='home-preferences'?"," onBack={backSection} socialPanel={section==='social'?socialPanel:null} onCloseSocialPanel={()=>setSocialPanel(null)} onOpenIdentity={openIdentity}/>:section==='home-preferences'?");
 s=once(s,"onTabChange={section==='identity-visitor'?undefined:identitySelect}","onTabChange={section==='identity-visitor'?kind=>setIdentityTarget(prev=>prev?{...prev,kind}:prev):identitySelect}");
 s=once(s,"onSave={homeExperience.save}/>", "onSave={homeExperience.save} onDone={backSection}/>");
 const a=s.indexOf(' const homeSettingsLink=');const b=s.indexOf('\n',a+1);assert.ok(a>0&&b>a);
 s=s.slice(0,a)+" const homeSettingsLink=<HomeSettingsEntry value={homeExperience.preference?.startSection} onOpen={()=>{if(globalPanel==='settings'){setGlobalPanel(null);setChildHeader(null);setParents([section,'settings']);setSection('home-preferences')}else openChild('home-preferences')}}/>"+s.slice(b);
 return s;
});
console.log('MATCHTER_FINAL_SOCIAL_REFINEMENTS_APPLIED');
