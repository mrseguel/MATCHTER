// Apply approved publication form and single-action project cards after the established beta overlays.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const file='client/src/features/auth/PublicSwipeProjects.jsx';
let s=fs.readFileSync(file,'utf8');
function once(a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,120));s=s.replace(a,()=>b)}
once("import React,{useEffect,useRef,useState} from 'react'","import React,{useEffect,useRef,useState} from 'react'\nimport {UsersRound,Image as ReferenceImage,ImagePlus} from 'lucide-react'\nimport './publicationFormAdn.css'");
const start=s.indexOf('export function PublicProjectForm('),end=s.indexOf('\nexport function ProjectsIntro(',start);
assert.ok(start>=0&&end>start);
const old=s.slice(start,end);
let form=old;
function replace(a,b){assert.equal(form.split(a).length,2,'Form anchor: '+a.slice(0,100));form=form.replace(a,()=>b)}
replace('className="sw-real-form sw-project-form"','className="sw-real-form sw-project-form mt-publication-adn"');
const headStart=form.indexOf(' <header className="sw-project-form-head">'),headEnd=form.indexOf('</header>',headStart)+9;
assert.ok(headStart>0&&headEnd>headStart);
form=form.slice(0,headStart)+[
 ' <header className="sw-project-form-head mt-pub-hero"><div className="mt-pub-hero-copy"><div className="mt-pub-eyebrow"><i/>{project?"TU PROYECTO":"TU PRÓXIMO PROYECTO"}</div><h3>{project?"Modificar mi proyecto":"Publicar mi nuevo proyecto"}</h3><p>Cuéntanos qué necesitas realizar y encuentra a las personas indicadas para tu proyecto.</p></div><span className="mt-pub-icon" aria-hidden="true"><FolderPlus size={28}/></span></header>',
 ' <div className="sw-project-privacy mt-pub-privacy"><ShieldCheck size={18} aria-hidden="true"/><span>No incluyas dirección exacta ni datos privados.</span></div>',
 ' <section className="mt-pub-section" aria-labelledby="mt-pub-details"><h3 id="mt-pub-details"><FileText size={20}/> Antecedentes del proyecto</h3>'
].join('\n')+form.slice(headEnd);
replace(' <label>¿Quién te gustaría que realice tu proyecto?', ' </section>\n <section className="mt-pub-section" aria-labelledby="mt-pub-provider"><h3 id="mt-pub-provider"><UsersRound size={20}/> Prestador de servicios</h3>\n <label>¿Quién te gustaría que realice tu proyecto?');
replace(' <label>Presupuesto estimado que tienes para realizar tu proyecto',' </section>\n <section className="mt-pub-section" aria-labelledby="mt-pub-budget"><h3 id="mt-pub-budget"><Wallet size={20}/> Presupuesto y características</h3>\n <label>Presupuesto estimado que tienes para realizar tu proyecto');
replace(' <section className="mt-media-editor"><h3>Fotografía de referencia</h3><p>Opcional · Comparte una imagen representativa de lo que te gustaría realizar. Solo la verán los perfiles seleccionados.</p>',' </section>\n <section className="mt-media-editor mt-pub-section mt-pub-photo"><div className="mt-pub-photo-heading"><span className="mt-pub-icon" aria-hidden="true"><ReferenceImage size={23}/></span><div><h3>Fotografía de referencia</h3><small>Opcional</small></div></div><p>Comparte una imagen representativa de lo que te gustaría realizar. Solo la verán los perfiles seleccionados.</p>');
replace('projectId={project.id} detail/>:null}<input ref={fileInput}', 'projectId={project.id} detail/>:<div className="mt-pub-photo-empty"><ImagePlus size={33}/><small>Sin fotografía de referencia</small></div>}<input ref={fileInput}');
replace('className="btn out" disabled={busy||processing} onClick={()=>fileInput.current?.click()}><FolderPlus size={17}/>','className="mt-pub-photo-button" disabled={busy||processing} onClick={()=>fileInput.current?.click()}><ImagePlus size={20}/>');
replace('className="chip" disabled={busy||processing} onClick={()=>setPhoto(null)}','className="mt-pub-remove-photo" disabled={busy||processing} onClick={()=>setPhoto(null)}');
replace('className="sw-real-consent"','className="sw-real-consent mt-pub-consent"');
replace('className="sw-project-orange" disabled={busy||processing}>{project?', 'className="sw-project-orange mt-pub-submit" disabled={busy||processing}><CheckCircle2 size={19}/> {project?');
// Existing state, validation, file preparation and submission expressions stay unchanged.
assert.equal(form.slice(0,form.indexOf(' return <form')),old.slice(0,old.indexOf(' return <form')));
assert.equal(form.slice(form.indexOf('onSubmit={async e=>'),form.indexOf(' <header')),old.slice(old.indexOf('onSubmit={async e=>'),old.indexOf(' <header')));
assert.deepEqual([...form.matchAll(/\.\.\.field\('([^']+)'\)/g)].map(x=>x[1]),[...old.matchAll(/\.\.\.field\('([^']+)'\)/g)].map(x=>x[1]));
s=s.slice(0,start)+form+s.slice(end);
const listStart=s.indexOf('function AvailableSwipeProjects(');assert.ok(listStart>=0);
const listEnd=s.indexOf('\n}',listStart)+2;assert.ok(listEnd>listStart);
s=s.slice(0,listStart)+[
 'function AvailableSwipeProjects({projects,busy,onUse}){',
 ' const available=projects.filter(p=>p.published===true);if(!available.length)return null;',
 ' return <section className="sw-entry-existing mt-pub-picker" aria-label="Proyectos disponibles en Swipe"><div className="mt-pub-picker-heading"><span className="mt-pub-icon"><FolderCheck size={25}/></span><div><h3>Tus proyectos disponibles</h3><p>Selecciona uno para explorar en Swipe o agrega un nuevo proyecto abajo.</p></div></div><div className="sw-entry-list">{available.map(p=><article key={p.id} className="sw-entry-item mt-pub-choice" data-swipe-choice-id={p.id}><div className="mt-pub-choice-summary"><div className="mt-pub-choice-copy"><strong>{p.details.projectTitle}</strong><small><MapPin size={15}/> {p.details.location}</small><b>{Number.isSafeInteger(p.details.budget)?"$"+p.details.budget.toLocaleString("es-CL"):"Presupuesto por definir"}</b></div><svg className="mt-pub-folder" viewBox="0 0 76 76" width="76" height="76" aria-hidden="true"><rect x="3" y="3" width="70" height="70" rx="19" fill="#fff0e6"/><circle cx="58" cy="17" r="6" fill="#ffdbc4"/><path d="M15 25 Q15 21 20 21 H33 L39 28 H57 Q62 28 62 33 V55 Q62 60 57 60 H20 Q15 60 15 55 Z" fill="#e96816"/><path d="M15 34 H61 Q65 34 64 39 L60 57 Q59 61 55 61 H19 Q15 61 15 57 Z" fill="#ff8d3d"/><path d="M33 46 L38 51 L47 41" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></div><button type="button" className="sw-project-navy mt-pub-choose" disabled={busy} onClick={()=>onUse(p.id)}>Explorar con este proyecto en Swipe <ChevronRight size={16}/></button></article>)}</div></section>',
 '}'
].join('\n')+s.slice(listEnd);
fs.writeFileSync(file,s);
fs.writeFileSync('client/src/features/auth/publicationFormAdn.css',[
'.mp-public-detail .mt-publication-adn,.mt-publication-adn{display:grid;gap:14px;padding:0;border:0;background:transparent;min-width:0;color:#142e50}',
'.mt-publication-adn .mt-pub-hero{display:flex;align-items:center;gap:12px;border:1px solid #e3e8f2;border-bottom:3px solid #ff5a00;border-radius:16px;background:#f5f7fa;padding:15px;min-width:0}',
'.mt-pub-hero-copy{flex:1;min-width:0;display:grid;gap:8px}',
'.mt-pub-eyebrow{display:flex;align-items:center;gap:5px;font-size:10px;font-weight:700;letter-spacing:.3px;color:#5b6785}',
'.mt-pub-eyebrow i{width:6px;height:6px;border-radius:50%;background:#ff5a00;flex:none}',
'.mt-publication-adn .mt-pub-hero h3{font-size:22px;font-weight:800;letter-spacing:-.5px;line-height:1.2;color:#142e50;margin:0;overflow-wrap:anywhere}',
'.mt-publication-adn .mt-pub-hero p{font-size:13px;line-height:1.5;color:#5b6785;margin:0}',
'.mt-pub-icon{display:grid;place-items:center;border-radius:12px;width:44px;height:44px;background:#142e50;color:#fff;flex:none}',
'.mt-pub-hero>.mt-pub-icon{width:50px;height:50px;border-radius:15px}',
'.mt-publication-adn .mt-pub-privacy{display:flex;align-items:center;gap:9px;background:#f5f7fa;border:0;border-radius:11px;padding:12px;margin:0;color:#5b6785;font-size:12px;line-height:1.4}',
'.mt-pub-privacy svg{color:#142e50;flex:none}',
'.mt-publication-adn .mt-pub-section{display:grid;gap:12px;border:1px solid #e3e8f2;border-radius:15px;padding:13px;background:#fff;min-width:0;margin:0;color:#142e50}',
'.mt-publication-adn .mt-pub-section>h3{display:flex;align-items:center;gap:7px;border-bottom:1px solid #e3e8f2;padding:0 0 11px;margin:0;font-size:15px;font-weight:700;color:#142e50}',
'.mt-publication-adn .mt-pub-section label{display:grid;gap:6px;font-size:13px;line-height:1.4;font-weight:600;color:#142e50;margin:0;min-width:0}',
'.mt-publication-adn .mt-pub-section :is(input:not([type=checkbox]):not([type=file]),select,textarea){box-sizing:border-box;width:100%;min-width:0;margin:0;border:1px solid #dce3ef;border-radius:10px;padding:10px 11px;color:#142e50;background:#fff;font-size:13px;min-height:42px}',
'.mt-publication-adn .mt-pub-section textarea{min-height:100px;resize:vertical}',
'.mt-publication-adn .mt-pub-section input::placeholder,.mt-publication-adn .mt-pub-section textarea::placeholder{color:#8495ab}',
'.mt-publication-adn .sw-project-target-info{background:#f0f4f8;padding:10px;border-radius:9px;margin:0;line-height:1.5;color:#5b6785;font-size:12px}',
'.mt-publication-adn .sw-project-target-info svg{flex:none;color:#142e50}',
'.mt-publication-adn .sw-project-optional-pair{gap:9px;min-width:0}',
'.mt-publication-adn .mt-pub-photo-heading{display:flex;align-items:center;gap:10px}',
'.mt-publication-adn .mt-pub-photo-heading h3{margin:0;font-size:15px;color:#142e50}',
'.mt-publication-adn .mt-pub-photo-heading small{font-size:11px;color:#5b6785}',
'.mt-publication-adn .mt-pub-photo>p{font-size:13px;line-height:1.45;color:#5b6785;margin:0}',
'.mt-pub-photo-empty{min-height:108px;display:grid;align-content:center;justify-items:center;gap:8px;background:#f5f7fa;border:1px solid #e3e8f2;border-radius:12px;color:#8495ab;padding:12px}',
'.mt-pub-photo-empty small{color:#5b6785;font-size:11px}',
'.mt-publication-adn button.mt-pub-photo-button,.mt-publication-adn button.mt-pub-submit,.mt-pub-picker .mt-pub-choice button.mt-pub-choose{display:flex;align-items:center;justify-content:center;gap:7px;box-sizing:border-box;width:100%;max-width:none;min-height:44px;margin:0;padding:11px 10px;border:0;border-radius:10px;background:#142e50;color:#fff;font:650 13px/1.35 system-ui,-apple-system,sans-serif;text-align:center;white-space:normal;box-shadow:none;text-decoration:none}',
'.mt-functional-shell .mt-publication-adn button.mt-pub-submit,.mt-publication-adn button.mt-pub-submit{background:#ff5a00;color:#fff;min-height:48px}',
'.mt-publication-adn button.mt-pub-remove-photo{border:0;color:#5b6785;background:transparent;text-decoration:none;font-size:12px;padding:9px;min-height:34px}',
'.mt-publication-adn .mt-pub-consent{display:flex;align-items:flex-start;gap:8px;background:#f5f7fa;padding:13px;border-radius:11px;color:#142e50;font-size:13px;line-height:1.4;margin:0}',
'.mt-publication-adn .mt-pub-consent input{accent-color:#142e50;flex:none}',
'.mt-pub-picker.sw-entry-existing{display:grid;gap:12px;background:#f5f7fa;border:1px solid #dfe5ed;border-radius:16px;padding:13px;margin:0 0 14px}',
'.mt-pub-picker-heading{display:flex;align-items:center;gap:10px}',
'.mt-pub-picker-heading>div{min-width:0;display:grid;gap:4px}',
'.mt-pub-picker .mt-pub-picker-heading h3{font-size:16px;color:#142e50;margin:0;font-weight:750}',
'.mt-pub-picker .mt-pub-picker-heading p{font-size:12px;color:#5b6785;line-height:1.45;margin:0}',
'.mt-pub-picker .sw-entry-list{gap:10px}',
'.mt-pub-picker .mt-pub-choice{display:grid;gap:12px;background:#fff;padding:12px;border-radius:13px;border:1px solid #dfe5ed;min-width:0}',
'.mt-pub-picker .mt-pub-choice .mt-pub-choice-summary{display:flex;align-items:center;gap:10px;min-width:0}',
'.mt-pub-choice-copy{display:grid;gap:7px;flex:1;min-width:0;overflow-wrap:anywhere}',
'.mt-pub-picker .mt-pub-choice strong{font-size:17px;font-weight:750;line-height:1.25;color:#142e50}',
'.mt-pub-choice-copy small{display:flex;align-items:center;gap:4px;font-size:12px;color:#5b6785}',
'.mt-pub-choice-copy b{font-size:13px;font-weight:600;color:#142e50}',
'.mt-pub-folder{flex:none;width:76px;height:76px}',
'.mt-functional-shell .mt-pub-picker .mt-pub-choice button.mt-pub-choose{width:100%;max-width:none;min-height:44px;padding:11px 10px;font-size:13px;background:#142e50;color:#fff}',
'.mt-pub-picker button:disabled,.mt-publication-adn button:disabled{opacity:.55;cursor:default}',
'.mt-pub-picker button:focus-visible,.mt-publication-adn button:focus-visible{outline:2px solid #ff5a00;outline-offset:2px}',
'[data-matchter-theme=dark] :is(.mt-pub-picker,.mt-publication-adn .mt-pub-hero,.mt-publication-adn .mt-pub-privacy,.mt-publication-adn .mt-pub-consent,.mt-pub-photo-empty){background:#293f55;color:var(--tx);border-color:var(--line)}',
'[data-matchter-theme=dark] :is(.mt-pub-picker .mt-pub-choice,.mt-publication-adn .mt-pub-section){background:var(--card);border-color:var(--line);color:var(--tx)}',
'[data-matchter-theme=dark] :is(.mt-pub-picker h3,.mt-pub-picker .mt-pub-choice strong,.mt-pub-choice-copy b,.mt-publication-adn .mt-pub-hero h3,.mt-publication-adn .mt-pub-section h3,.mt-publication-adn .mt-pub-section label,.mt-publication-adn .mt-pub-privacy svg,.mt-publication-adn .mt-pub-consent){color:var(--tx)}',
'[data-matchter-theme=dark] :is(.mt-pub-picker p,.mt-pub-choice-copy small,.mt-pub-eyebrow,.mt-publication-adn .mt-pub-hero p,.mt-publication-adn .mt-pub-photo p,.mt-pub-photo-empty small,.mt-publication-adn .mt-pub-photo-heading small){color:var(--mut)}',
'[data-matchter-theme=dark] .mt-publication-adn .mt-pub-section h3{border-color:var(--line)}',
'[data-matchter-theme=dark] .mt-publication-adn .mt-pub-section :is(input:not([type=checkbox]):not([type=file]),select,textarea){background:var(--bg);border-color:var(--line);color:var(--tx)}',
'[data-matchter-theme=dark] .mt-publication-adn .sw-project-target-info{background:#293f55;color:var(--mut)}',
'@media(max-width:360px){.mt-pub-folder{width:62px;height:62px}.mt-pub-picker .mt-pub-choice strong{font-size:15px}.mt-publication-adn .mt-pub-hero h3{font-size:19px}.mt-publication-adn .mt-pub-hero{padding:12px}.mt-publication-adn .mt-pub-section{padding:11px}}'
].join('\n')+'\n');
console.log('MATCHTER_PUBLICATION_FORM_ADN_SOURCE_OK');
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
const html=fs.readFileSync('client/dist/index.html','utf8'),approved=fs.readFileSync('.matchter-functional-source/client/index.html','utf8');
const splash=/<div id="matchter-startup"[^>]*>[\s\S]*?<\/div>(?=\s*<div id="root")/,style=/<style id="matchter-approved-splash">[\s\S]*?<\/style>/;
assert.ok(approved.match(splash)&&approved.match(style));assert.equal(html.match(splash)?.[0],approved.match(splash)[0]);assert.equal(html.match(style)?.[0],approved.match(style)[0]);
console.log('MATCHTER_PUBLICATION_FORM_ADN_BUILD_AND_SPLASH_OK');
