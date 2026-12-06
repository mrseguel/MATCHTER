// Change only the contracted-project detail above the existing dossier.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto');
const root='client/src/features/projects/',file=root+'MyProjects.jsx',cssFile=root+'contractedDetailAdn.css';
function snapshot(dir,result={}){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,ent.name);if(ent.isDirectory())snapshot(p,result);else if(ent.isFile())result[p]=createHash('sha256').update(fs.readFileSync(p)).digest('hex')}return result}
const before={...snapshot('client/src'),...snapshot('server/src')};
assert.ok(!fs.existsSync(cssFile));
const original=fs.readFileSync(file,'utf8'),a=original.indexOf(' <section className="mp-card mp-detail-head">'),b=original.indexOf(' {real&&renderDossier?',a);
assert.ok(a>0&&b>a,'Missing contracted detail anchors');
const previous=original.slice(a,b),peerStart=previous.indexOf('<div className="mp-detail-peer">'),peerEnd=previous.indexOf('{real&&p.demo',peerStart);
assert.ok(peerStart>0&&peerEnd>peerStart);
let portrait=previous.slice(peerStart,peerEnd);
const tail='</b></div></div>';assert.ok(portrait.endsWith(tail));
portrait=portrait.slice(0,-tail.length)+'</b>{p.peerRole&&<small>{p.peerRole}</small>}</div><button type="button" className="mp-adn-chat" aria-label="Abrir conversación" onClick={()=>action("chat")}><MessageCircle size={19}/></button></div>';
const nextStart=previous.indexOf(' {real&&p.next?.target'),nextEnd=previous.indexOf('\n <h3>Información y documentación',nextStart);
assert.ok(nextStart>0&&nextEnd>nextStart);
const next=previous.slice(nextStart,nextEnd).replace('className="mp-card"','className="mp-card mp-adn-next"').replace('<h3>Siguiente paso del proyecto</h3><p className="mut">{p.next.title}</p>','<div className="mp-adn-next-head"><span className="mp-adn-insignia mp-adn-next-icon"><ClipboardCheck size={21}/></span><div><h3>Siguiente paso del proyecto</h3><p className="mut">{p.next.title}</p></div></div>');
const descriptions={contract:'Consulta tu acuerdo y contrato',quotes:'Visitas técnicas y presupuestos',stages:'Seguimiento y recepción de etapas',payments:'Registros y respaldo de tus pagos',mediation:'Resolución de controversias',inspection:'Informes y visitas de inspección',chat:'Comunicación con tu contraparte',close:'Conformidad y finalización del proyecto'};
const nav=previous.slice(previous.indexOf(' {sections.map(')).trim();assert.ok(nav.includes('detail(id)'));
const navigation=nav.replace('<b>{title}</b>','<span className="mp-adn-nav-copy"><b>{title}</b><small>{mpAdnDescriptions[id]}</small></span>');
const newDetail=[
 ' <div className="mp-detail-adn-20261206">',
 ' <section className="mp-card mp-detail-head mp-adn-summary"><div className="mp-adn-heading"><div><small className="mp-adn-eyebrow"><i/> RESUMEN DEL PROYECTO</small><h2>{p.title}</h2><State p={p}/></div><span className="mp-adn-insignia"><ClipboardCheck size={28}/></span></div>',
 portrait,
 ' <div className="mp-summary mp-adn-metrics"><div><small><Wallet size={15}/> Valor acordado</small><b>{clp(p.amount)}</b><small>CLP</small></div><div><small><ClipboardCheck size={15}/> Etapas del proyecto</small><b>{p.stageCount??"—"}</b><small>{p.received==null?"Recepciones por registrar":p.received+" recibidas conforme"}</small></div></div>',
 ' <div className="mp-adn-plan">{!premiumDisplay(p)&&<ShieldCheck size={17}/>}<Plan p={p}/></div>{real&&p.demo&&<small>Seguimiento de prueba · No acredita pagos ni firmas reales.</small>}</section>',
 ' <section className="mp-card mp-adn-progress"><h3>Seguimiento del proyecto</h3>{p.progressBySide&&<ProjectProgressRings values={p.progressBySide}/>}<div className="mp-ringrow">{!p.progressBySide&&<svg viewBox="0 0 108 108" width="100" height="100" role="img" aria-label={"Avance físico: "+(Number.isFinite(p.progress)?p.progress+"%":"Por registrar")}><circle cx="54" cy="54" r="43" fill="none" stroke="#e7edf3" strokeWidth="8"/>{Number.isFinite(p.progress)&&p.progress>0&&<circle cx="54" cy="54" r="43" stroke={p.final?"#168447":"#ff5a00"} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={270*p.progress/100+" 270"} transform="rotate(-90 54 54)"/>}<text x="54" y="58" fontSize="25" textAnchor="middle" fontWeight="750" fill="currentColor">{Number.isFinite(p.progress)?p.progress+"%":"—"}</text><text x="54" y="72" fontSize="9" textAnchor="middle" fill="currentColor">Avance físico</text></svg>}<div>{[[p.formal,"Contrato formalizado"],[p.final,"Ejecución de obra"],[p.final,"Recepción conforme"]].map(([done,label],i)=><span key={label}>{done?<CheckCircle color="#168447" size={19}/>:i===1&&p.formal?<Clock color="var(--mp-navy-ink)" size={19}/>:<Circle color="#b8c6d5" size={19}/>} {label}</span>)}</div></div></section>',
 next,
 ' <section className="mp-card mp-adn-management"><div className="mp-adn-management-head"><h3><FolderOpen size={21}/> Gestiona tu proyecto</h3><small>Toda la información y documentación de tu proyecto.</small></div>',
 navigation,
 ' </section></div>\n'
].join('\n');
const importAnchor="import './compactProjects.css'";assert.equal(original.split(importAnchor).length,2);
const source=original.slice(0,a)+newDetail+original.slice(b);
const out=source.replace(importAnchor,importAnchor+"\nimport './contractedDetailAdn.css'\nconst mpAdnDescriptions="+JSON.stringify(descriptions));
// Preserve the list, navigation logic, original dossier block and all other components exactly.
assert.equal(out.slice(out.indexOf(' return <section className="mp-root">'),out.indexOf(' <div className="mp-detail-adn-20261206">')),original.slice(original.indexOf(' return <section className="mp-root">'),a));
assert.equal(out.slice(out.indexOf(' {real&&renderDossier?')),original.slice(b));
fs.writeFileSync(file,out);
const prefix='#root .real-my-projects .mp-root .mp-detail-adn-20261206';
const rules=[
 [ '', 'display:grid;gap:12px;min-width:0;color:#142e50;--mp-adn-bg:#f5f7fa;--mp-adn-card:#fff;--mp-adn-ink:#142e50;--mp-adn-muted:#5b6785;--mp-adn-line:#e3e8f2' ],
 [' > .mp-card','min-width:0;border:1px solid var(--mp-adn-line);border-radius:15px;padding:13px;gap:12px;background:var(--mp-adn-card);color:var(--mp-adn-ink)'],
 [' > .mp-adn-summary','background:var(--mp-adn-bg);padding:14px;gap:13px'],
 [' .mp-adn-heading','display:flex;align-items:center;gap:12px;min-width:0'],
 [' .mp-adn-heading>div','flex:1;min-width:0;display:grid;gap:7px;overflow-wrap:anywhere'],
 [' .mp-adn-eyebrow','display:flex;align-items:center;gap:5px;font-size:10px;font-weight:650;letter-spacing:.4px;color:var(--mp-adn-muted)'],
 [' .mp-adn-eyebrow i','width:6px;height:6px;flex:none;border-radius:50%;background:#ff5a00'],
 [' .mp-adn-heading h2','font-size:22px;line-height:1.25;color:var(--mp-adn-ink);margin:0;font-weight:750'],
 [' .mp-adn-heading .mp-state','color:var(--mp-adn-ink);font-size:13px'],
 [' .mp-adn-heading .mp-state.complete','color:#168447'],
 [' .mp-adn-insignia','display:grid;place-items:center;width:50px;height:50px;flex:none;border-radius:14px;background:#142e50;color:#fff'],
 [' .mp-adn-summary .mp-detail-peer','border-top:1px solid var(--mp-adn-line);padding-top:13px;gap:10px'],
 [' .mp-adn-summary .mp-detail-peer>div:nth-child(2)','flex:1;min-width:0;color:var(--mp-adn-ink)'],
 [' .mp-adn-summary .mp-detail-peer>div:nth-child(2) small','font-size:11px;color:var(--mp-adn-muted)'],
 [' .mp-adn-summary .mp-detail-portrait','width:48px;height:48px'],
 [' .mp-adn-summary .mp-detail-avatar','width:48px;height:48px'],
 [' .mp-adn-summary button.mp-adn-chat','box-sizing:border-box;width:36px!important;min-width:36px!important;min-height:36px!important;height:36px!important;padding:0!important;margin:0!important;display:grid!important;place-items:center!important;flex:none;background:var(--mp-adn-card)!important;border:1px solid var(--mp-adn-line)!important;color:var(--mp-adn-ink)!important;border-radius:9px!important;box-shadow:none!important'],
 [' .mp-adn-metrics','grid-template-columns:repeat(2,minmax(0,1fr));gap:8px'],
 [' .mp-adn-metrics>div','background:var(--mp-adn-card);color:var(--mp-adn-ink);border-radius:11px;padding:11px;min-width:0;display:grid;gap:3px'],
 [' .mp-adn-metrics>div>small','font-size:11px;color:var(--mp-adn-muted);display:flex;align-items:center;gap:4px;line-height:1.35'],
 [' .mp-adn-metrics>div>small svg','flex:none'],
 [' .mp-adn-metrics b','font-size:19px;line-height:1.3;overflow-wrap:anywhere;color:var(--mp-adn-ink)'],
 [' .mp-adn-plan','display:flex;align-items:center;gap:6px;color:var(--mp-adn-ink)'],
 [' .mp-adn-plan .mp-plan.basic','color:var(--mp-adn-ink)'],
 [' > .mp-adn-progress h3','border-bottom:1px solid var(--mp-adn-line);padding-bottom:10px;color:var(--mp-adn-ink);font-size:16px'],
 [' > .mp-adn-progress .mp-ringrow','gap:15px;padding:3px 0;color:var(--mp-adn-ink)'],
 [' > .mp-adn-progress .mp-ringrow>svg','flex:none;width:100px;height:100px'],
 [' > .mp-adn-progress .mp-ringrow span','font-size:13px'],
 [' > .mp-adn-next','background:var(--mp-adn-bg)'],
 [' .mp-adn-next-head','display:flex;align-items:center;gap:10px'],
 [' .mp-adn-next-head>div','flex:1;min-width:0'],
 [' .mp-adn-next-icon','width:38px;height:38px;border-radius:9px'],
 [' .mp-adn-next-head h3','font-size:15px;color:var(--mp-adn-ink)'],
 [' .mp-adn-next-head p','font-size:12px;color:var(--mp-adn-muted);margin-top:3px'],
 [' > .mp-adn-next>button.mp-primary','background:#142e50!important;color:#fff!important;min-height:44px!important;border:0!important;border-radius:10px!important'],
 [' .mp-adn-management-head','display:grid;gap:6px;padding-bottom:10px;border-bottom:1px solid var(--mp-adn-line)'],
 [' .mp-adn-management-head h3','display:flex;align-items:center;gap:8px;font-size:17px;color:var(--mp-adn-ink)'],
 [' .mp-adn-management-head small','font-size:12px;color:var(--mp-adn-muted)'],
 [' > .mp-adn-management','gap:8px'],
 [' > .mp-adn-management>.mp-section','background:var(--mp-adn-bg);border:0;border-radius:10px;overflow:hidden;min-width:0'],
 [' > .mp-adn-management>.mp-section>button','box-sizing:border-box;display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:9px!important;width:100%!important;min-height:56px!important;padding:12px!important;margin:0!important;background:var(--mp-adn-bg)!important;color:var(--mp-adn-ink)!important;text-align:left!important;border:0!important;border-radius:10px!important;box-shadow:none!important'],
 [' > .mp-adn-management>.mp-section>button>svg','flex:none'],
 [' > .mp-adn-management>.mp-section>button>svg:last-child','color:#8495ab'],
 [' .mp-adn-nav-copy','flex:1;min-width:0;display:grid;gap:3px;overflow-wrap:anywhere'],
 [' .mp-adn-nav-copy b','color:var(--mp-adn-ink);font-size:13px;font-weight:650;line-height:1.35'],
 [' .mp-adn-nav-copy small','color:var(--mp-adn-muted);font-size:11px;font-weight:400;line-height:1.35'],
 [' > .mp-adn-management>.mp-section>.mp-section-detail','background:var(--mp-adn-card);border-color:var(--mp-adn-line)']
];
const css=rules.map(([selector,declarations])=>prefix+selector+'{'+declarations+'}').join('\n')+'\n'+
 '[data-matchter-theme=dark] '+prefix+',#root [data-matchter-theme=dark] .real-my-projects .mp-root .mp-detail-adn-20261206{--mp-adn-bg:#293f55;--mp-adn-card:var(--card,#20354a);--mp-adn-ink:var(--tx,#e9eff8);--mp-adn-muted:var(--mut,#b8c6d5);--mp-adn-line:var(--line,#40536a);color:var(--mp-adn-ink)}\n'+
 '@media(max-width:360px){'+prefix+' > .mp-adn-summary{padding:11px}'+prefix+' .mp-adn-heading h2{font-size:19px}'+prefix+' .mp-adn-metrics b{font-size:17px}}\n';
assert.ok(css.match(/[^{}]+\{/g).filter(x=>!x.trim().startsWith('@media')).every(x=>x.split(',').every(v=>v.includes('.mp-detail-adn-20261206'))),'Unscoped CSS');
fs.writeFileSync(cssFile,css);
const after={...snapshot('client/src'),...snapshot('server/src')};
assert.deepEqual([...new Set([...Object.keys(before),...Object.keys(after)])].filter(p=>before[p]!==after[p]).sort(),[file,cssFile].sort());
console.log('MATCHTER_CONTRACTED_DETAIL_ONLY_SOURCE_OK');
// Test the actual assembled shell and original dossiers, plus the new detail markup.
const testSource=fs.readFileSync('.matchter-functional-source/scripts/smoke-compact-projects-dossier.cjs','utf8');
const testAnchor="assert.ok(list().querySelector('.mp-ringrow'));";
assert.equal(testSource.split(testAnchor).length,2);
const testExtra="const detail=list().querySelector('.mp-detail-adn-20261206');assert.ok(detail);assert.match(detail.querySelector('.mp-adn-summary').textContent,/RESUMEN DEL PROYECTO/);assert.match(detail.querySelector('.mp-adn-metrics').textContent,/Valor acordado/);assert.match(detail.querySelector('.mp-adn-metrics').textContent,/Etapas del proyecto/);assert.ok(detail.querySelector('.mp-adn-chat'));assert.match(detail.querySelector('.mp-adn-progress').textContent,/Seguimiento del proyecto/);assert.match(detail.querySelector('.mp-adn-management').textContent,/Gestiona tu proyecto/);assert.equal(detail.querySelectorAll('.mp-adn-nav-copy small').length,8);assert.equal(detail.querySelector('.mdx-offer'),null);";
const tmp='scripts/.smoke-contracted-detail-only.cjs';
try{fs.writeFileSync(tmp,testSource.replace(testAnchor,testAnchor+testExtra).replace('MATCHTER_COMPACT_PROJECTS_ORIGINAL_DOSSIER_ROUTES_OK','MATCHTER_CONTRACTED_DETAIL_ONLY_ROUTES_OK'));execFileSync(process.execPath,[tmp],{stdio:'inherit'})}finally{fs.rmSync(tmp,{force:true})}
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
const html=fs.readFileSync('client/dist/index.html','utf8'),approved=fs.readFileSync('.matchter-functional-source/client/index.html','utf8');
const splash=/<div id="matchter-startup"[^>]*>[\s\S]*?<\/div>(?=\s*<div id="root")/,style=/<style id="matchter-approved-splash">[\s\S]*?<\/style>/;
assert.ok(approved.match(splash)&&approved.match(style));assert.equal(html.match(splash)?.[0],approved.match(splash)[0]);assert.equal(html.match(style)?.[0],approved.match(style)[0]);
console.log('MATCHTER_CONTRACTED_DETAIL_ONLY_BUILD_AND_SPLASH_OK');
