// Final approved visual correction. No backend changes, no payment or dossier policy changes.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const base='client/src/features/';
function edit(p,f){const name=base+p,s=fs.readFileSync(name,'utf8'),out=f(s);assert.notEqual(s,out,p);fs.writeFileSync(name,out)}
function once(s,a,b){assert.equal(s.split(a).length,2,'Expected unique anchor: '+a.slice(0,140));return s.replace(a,()=>b)}
edit('projects/MyProjects.jsx',s=>{
 const head=s.slice(s.indexOf(' {!p?<>'),s.indexOf(' <div className={\'mp-stats'));
 const a=s.indexOf(' <section className="mp-card mp-detail-head">'),b=s.indexOf(' {real&&renderDossier?',a);
 assert.ok(a>0&&b>a);
 const previous=s.slice(a,b),peerStart=previous.indexOf('<div className="mp-detail-peer">'),peerEnd=previous.indexOf('{real&&p.demo',peerStart);
 assert.ok(peerStart>0&&peerEnd>peerStart);
 let portrait=previous.slice(peerStart,peerEnd);
 portrait=portrait.replace('</div></div>','</div></div>'); // Preserve original authenticated photo and fallback.
 // Insert the chat action after the peer name, within the same row.
 const tail='</b></div></div>';assert.ok(portrait.endsWith(tail));portrait=portrait.slice(0,-tail.length)+'</b>{p.peerRole&&<small>{p.peerRole}</small>}</div><button type="button" className="mp-adn-chat" aria-label="Abrir conversación" onClick={()=>action("chat")}><MessageCircle size={19}/></button></div>';
 const nextStart=previous.indexOf(' {real&&p.next?.target'),nextEnd=previous.indexOf('\n <h3>Información y documentación',nextStart);
 assert.ok(nextStart>0&&nextEnd>nextStart);
 const next=previous.slice(nextStart,nextEnd).replace('className="mp-card"','className="mp-card mp-adn-next"');
 const nav=previous.slice(previous.indexOf(' {sections.map('));
 assert.ok(nav.includes('detail(id)'));
 const descriptions={contract:'Consulta el acuerdo y el contrato',quotes:'Visitas técnicas y cotizaciones',stages:'Seguimiento y recepción de etapas',payments:'Registros y comprobantes',mediation:'Resolución y respaldo',inspection:'Informes y visitas de inspección',chat:'Conversación del proyecto',close:'Recepción y cierre del proyecto'};
 const navigation=nav.replace('<b>{title}</b>','<span className="mp-adn-nav-copy"><b>{title}</b><small>{mpSectionDescriptions[id]}</small></span>');
 const newDetail=[
 ' <section className="mp-card mp-detail-head mp-adn-summary"><div className="mp-adn-heading"><div><small className="mp-adn-eyebrow">RESUMEN DEL PROYECTO</small><h2>{p.title}</h2><State p={p}/></div><span className="mp-adn-icon"><ClipboardListIcon size={27}/></span></div>',
 portrait,
 ' <div className="mp-summary mp-adn-metrics"><div><small>Valor acordado</small><b>{clp(p.amount)}</b><small>CLP</small></div><div><small>Etapas del proyecto</small><b>{p.stageCount||"—"}</b><small>{p.received==null?"Recepciones por registrar":p.received+" recibidas conforme"}</small></div></div>',
 ' <div className="mp-adn-plan"><ShieldCheck size={17}/><Plan p={p}/></div>{real&&p.demo&&<small>Seguimiento de prueba · No acredita pagos ni firmas reales.</small>}</section>',
 ' <section className="mp-card mp-adn-progress"><h3>Seguimiento del proyecto</h3>{p.progressBySide&&<ProjectProgressRings values={p.progressBySide}/>}<div className="mp-ringrow">{!p.progressBySide&&<svg viewBox="0 0 108 108" width="94" height="94" aria-label="Avance físico"><circle cx="54" cy="54" r="43" fill="none" stroke="#e7edf3" strokeWidth="8"/>{Number.isFinite(p.progress)&&p.progress>0&&<circle cx="54" cy="54" r="43" stroke={p.final?"#168447":"#ff5a00"} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={270*p.progress/100+" 270"} transform="rotate(-90 54 54)"/>}<text x="54" y="61" fontSize="25" textAnchor="middle" fontWeight="750" fill="currentColor">{p.progress==null?"—":p.progress+"%"}</text></svg>}<div>{[[p.formal,"Contrato formalizado"],[p.final,"Ejecución de obra"],[p.final,"Recepción conforme"]].map(([done,label],i)=><span key={label}>{done?<CheckCircle color="#168447" size={18}/>:i===1&&p.formal?<Clock color="var(--mp-navy-ink)" size={18}/>:<Circle color="#b8c6d5" size={18}/>} {label}</span>)}</div></div></section>',
 next,
 ' <section className="mp-card mp-adn-management"><h3>Gestiona tu proyecto</h3>',
 navigation.trim(),
 ' </section>\n'
 ].join('\n');
 const dossier=s.slice(b,s.indexOf('\n <button className="btn out" onClick={()=>action(\'chat\')}',b));assert.ok(dossier.includes('renderDossier(p)'));
 s=s.slice(0,a)+newDetail+s.slice(b);
 // The peer chat shortcut and the approved conversation section are the same action; remove redundant bottom shortcut.
 s=once(s,' <button className="btn out" onClick={()=>action(\'chat\')}><MessageCircle size={18}/> Consultar conversación</button>\n','');
 s=once(s,"import './compactProjects.css'","import './compactProjects.css'\nimport {ClipboardList as ClipboardListIcon} from 'lucide-react'\nimport './projectVisualCorrection.css'\nconst mpSectionDescriptions="+JSON.stringify(descriptions));
 // Singular grammar; do not alter original header or counters/filter.
 s=once(s,"p.received+' de '+p.stageCount+' etapas'","p.received+' de '+p.stageCount+(p.stageCount===1?' etapa':' etapas')");
 s=once(s,"p.stageCount+' etapas'","p.stageCount+(p.stageCount===1?' etapa':' etapas')");
 assert.ok(s.includes(head),'Original header changed');assert.ok(s.includes(dossier),'Dossier block changed');
 return s;
});
edit('auth/PublicSwipeProjects.jsx',s=>{
 s=once(s,'ProjectSummary({project:p,client,role})','ProjectSummary({project:p,client,role,publication=null})');
 const hero='<section className="mt-detail-hero"><FolderOpen size={30} strokeWidth={1.7}/><div><small>ANTECEDENTES DEL PROYECTO</small><h2>{p.title}</h2><p><MapPin size={15}/> {p.zone}</p></div></section>';
 const replacement='<section className={"mt-detail-hero"+(publication?" mp-adn-public-hero":"")}>{publication?<><div className="mp-adn-public-top"><div className="mp-adn-public-copy"><small>ANTECEDENTES DEL PROYECTO</small><h2>{p.title}</h2><p><MapPin size={15}/> {p.zone}</p></div><span className="mp-adn-public-folder"><FolderOpen size={31} strokeWidth={1.8}/></span></div>{publication.published?<div className="mp-adn-public-status"><small>Proyecto disponible para explorar en</small><StaticSwipeBrand/></div>:<small>Retirado de Swipe</small>}</>:<><FolderOpen size={30} strokeWidth={1.7}/><div><small>ANTECEDENTES DEL PROYECTO</small><h2>{p.title}</h2><p><MapPin size={15}/> {p.zone}</p></div></>}</section>';
 s=once(s,hero,replacement);
 s=once(s,'<ProjectSummary client={client} role={role} project={project}/>','<ProjectSummary client={client} role={role} project={project} publication={owner?publication:null}/>');
 s=once(s,'<div className="mp-owned-status"><small>Proyecto disponible para explorar en</small><StaticSwipeBrand/></div>','');
 // Keep description, area, timeline, photo, target, and original publication actions.
 return s;
});
const protectedFiles=['auth/ProjectDossierPanel.jsx','auth/DossierOfferCards.jsx','auth/dossierDownloadPolicy.js','auth/dossierOffer.css','auth/DossierPermanentAccess.jsx'].map(p=>[p,fs.readFileSync(base+p,'utf8')]);
edit('auth/dossierCheckout.css',s=>{
 s=once(s,'background:#e88821;border:1px solid #e88821;color:#13202d;font:inherit;font-weight:650;cursor:pointer','background:#ff5a00;border:1px solid #ff5a00;color:#fff;font:inherit;font-weight:650;cursor:pointer');
 s=once(s,'background:#ed982f;border-color:#ed982f;color:#13202d','background:#e64f00;border-color:#e64f00;color:#fff');
 return s+'\n#root .mt-functional-shell .mai-card .real-my-projects .mp-root .mdx-offer button.mdx-stage-acquire,#root .mt-functional-shell .mdx-offer button.mdx-stage-acquire,#root .mdx-offer button.mdx-stage-acquire{background:#ff5a00!important;border-color:#ff5a00!important;color:#fff!important}\n#root .mdx-offer button.mdx-stage-acquire:not(:disabled):hover{background:#e64f00!important;border-color:#e64f00!important;color:#fff!important}\n';
});
for(const [p,before] of protectedFiles)assert.equal(fs.readFileSync(base+p,'utf8'),before,p);
fs.writeFileSync(base+'projects/projectVisualCorrection.css',[
'/* Explicitly override the legacy authenticated-shell button rule, including hover, focus and dark mode. */',
'#root .mp-compact-card,#root .mt-functional-shell .mai-card .real-my-projects .mp-root button.mp-compact-card,#root .mt-functional-shell .mai-card button.mp-compact-card,#root .mt-functional-shell .mp-compact-card{background:#fff!important;color:#142e50!important;border:1px solid #dfe5ed!important;border-radius:13px!important;box-shadow:none!important;text-align:left!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:9px!important;padding:12px!important;min-height:76px!important;width:100%!important;min-width:0!important;font:inherit!important}',
'#root .mt-functional-shell .mai-card .real-my-projects .mp-root button.mp-compact-card:hover,#root .mt-functional-shell .mai-card button.mp-compact-card:hover,#root .mp-compact-card:hover{background:#f5f7fa!important;color:#142e50!important}',
'#root .mp-compact-card .mp-compact-copy strong{color:#142e50!important;font-weight:700;font-size:13px}',
'#root .mp-compact-card .mp-compact-copy small{color:#5b6785!important;font-weight:400;font-size:11px}',
'#root .mp-compact-card .mp-compact-status small{color:#8495ab!important;font-weight:400;font-size:10px}',
'#root .mp-compact-card .mp-compact-status b{color:#142e50!important;font-size:11px}',
'#root .mp-compact-card.mp-compact-finished .mp-compact-status b{color:#168447!important}',
'#root .mp-compact-swipe-brand b{color:#142e50!important;font-size:16px!important;font-weight:800!important}',
'#root .mp-compact-swipe-brand svg rect:first-child{fill:#ffad66!important;stroke:none!important;animation:none!important}',
'#root .mp-compact-swipe-brand svg rect:last-child{fill:#ff5a00!important;stroke:none!important;animation:none!important}',
'#root .mp-root .mp-stats>button.mp-stat-total{background:#142e50!important;color:#fff!important}',
'#root .mp-root .mp-stats>button:not(.mp-stat-total){background:#f5f7fa!important;border:1px solid #e3e8f2!important;color:#142e50!important}',
'#root .mp-root .mp-stats>button.mp-stat-swipe b{color:#ed7925!important}',
'#root .mp-root .mp-stats>button.mp-stat-running b{color:#142e50!important}',
'#root .mp-root .mp-stats>button.mp-stat-finished b{color:#168447!important}',
'#root .mp-root .mp-filter button{background:transparent!important;color:#142e50!important}',
'#root .mp-root .mp-filter button.active{background:#fff!important;color:#142e50!important;box-shadow:0 1px 4px #00000016!important}',
'#root .mp-adn-public-hero{display:grid;gap:13px;background:#f5f7fa;border:1px solid #e3e8f2;border-radius:15px;padding:14px;color:#142e50}',
'.mp-adn-public-top,.mp-adn-heading{display:flex;align-items:center;gap:12px;min-width:0}',
'.mp-adn-public-copy,.mp-adn-heading>div{flex:1;min-width:0;display:grid;gap:7px;overflow-wrap:anywhere}',
'#root .mp-adn-public-copy h2,#root .mp-adn-heading h2{font-size:22px;line-height:1.25;color:#142e50;margin:0;font-weight:750}',
'#root .mp-adn-public-copy>small,#root .mp-adn-eyebrow{font-size:10px;color:#5b6785;letter-spacing:.5px;font-weight:650}',
'.mp-adn-public-folder{width:55px;height:55px;border-radius:13px;background:#fff0e6;color:#ed7925;display:grid;place-items:center;flex:none}',
'.mp-adn-public-status{display:flex;align-items:center;justify-content:space-between;gap:9px;min-width:0}',
'#root .mp-adn-public-status>small{color:#8495ab;font-size:11px;line-height:1.35;letter-spacing:0;font-weight:400}',
'.mp-adn-public-status .mp-compact-swipe-brand{flex:none}',
'#root .mp-adn-summary{background:#f5f7fa;border:1px solid #e3e8f2;border-radius:16px;padding:14px;gap:13px;color:#142e50}',
'.mp-adn-icon{width:48px;height:48px;display:grid;place-items:center;border-radius:12px;background:#142e50;color:#fff;flex:none}',
'#root .mp-adn-heading .mp-state{color:#142e50;font-size:13px}',
'#root .mp-adn-heading .mp-state.complete{color:#168447}',
'#root .mp-adn-summary .mp-detail-peer{border-top:1px solid #e3e8f2;padding-top:13px}',
'.mp-adn-summary .mp-detail-peer>div:nth-child(2){flex:1;min-width:0}',
'#root .mp-adn-summary .mp-detail-portrait,#root .mp-adn-summary .mp-detail-avatar{width:47px;height:47px}',
'#root .mp-adn-summary button.mp-adn-chat{width:34px!important;height:34px!important;min-width:34px!important;min-height:34px!important;border:1px solid #e3e8f2!important;border-radius:9px!important;background:#fff!important;color:#142e50!important;padding:0!important;display:grid!important;place-items:center!important;flex:none}',
'#root .mp-adn-metrics>div{background:#fff;border-radius:11px;padding:11px;min-width:0}',
'#root .mp-adn-metrics b{font-size:19px;overflow-wrap:anywhere;color:#142e50}',
'.mp-adn-plan{display:flex;align-items:center;gap:7px;color:#142e50}',
'#root .mp-adn-progress,#root .mp-adn-management,#root .mp-adn-next{background:#fff;border:1px solid #e3e8f2;border-radius:13px;padding:13px;gap:11px;color:#142e50}',
'#root .mp-adn-progress h3,#root .mp-adn-management h3,#root .mp-adn-next h3{font-size:16px;font-weight:700;color:#142e50}',
'#root .mp-adn-progress .mp-ringrow{gap:15px;padding:3px 0;color:#142e50}',
'#root .mp-adn-progress .mp-ringrow>svg{flex:none}',
'#root .mp-adn-management .mp-section{border:0;background:#f5f7fa;border-radius:10px;overflow:hidden}',
'#root .mt-functional-shell .mp-adn-management .mp-section>button,#root .mp-adn-management .mp-section>button{background:#f5f7fa!important;color:#142e50!important;border:0!important;border-radius:10px!important;box-shadow:none!important;display:flex!important;text-align:left!important;align-items:center!important;gap:9px!important;width:100%!important;padding:12px!important}',
'.mp-adn-nav-copy{flex:1;min-width:0;display:grid;gap:3px}',
'#root .mp-adn-nav-copy b{font-size:13px;font-weight:650;color:#142e50}',
'#root .mp-adn-nav-copy small{font-size:11px;color:#5b6785;font-weight:400}',
'#root .mp-adn-management .mp-section-detail{background:#fff}',
'[data-matchter-theme=dark] #root .mp-compact-card,#root [data-matchter-theme=dark] .mp-compact-card,[data-matchter-theme=dark] #root .mt-functional-shell .mai-card .real-my-projects .mp-root button.mp-compact-card,[data-matchter-theme=dark] #root .mt-functional-shell .mai-card button.mp-compact-card,#root .mt-functional-shell[data-matchter-theme=dark] .mai-card .real-my-projects .mp-root button.mp-compact-card{background:var(--card,#20354a)!important;border-color:var(--line,#40536a)!important;color:var(--tx,#e9eff8)!important}',
'[data-matchter-theme=dark] #root .mp-compact-card .mp-compact-copy strong,[data-matchter-theme=dark] #root .mp-compact-card .mp-compact-status b,[data-matchter-theme=dark] #root .mp-compact-swipe-brand b{color:var(--tx,#e9eff8)!important}',
'[data-matchter-theme=dark] #root .mp-compact-card.mp-compact-finished .mp-compact-status b{color:#71d99c!important}',
'[data-matchter-theme=dark] #root .mp-compact-card .mp-compact-copy small,[data-matchter-theme=dark] #root .mp-compact-card .mp-compact-status small{color:var(--mut,#b8c6d5)!important}',
'[data-matchter-theme=dark] #root .mp-root .mp-stats>button:not(.mp-stat-total){background:var(--card)!important;border-color:var(--line)!important;color:var(--tx)!important}',
'[data-matchter-theme=dark] #root .mp-root .mp-stats>button.mp-stat-running b{color:#a6c7ef!important}',
'[data-matchter-theme=dark] #root .mp-root .mp-filter button{color:var(--tx)!important}',
'[data-matchter-theme=dark] #root .mp-root .mp-filter button.active{background:var(--soft)!important}',
'[data-matchter-theme=dark] #root :is(.mp-adn-summary,.mp-adn-public-hero,.mp-adn-progress,.mp-adn-management,.mp-adn-next){background:var(--card)!important;border-color:var(--line)!important;color:var(--tx)!important}',
'[data-matchter-theme=dark] #root :is(.mp-adn-heading h2,.mp-adn-heading .mp-state,.mp-adn-public-copy h2,.mp-adn-progress h3,.mp-adn-management h3,.mp-adn-next h3,.mp-adn-metrics b,.mp-adn-progress .mp-ringrow,.mp-adn-nav-copy b){color:var(--tx)!important}',
'[data-matchter-theme=dark] #root .mp-adn-heading .mp-state.complete{color:#71d99c!important}',
'[data-matchter-theme=dark] #root :is(.mp-adn-eyebrow,.mp-adn-public-copy>small,.mp-adn-public-status>small,.mp-adn-nav-copy small){color:var(--mut)!important}',
'[data-matchter-theme=dark] #root :is(.mp-adn-metrics>div,.mp-adn-management .mp-section,.mp-adn-management .mp-section-detail),[data-matchter-theme=dark] #root .mt-functional-shell .mp-adn-management .mp-section>button{background:var(--soft)!important;color:var(--tx)!important}',
'@media(max-width:360px){#root .mt-functional-shell .mai-card .real-my-projects .mp-root button.mp-compact-card,#root .mt-functional-shell .mai-card button.mp-compact-card{padding:9px!important;gap:6px!important}#root .mp-compact-card .mp-compact-copy strong{font-size:12px}#root .mp-compact-card .mp-compact-status small{font-size:9px}#root .mp-adn-summary,#root .mp-adn-public-hero{padding:11px}#root .mp-adn-heading h2,#root .mp-adn-public-copy h2{font-size:19px}}'
].join('\n')+'\n');
// The AuthLanding stylesheet loads after the profile chunk. Legacy defaults must not target
// these dedicated controls. Keep the final project style rules in that last stylesheet too.
edit('auth/authIntegration.css',css=>{
 const before=css;
 css=css.replace(/\.mai-card button(?=\s*\{)/g,'.mai-card button:not(.mp-compact-card):not(.mp-adn-chat):not(.mp-stat-total):not(.mp-stat-swipe):not(.mp-stat-running):not(.mp-stat-finished):not(.mdx-stage-acquire)');
 assert.notEqual(css,before,'Legacy button selector not found');
 return css+'\n'+fs.readFileSync(base+'projects/projectVisualCorrection.css','utf8')+'\n#root .mt-functional-shell .mai-card .real-my-projects .mp-root .mdx-offer button.mdx-stage-acquire{background:#ff5a00!important;color:#fff!important;border-color:#ff5a00!important}\n';
});
console.log('MATCHTER_PROJECT_VISUAL_CORRECTION_SOURCE_OK');
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
const html=fs.readFileSync('client/dist/index.html','utf8'),approved=fs.readFileSync('.matchter-functional-source/client/index.html','utf8');
const splash=/<div id="matchter-startup"[^>]*>[\s\S]*?<\/div>(?=\s*<div id="root")/,style=/<style id="matchter-approved-splash">[\s\S]*?<\/style>/;
assert.ok(approved.match(splash)&&approved.match(style));assert.equal(html.match(splash)?.[0],approved.match(splash)[0]);assert.equal(html.match(style)?.[0],approved.match(style)[0]);
console.log('MATCHTER_PROJECT_VISUAL_CORRECTION_BUILD_AND_SPLASH_OK');
