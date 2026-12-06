// After all approved beta overlays. Only repair client project entry and selected/available labels.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const base='client/src/features/';
function edit(p,f){const name=base+p,s=fs.readFileSync(name,'utf8'),out=f(s);assert.notEqual(s,out,p);fs.writeFileSync(name,out)}
function once(s,a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,140));return s.replace(a,()=>b)}
edit('auth/RealSwipe.jsx',s=>{
 const a=s.indexOf("tab==='projects'&&customer?<PublicProjectsPanel"),b=s.indexOf(":tab==='discover'?<>",a);
 assert.ok(a>=0&&b>a,'Project panel route missing');
 const panel=s.slice(a+"tab==='projects'&&customer?".length,b);
 assert.ok(panel.endsWith('/>'),'Expected self-contained project panel');
 // Use same root-level overlay as Swipe details and requests, not an absolute overlay inside scroll.
 s=s.slice(0,a)+"tab==='projects'&&customer?createPortal(<div className=\"sw-live-overlay mt-swipe-project-entry\">"+panel.replace('projects={publicProjects}','entryPicker projects={publicProjects}')+"</div>,document.querySelector('.mt-functional-shell')||document.getElementById('root')||document.body)"+s.slice(b);
 s=once(s,"{customer&&selectedProject&&<ProjectContext projects={publicProjects} project={selectedProject}","{customer&&(selectedProject||publicProjects.some(p=>p.published))&&<ProjectContext projects={publicProjects} project={selectedProject}");
 s=once(s,"{customer&&!selectedProject&&<ProjectContext projects={publicProjects} project={null}","{customer&&!selectedProject&&!publicProjects.some(p=>p.published)&&<ProjectContext projects={publicProjects} project={null}");
 return s;
});
edit('auth/PublicSwipeProjects.jsx',s=>{
 s=once(s,"{project?'Explorando con':'Modalidad privada'}","{project?'Explorando con':'Seleccionar proyecto'}");
 s=once(s,"className=\"sw-selector-current\">Activo</span>","className=\"sw-selector-current\">En exploración</span>");
 // Same existing form with a compact list above it. Only the + entry exposes these shortcuts.
 s=once(s,"export function OwnedPublicationScreen({client,role,publication,mode,busy,error,onBack,onEdit,onSubmit})","export function OwnedPublicationScreen({client,role,publication,mode,busy,error,onBack,onEdit,onSubmit,entryPicker=null})");
 s=once(s,'<section className="mp-public-detail">\n {error&&<p role="alert">{error}</p>}','<section className="mp-public-detail">\n {entryPicker}\n {error&&<p role="alert">{error}</p>}');
 s=once(s,"initialProjectId=null,projectsIntro=false})","initialProjectId=null,projectsIntro=false,entryPicker=false})");
 s=once(s,"mode={mode} busy={busy} error={error} onBack={initialMode","mode={mode} busy={busy} error={error} entryPicker={entryPicker&&mode==='create'?<AvailableSwipeProjects projects={projects} selectedId={selectedId} busy={busy} onUse={onUse}/>:null} onBack={initialMode");
 s=once(s,"<SwipePublicationCard key={p.id} publication={p} busy={busy}","<SwipePublicationCard key={p.id} publication={p} selected={p.id===selectedId} busy={busy}");
 const component=[
 'function AvailableSwipeProjects({projects,selectedId,busy,onUse}){',
 ' const available=projects.filter(p=>p.published===true);if(!available.length)return null;',
 ' return <section className="sw-entry-existing" aria-label="Proyectos disponibles en Swipe"><h3><FolderCheck size={18}/> Tus proyectos disponibles</h3><p>Selecciona uno para explorar en Swipe o agrega un nuevo proyecto abajo.</p><div className="sw-entry-list">{available.map(p=><div key={p.id} className="sw-entry-item"><div><strong>{p.details.projectTitle}</strong><small>{p.details.location}{p.id===selectedId?" · En exploración":""}</small></div><button type="button" className="sw-project-navy" disabled={busy} onClick={()=>onUse(p.id)}>Explorar en Swipe</button></div>)}</div></section>',
 '}'
 ].join('\n');
 return s+'\n'+component+'\n';
});
edit('projects/SwipePublicationCard.jsx',s=>{
 s=once(s,'publication:x,busy=false,showSwipeLabel=true','publication:x,selected=false,busy=false,showSwipeLabel=true');
 s=once(s,"{x.published?'Proyecto activo en Swipe':'Retirado de Swipe'}","{x.published?(selected?'Explorando en Swipe':'Disponible en Swipe'):'Retirado de Swipe'}");
 return s;
});
edit('projects/MyProjects.jsx',s=>once(s,'publication={x} busy={publicationBusy} showSwipeLabel','publication={x} selected={x.id===publicationActiveId} busy={publicationBusy} showSwipeLabel'));
fs.appendFileSync(base+'auth/swipeReal.css','\n'+[
'.mt-swipe-project-entry.sw-live-overlay{position:absolute;inset:0;z-index:80;overflow:hidden;background:var(--bg);color:var(--tx)}',
'.mt-swipe-project-entry.sw-live-overlay>.ov{height:100%;min-height:0;display:flex;flex-direction:column;overflow:hidden}',
'.mt-swipe-project-entry.sw-live-overlay>.ov>.main{flex:1 1 0;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-bottom:max(16px,env(safe-area-inset-bottom))}',
'.mt-swipe-project-entry .mp-public-detail{width:100%;min-width:0;box-sizing:border-box}',
'.sw-entry-existing{display:grid;gap:9px;margin:0 0 12px;padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--card);color:var(--tx)}',
'.sw-entry-existing h3{display:flex;align-items:center;gap:7px;margin:0;font-size:15px;color:var(--tx)}',
'.sw-entry-existing h3 svg{color:#ed7925;flex:none}',
'.sw-entry-existing p{margin:0;font-size:12px;color:var(--mut);line-height:1.4}',
'.sw-entry-list{display:grid;gap:7px}',
'.sw-entry-item{display:flex;gap:8px;align-items:center;padding:9px;background:#f5f7fa;border:1px solid var(--line);border-radius:10px;min-width:0}',
'.sw-entry-item>div{min-width:0;flex:1;display:grid;gap:3px;overflow-wrap:anywhere}',
'.sw-entry-item strong{font-size:13px;color:var(--tx)}',
'.sw-entry-item small{font-size:11px;color:var(--mut)}',
'.mt-functional-shell .sw-entry-item button.sw-project-navy{background:#142e50;color:#fff;width:auto;max-width:50%;min-height:34px;padding:8px;font-size:11px;flex:none;white-space:normal}',
'[data-matchter-theme=dark] .sw-entry-item{background:#293f55}'
].join('\n')+'\n');
console.log('MATCHTER_SWIPE_PROJECT_ENTRY_SOURCE_OK');
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
const html=fs.readFileSync('client/dist/index.html','utf8'),approved=fs.readFileSync('.matchter-functional-source/client/index.html','utf8');
const splash=/<div id="matchter-startup"[^>]*>[\s\S]*?<\/div>(?=\s*<div id="root")/,style=/<style id="matchter-approved-splash">[\s\S]*?<\/style>/;
assert.ok(approved.match(splash)&&approved.match(style));assert.equal(html.match(splash)?.[0],approved.match(splash)[0]);assert.equal(html.match(style)?.[0],approved.match(style)[0]);
console.log('MATCHTER_SWIPE_PROJECT_ENTRY_BUILD_AND_SPLASH_OK');
