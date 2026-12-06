// Compact the shared project list without changing its original header, filtering, or contract detail.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
function edit(p,f){const s=fs.readFileSync(p,'utf8'),out=f(s);assert.notEqual(s,out,p);fs.writeFileSync(p,out)}
function once(s,a,b){assert.equal(s.split(a).length,2,'Expected unique anchor: '+a.slice(0,140));return s.replace(a,()=>b)}
const base='client/src/features/';
edit(base+'projects/MyProjects.jsx',s=>{
 const original=s,head=s.slice(s.indexOf(' {!p?<>'),s.indexOf(' <div className={\'mp-stats'));
 const detailStart=s.indexOf(' </>:<>'),detail=s.slice(detailStart);assert.ok(head.length&&detailStart>0);
 s=once(s,"import './myProjects.css'","import './myProjects.css'\nimport './compactProjects.css'");
 s=once(s,"className={key==='Todos'?'mp-stat-total':''}","className={key==='Todos'?'mp-stat-total':key==='Swipe'?'mp-stat-swipe':key==='En ejecución'?'mp-stat-running':'mp-stat-finished'}");
 const a=s.indexOf(' {list.map(({kind,project:x,key})'),b=s.indexOf('\n {publicationActiveId',a);assert.ok(a>0&&b>a);
 const existing=s.slice(a,b);const pub=existing.slice(existing.indexOf('<SwipePublicationCard'),existing.indexOf('/>:<article')+2);
 assert.ok(pub.includes('onPublicationOpen')&&pub.includes('onPublicationUse'));
 s=s.slice(0,a)+' {list.map(({kind,project:x,key})=>kind===\'swipe\'?'+pub.replace('showSwipeLabel={filter===\'Todos\'}','showSwipeLabel={true}')+':<CompactContractProject key={key} project={x} peer={peer} onOpen={()=>open(x.id)}/>)}'+s.slice(b);
 // The context-only shortcut belongs to the Swipe selector and no longer clutters the list.
 const shortcutStart=s.indexOf(' {publicationActiveId&&publicProjects?.some('),shortcutEnd=s.indexOf('\n {real&&hasMore',shortcutStart);
 assert.ok(shortcutStart>=0&&shortcutEnd>shortcutStart);s=s.slice(0,shortcutStart)+s.slice(shortcutEnd);
 assert.ok(s.includes(head),'Approved original header changed');assert.equal(s.slice(s.indexOf(' </>:<>')),detail,'Contract detail changed');
 return s+'\n'+[
 "function compactDate(v){return v&&Number.isFinite(Date.parse(v))?new Date(v).toLocaleDateString('es-CL',{day:'2-digit',month:'short',year:'numeric',timeZone:'America/Santiago'}):''}",
 "function CompactContractProject({project:p,peer,onOpen}){const finished=p.final===true,Icon=finished?CheckCircle:HardHat,completed=finished?compactDate(p.completedAt):'',hasStages=Number.isInteger(p.stageCount)&&p.stageCount>0;",
 " return <button type=\"button\" className={'mp-compact-card mp-compact-contract '+(finished?'mp-compact-finished':'mp-compact-running')} data-project-id={p.id} onClick={onOpen} aria-label={'Abrir proyecto '+p.title}><span className=\"mp-compact-icon\"><Icon size={23} strokeWidth={1.8}/></span><span className=\"mp-compact-copy\"><strong>{p.title}</strong><small>{p.person||peer}</small><small>{finished?(completed?'Finalizado el '+completed:'Recepción conforme'):clp(p.amount)+(hasStages?' · '+p.stageCount+' etapas':'')}</small></span><span className=\"mp-compact-status\"><b>{finished?'Finalizado':p.state}</b><small>{finished?'Recepción conforme':p.received!=null&&hasStages?p.received+' de '+p.stageCount+' etapas':''}</small></span><ChevronRight size={16} className=\"mp-compact-chevron\"/></button>",
 "}"
 ].join('\n')+'\n';
});
edit(base+'projects/SwipePublicationCard.jsx',s=>{
 const a=s.indexOf('export function SwipePublicationCard(');assert.ok(a>0);
 // All publication lists use the same compact card. No animated logo or nested buttons.
 return "import React from 'react'\nimport {FolderOpen,ChevronRight} from 'lucide-react'\nimport './myProjects.css'\nimport './compactProjects.css'\n"+[
 "export function StaticSwipeBrand(){return <span className=\"mp-compact-swipe-brand\"><b>Swipe</b><svg viewBox=\"0 0 35 32\" width=\"27\" height=\"27\" aria-hidden=\"true\"><rect x=\"4\" y=\"4\" width=\"17\" height=\"24\" rx=\"3.5\" transform=\"rotate(-12 12 16)\" fill=\"#ffad66\"/><rect x=\"14\" y=\"4\" width=\"17\" height=\"24\" rx=\"3.5\" transform=\"rotate(9 22 16)\" fill=\"#ff5a00\"/></svg></span>}",
 "export function SwipePublicationCard({publication:x,busy=false,onOpen}){const v=x.details||{},created=x.createdAt&&Number.isFinite(Date.parse(x.createdAt))?new Date(x.createdAt).toLocaleDateString('es-CL',{day:'2-digit',month:'short',year:'numeric',timeZone:'America/Santiago'}):'';",
 " return <button type=\"button\" className=\"mp-compact-card mp-compact-publication\" data-publication-id={x.id} disabled={busy} onClick={()=>onOpen(x.id,'view')} aria-label={'Abrir proyecto '+v.projectTitle}><span className=\"mp-compact-icon\"><FolderOpen size={23} strokeWidth={1.8}/></span><span className=\"mp-compact-copy\"><strong>{v.projectTitle}</strong><small>{[v.location,created].filter(Boolean).join(' · ')}</small></span><span className=\"mp-compact-status mp-compact-public-status\">{x.published?<><small>Proyecto disponible para explorar en</small><StaticSwipeBrand/></>:<small>Retirado de Swipe</small>}</span><ChevronRight size={16} className=\"mp-compact-chevron\"/></button>",
 "}"
 ].join('\n')+'\n';
});
edit(base+'auth/PublicSwipeProjects.jsx',s=>{
 s=once(s,"import {SwipePublicationCard} from '../projects/SwipePublicationCard.jsx'","import {SwipePublicationCard,StaticSwipeBrand} from '../projects/SwipePublicationCard.jsx'");
 s=once(s,"owner=false,onBack,onEdit,footer,distance})","owner=false,onBack,onEdit,onUse,onClose,busy=false,error='',publication=null,footer,distance})");
 const old='{owner&&onEdit&&<button type="button" className="sw-project-navy mt-detail-edit" onClick={onEdit}><Pencil size={17}/> Modificar mi proyecto</button>}';
 s=once(s,old,'{owner&&<OwnerPublicationActions publication={publication} onEdit={onEdit} onUse={onUse} onClose={onClose} busy={busy} error={error}/>}');
 s=once(s,"mode,busy,error,onBack,onEdit,onSubmit,entryPicker=null})","mode,busy,error,onBack,onEdit,onSubmit,onUse,onClose,entryPicker=null})");
 s=once(s,"owner={role==='Cliente'&&publication.published===true} onBack={onBack} onEdit={publication.published?()=>onEdit(publication.id):undefined}","owner={role==='Cliente'} publication={publication} busy={busy} error={error} onBack={onBack} onEdit={publication.published?()=>onEdit(publication.id):undefined} onUse={onUse} onClose={onClose}");
 s=once(s,'publication={current} mode={mode} busy={busy} error={error} entryPicker=','publication={current} mode={mode} busy={busy} error={error} onUse={onUse} onClose={onClose} entryPicker=');
 return s+'\n'+[
 "function OwnerPublicationActions({publication:p,onEdit,onUse,onClose,busy,error}){const [confirm,setConfirm]=useState(false);if(!p)return onEdit?<button type=\"button\" className=\"sw-project-navy mt-detail-edit\" onClick={onEdit}><Pencil size={17}/> Modificar mi proyecto</button>:null;",
 " return <section className=\"mp-owned-actions\" aria-label=\"Gestionar publicación\">{p.published?<><div className=\"mp-owned-status\"><small>Proyecto disponible para explorar en</small><StaticSwipeBrand/></div>{onUse&&<button type=\"button\" className=\"sw-project-navy mp-owned-explore\" disabled={busy} onClick={()=>onUse(p.id)}>Explorar con este proyecto en Swipe <ChevronRight size={16}/></button>}{onEdit&&<button type=\"button\" className=\"sw-project-orange mp-owned-edit\" disabled={busy} onClick={onEdit}><Pencil size={17}/> Modificar proyecto</button>}{onClose&&<button type=\"button\" className=\"mp-owned-withdraw\" disabled={busy} onClick={()=>setConfirm(true)}>Retirar de Swipe</button>}{confirm&&<div className=\"mp-owned-confirm\" role=\"group\" aria-label=\"Confirmar retiro\"><b>¿Retirar este proyecto de Swipe?</b><p>Dejará de estar disponible para nuevos prestadores. Se conservarán los antecedentes existentes.</p><div><button type=\"button\" disabled={busy} onClick={()=>setConfirm(false)}>Cancelar</button><button type=\"button\" disabled={busy} onClick={async()=>{if(await onClose(p.id))setConfirm(false)}}>Confirmar retiro</button></div></div>}</>:<small>Retirado de Swipe</small>}{error&&<p role=\"alert\">{error}</p>}</section>",
 "}"
 ].join('\n')+'\n';
});
edit(base+'auth/RealMyProjects.jsx',s=>once(s,'publication={currentPublication} busy={publications.busy} error={publications.error} onBack=','publication={currentPublication} busy={publications.busy} error={publications.error} onUse={publications.use} onClose={publications.close} onBack='));
const shell=fs.readFileSync(base+'auth/ProfileSwitch.jsx','utf8');
assert.equal((shell.match(/<RealMyProjects\b/g)||[]).length,1);assert.ok(shell.includes("onProjects={()=>goPrimary('projects')}")&&shell.includes("proyectos:myProjectsEnabled?()=>goPrimary('projects')"));
fs.writeFileSync(base+'projects/compactProjects.css',[
'.mp-root .mp-stats>button.mp-stat-swipe b{color:#ed7925}',
'.mp-root .mp-stats>button.mp-stat-running b{color:#142e50}',
'.mp-root .mp-stats>button.mp-stat-finished b{color:#168447}',
'.mp-root .mp-stats>button.mp-stat-total{background:#142e50;color:#fff}',
'.mp-root .mp-stats>button.mp-stat-total small{color:#fff}',
'.mp-compact-card{box-sizing:border-box;width:100%;min-width:0;min-height:76px;display:flex;align-items:center;gap:9px;padding:12px;border:1px solid #dfe5ed;border-radius:13px;background:#fff;color:#142e50;text-align:left;font:inherit;cursor:pointer;box-shadow:none}',
'.mp-compact-card:focus-visible{outline:2px solid #ff5a00;outline-offset:2px}',
'.mp-compact-card:disabled{opacity:.6;cursor:default}',
'.mp-compact-card .mp-compact-icon{width:40px;height:40px;display:grid;place-items:center;flex:none;border-radius:10px;background:#eaf0f5;color:#142e50}',
'.mp-compact-publication .mp-compact-icon{background:#fff0e6;color:#ed7925}',
'.mp-compact-finished .mp-compact-icon{background:#eaf6ef;color:#168447}',
'.mp-compact-copy{flex:1;display:grid;gap:4px;min-width:0;overflow-wrap:anywhere}',
'.mp-compact-copy strong{font-size:13px;font-weight:700;line-height:1.3;color:#142e50}',
'.mp-compact-card .mp-compact-copy small{font-size:11px;line-height:1.35;color:#5b6785}',
'.mp-compact-status{display:grid;justify-items:end;gap:3px;text-align:right;flex:0 1 auto;max-width:37%;min-width:0;overflow-wrap:anywhere}',
'.mp-compact-status b{font-size:11px;font-weight:700;color:#142e50}',
'.mp-compact-card .mp-compact-status small{font-size:10px;line-height:1.3;color:#8495ab}',
'.mp-compact-finished .mp-compact-status b{color:#168447}',
'.mp-compact-public-status{width:105px}',
'.mp-compact-swipe-brand{display:inline-flex;align-items:center;gap:3px;white-space:nowrap;color:#142e50}',
'.mp-compact-card .mp-compact-swipe-brand b,.mp-owned-status .mp-compact-swipe-brand b{font:800 16px/1 system-ui;color:#142e50;letter-spacing:-.4px}',
'.mp-compact-swipe-brand svg,.mp-compact-chevron{flex:none}',
'.mp-compact-chevron{color:#8495ab}',
'.mp-owned-actions{display:grid;gap:10px;margin-top:14px;color:var(--tx,#142e50)}',
'.mp-owned-status{display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--card,#fff);border:1px solid var(--line,#e3e8f2);border-radius:11px;padding:10px}',
'.mp-owned-status small{font-size:11px;color:var(--mut,#5b6785)}',
'.mt-functional-shell .mp-owned-actions button.mp-owned-explore{background:#142e50;color:#fff;min-height:44px}',
'.mt-functional-shell .mp-owned-actions button.mp-owned-edit{background:#ff5a00;color:#fff;min-height:44px}',
'.mp-owned-actions .mp-owned-withdraw{border:0;border-radius:10px;background:#eef2f6;color:#5b6785;min-height:42px;padding:10px;font:650 13px system-ui}',
'.mp-owned-confirm{display:grid;gap:9px;border:1px solid var(--line,#e3e8f2);border-radius:12px;padding:12px;font-size:13px;background:var(--card,#fff)}',
'.mp-owned-confirm p{color:var(--mut,#5b6785);margin:0}',
'.mp-owned-confirm>div{display:flex;gap:8px;flex-wrap:wrap}',
'.mp-owned-confirm button{flex:1;min-height:38px;border:0;border-radius:9px;padding:9px;background:#eef2f6;color:#142e50;font:650 12px system-ui}',
'.mp-owned-confirm button:last-child{background:#142e50;color:#fff}',
'[data-matchter-theme=dark] .mp-compact-card{background:var(--card);border-color:var(--line);color:var(--tx)}',
'[data-matchter-theme=dark] :is(.mp-compact-copy strong,.mp-compact-status b,.mp-compact-card .mp-compact-swipe-brand b,.mp-owned-status .mp-compact-swipe-brand b){color:var(--tx)}',
'[data-matchter-theme=dark] .mp-compact-card .mp-compact-copy small,[data-matchter-theme=dark] .mp-compact-card .mp-compact-status small{color:var(--mut)}',
'[data-matchter-theme=dark] .mp-compact-finished .mp-compact-status b,[data-matchter-theme=dark] .mp-root .mp-stats>button.mp-stat-finished b{color:#71d99c}',
'[data-matchter-theme=dark] .mp-root .mp-stats>button.mp-stat-running b{color:#a6c7ef}',
'[data-matchter-theme=dark] .mp-root .mp-stats>button.mp-stat-swipe b{color:#ff9b48}',
'[data-matchter-theme=dark] .mp-owned-actions .mp-owned-withdraw{background:var(--card);color:var(--tx)}',
'@media(max-width:360px){.mp-compact-card{padding:9px;gap:6px}.mp-compact-card .mp-compact-icon{width:33px;height:33px}.mp-compact-public-status{width:89px}.mp-compact-card .mp-compact-copy strong{font-size:12px}.mp-compact-card .mp-compact-status small{font-size:9px}.mp-compact-card .mp-compact-chevron{width:13px}}'
].join('\n')+'\n');
// Isolate color declarations to the project-list cards, never to shared buttons or other screens.
const colors=[
 '#root .real-my-projects .mp-root button.mp-compact-card{background:#fff!important;border-color:#dfe5ed!important;color:#142e50!important}',
 '#root .real-my-projects .mp-root button.mp-compact-card .mp-compact-copy strong{color:#142e50!important}',
 '#root .real-my-projects .mp-root button.mp-compact-card .mp-compact-copy small{color:#5b6785!important}',
 '#root .real-my-projects .mp-root button.mp-compact-card .mp-compact-status small,#root .real-my-projects .mp-root button.mp-compact-card .mp-compact-chevron{color:#8495ab!important}',
 '#root .real-my-projects .mp-root button.mp-compact-card .mp-compact-status b,#root .real-my-projects .mp-root button.mp-compact-card .mp-compact-swipe-brand b{color:#142e50!important}',
 '#root .real-my-projects .mp-root button.mp-compact-card.mp-compact-finished .mp-compact-status b{color:#168447!important}',
 '#root .real-my-projects .mp-root button.mp-compact-card .mp-compact-swipe-brand svg rect:first-child{fill:#ffad66!important}',
 '#root .real-my-projects .mp-root button.mp-compact-card .mp-compact-swipe-brand svg rect:last-child{fill:#ff5a00!important}',
 '[data-matchter-theme=dark] #root .real-my-projects .mp-root button.mp-compact-card,#root [data-matchter-theme=dark] .real-my-projects .mp-root button.mp-compact-card,#root .real-my-projects[data-matchter-theme=dark] .mp-root button.mp-compact-card{background:var(--card,#20354a)!important;border-color:var(--line,#40536a)!important;color:var(--tx,#e9eff8)!important}'
,
 '#root .real-my-projects .mp-root button.mp-compact-card:where([data-matchter-theme=dark] *) .mp-compact-copy strong,#root .real-my-projects .mp-root button.mp-compact-card:where([data-matchter-theme=dark] *) .mp-compact-status b,#root .real-my-projects .mp-root button.mp-compact-card:where([data-matchter-theme=dark] *) .mp-compact-swipe-brand b{color:var(--tx,#e9eff8)!important}',
 '#root .real-my-projects .mp-root button.mp-compact-card:where([data-matchter-theme=dark] *) .mp-compact-copy small,#root .real-my-projects .mp-root button.mp-compact-card:where([data-matchter-theme=dark] *) .mp-compact-status small{color:var(--mut,#b8c6d5)!important}',
 '#root .real-my-projects .mp-root button.mp-compact-card.mp-compact-finished:where([data-matchter-theme=dark] *) .mp-compact-status b{color:#71d99c!important}'

];
assert.ok(colors.every(rule=>rule.split('{')[0].split(',').every(selector=>selector.includes('.real-my-projects .mp-root button.mp-compact-card')||selector.includes('.real-my-projects[data-matchter-theme=dark] .mp-root button.mp-compact-card'))),'Out-of-scope selector');
fs.appendFileSync(base+'projects/compactProjects.css','\n'+colors.join('\n')+'\n');
console.log('MATCHTER_ONLY_PROJECT_CARD_COLORS_OK');
console.log('MATCHTER_COMPACT_PROJECTS_SOURCE_AND_SHARED_ROUTES_OK');
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
const html=fs.readFileSync('client/dist/index.html','utf8'),approved=fs.readFileSync('.matchter-functional-source/client/index.html','utf8');
const splash=/<div id="matchter-startup"[^>]*>[\s\S]*?<\/div>(?=\s*<div id="root")/,style=/<style id="matchter-approved-splash">[\s\S]*?<\/style>/;
assert.ok(approved.match(splash)&&approved.match(style));assert.equal(html.match(splash)?.[0],approved.match(splash)[0]);assert.equal(html.match(style)?.[0],approved.match(style)[0]);
console.log('MATCHTER_COMPACT_PROJECTS_BUILD_AND_SPLASH_OK');
