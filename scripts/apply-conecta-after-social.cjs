// Apply only after the preserved beta and all approved Social patches have passed.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const base='client/src/';
function edit(path,fn){const p=base+path,old=fs.readFileSync(p,'utf8'),next=fn(old);assert.notEqual(next,old,p);fs.writeFileSync(p,next)}
function once(s,a,b){assert.equal(s.split(a).length,2,'Expected unique anchor: '+a.slice(0,180));return s.replace(a,()=>b)}
function removeLine(s,marker){const rows=s.split('\n');assert.equal(rows.filter(x=>x.includes(marker)).length,1,marker);return rows.filter(x=>!x.includes(marker)).join('\n')}
edit('features/auth/RealSwipe.jsx',s=>{
 s="import {ConectaFeed} from './ConectaFeed.jsx'\nimport {boundedIndex,nextCardIndex,tutorialKey} from './conectaNavigation.mjs'\n"+s;
 s=once(s,'publishOnly=false})','publishOnly=false,conectaAccountId=null})');
 s=once(s,"const active=visibleCards.find(c=>!passed.includes(c.id))","const [conectaIndex,setConectaIndex]=useState(0),[tutorialClosed,setTutorialClosed]=useState(false)\n const deckIndex=boundedIndex(conectaIndex,visibleCards.length)\n const active=visibleCards[deckIndex]\n const tutorialPending=!!conectaAccountId&&!tutorialClosed&&(()=>{try{return localStorage.getItem(tutorialKey(conectaAccountId))!=='1'}catch{return true}})()\n function advance(c){if(c)setConectaIndex(i=>nextCardIndex(visibleCards,c.id,i))}");
 s=once(s,'const interestModal=!!pendingInterest','const interestModal=!tutorialPending&&!!pendingInterest');
 s=once(s,"function pass(c){if(c&&!busy&&!passed.includes(c.id)){setPassed(p=>[...p,c.id]);setPassHistory(p=>[...p,c.id])}}","function pass(c){if(c&&!busy){setPassed(p=>p.includes(c.id)?p:[...p,c.id]);advance(c)}}");
 s=removeLine(s,'function undoPass()');
 s=removeLine(s,'aria-label="Volver al perfil anterior"');
 s=removeLine(s,'className="sw-real-hint sw-v5-hint"');
 s=s.replaceAll('setPassed([]);setPassHistory([])','setPassed([]);setPassHistory([]);setConectaIndex(0)');
 s=once(s,'setPassHistory(p=>p.filter(id=>id!==c.id))});return}','setPassHistory(p=>p.filter(id=>id!==c.id));advance(c)});return}');
 s=once(s,'setPassHistory(p=>p.filter(id=>id!==current.id));setInvite(null)','setPassHistory(p=>p.filter(id=>id!==current.id));setInvite(null);advance(current)');
 s=once(s,'setPassHistory(p=>p.filter(v=>v!==projectId))}','setPassHistory(p=>p.filter(v=>v!==projectId));advance(visibleCards.find(c=>c.id===projectId))}');
 s=once(s,'ready&&(active?cardView(active,true):','ready&&(active?(fitScreen?<ConectaFeed cards={visibleCards} index={deckIndex} onIndex={setConectaIndex} renderCard={c=>cardView(c,true)} disabled={busy||!!invite||!!details||!!match||noticesOpen||interestModal} accountId={conectaAccountId} onTutorialClose={()=>setTutorialClosed(true)}/>:cardView(active,true)):');
 return s.replace('Undo2,','').replaceAll('Habrá Match solo si','Habrá una conexión solo si').replaceAll('¡Es un Match!','¡Nueva conexión!').replaceAll('Aceptar y crear Match','Aceptar y conectar').replaceAll('Match confirmado.','Conexión confirmada.').replaceAll('Aún no tienes Matches.','Aún no tienes conexiones.').replaceAll("'Matches'","'Conexiones'").replaceAll("'Match'","'Conexión'").replaceAll('solicitudes y Matches','solicitudes y conexiones').replaceAll('SWIPE real','Conecta').replaceAll('Secciones SWIPE','Secciones de Conecta').replaceAll('Cargando SWIPE','Cargando Conecta').replaceAll('para Explorar.','para Conecta.').replaceAll('de Explorar.','de Conecta.').replaceAll('consultar en Swipe.','consultar en Conecta.');
});
edit('features/auth/SwipeRealVisual.jsx',s=>{
 s=once(s,'import {swipeDirection,publicSwipeCard}','import {publicSwipeCard}');
 const a=s.indexOf(' const card=publicSwipeCard(source),project=source.project,[dx'),b=s.indexOf('\n  <div className=',a);
 assert.ok(a>0&&b>a,'Original gesture handler');
 s=s.slice(0,a)+" const card=publicSwipeCard(source),project=source.project\n return <article className=\"sw sw-live-card sw-v3-card\" aria-label={(project?'Proyecto ':'Perfil de ')+card.name}>"+s.slice(b);
 s=removeLine(s,'{dx>40&&');
 return s.replaceAll('SWIPE funcional','Conecta');
});
edit('features/auth/ProfileSwitch.jsx',s=>{
 s=once(s,'aria-label="Swipe"><span>Swipe</span>','aria-label="Conecta"><span>Conecta</span>');
 s=s.replace(/swipe:\s*['"]Swipe['"]/,"swipe:'Conecta'");
 assert.ok(s.includes('<RealSwipe onOpenIdentity={openIdentity}'));
 return s.replaceAll('<RealSwipe onOpenIdentity={openIdentity}','<RealSwipe conectaAccountId={session?.user?.id||session?.data?.user?.id||session?.user?.email||null} onOpenIdentity={openIdentity}');
});
edit('features/settings/swipe-play-navigation.css',s=>s.replaceAll('translateX(3.5px)','translateY(-3.5px)').replaceAll('translateX(-2.2px)','translateY(2.2px)').replace('100%{transform:translateX(0)}','100%{transform:translateY(0)}'));
edit('features/settings/Appearance.jsx',s=>s.replace("['explorar',FunctionalSwipeIcon,'Explorar']","['explorar',FunctionalSwipeIcon,'Conecta']").replace(/(\['explorar',SwipeNavIcon,)'(?:SWIPE|Swipe|Explorar)'/,"$1'Conecta'"));
edit('approved/visual.js',s=>once(s,'¡Hiciste<br/>Match!','¡Nueva<br/>conexión!').replaceAll('Aún no tienes matches. Desliza en Explorar.','Aún no tienes conexiones. Explora en Conecta.').replaceAll('Haz match con un profesional','Conecta con un profesional').replaceAll('Haz match para chatear.','Establece una conexión para chatear.'));
edit('features/auth/PublicSwipeProjects.jsx',s=>s.replaceAll('Bienvenida a Swipe','Bienvenida a Conecta').replaceAll('filtros de Swipe','filtros de Conecta').replaceAll('Mis publicaciones en Swipe','Mis publicaciones en Conecta').replaceAll('Explorar en Swipe','Explorar en Conecta').replaceAll('proyectos disponibles en Swipe','proyectos disponibles en Conecta').replaceAll('explorar en Swipe','explorar en Conecta'));
const texts=[
 ['features/auth/MutualInterest.jsx',[['generar un Match','establecer una conexión']]],
 ['features/auth/UnifiedAccountPage.jsx',[['solicitudes y Matches','solicitudes y conexiones']]],
 ['features/projects/SwipePublicationCard.jsx',[['Explorando en Swipe','Explorando en Conecta'],['Disponible en Swipe','Disponible en Conecta'],['Retirado de Swipe','Retirado de Conecta']]],
 ['features/auth/experience/ApprovedHomeExperience.jsx',[["'Swipe'","'Conecta'"],['en Swipe','en Conecta'],['explorar en Swipe','explorar en Conecta']]],
 ['features/auth/RealMessages.jsx',[['Mis matches','Mis conexiones'],['Mis Matches','Mis conexiones'],['Aún no tienes matches','Aún no tienes conexiones'],['Nuevo Match','Nueva conexión'],['Nuevo match','Nueva conexión']]],
];
for(const [p,pairs] of texts){if(!fs.existsSync(base+p))continue;const s=fs.readFileSync(base+p,'utf8');let n=s;for(const [a,b] of pairs)n=n.replaceAll(a,b);if(n!==s)fs.writeFileSync(base+p,n)}
const source=fs.readFileSync(base+'features/auth/RealSwipe.jsx','utf8');
assert.match(source,/<ConectaFeed cards=\{visibleCards\}/);
assert.match(source,/<SwipeWelcome busy=\{busy\} onPublish=\{openProjectForm\}/);
assert.doesNotMatch(source,/Volver al perfil anterior|hacia la izquierda para pasar/);
assert.match(source,/onReviewInterest=/);
assert.match(source,/onIdentity=/);
assert.match(source,/advance\(current\)/);
assert.doesNotMatch(fs.readFileSync(base+'features/auth/SwipeRealVisual.jsx','utf8'),/onPointerDown=\{down\}|onAct\(result\)/);
execFileSync(process.execPath,['--test',base+'features/auth/conectaNavigation.test.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/smoke-conecta-component.cjs'],{stdio:'inherit'});
require('./apply-conecta-published-media.cjs');
execFileSync(process.execPath,['scripts/smoke-conecta-published-media.cjs'],{stdio:'inherit'});
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
assert.ok(fs.readdirSync('client/dist/assets').some(f=>f.endsWith('.js')&&fs.readFileSync('client/dist/assets/'+f,'utf8').includes('Así funciona Conecta')));
assert.ok(fs.readdirSync('client/dist/assets').some(f=>f.endsWith('.js')&&fs.readFileSync('client/dist/assets/'+f,'utf8').includes('Un nuevo creador está por llegar')));
console.log('MATCHTER_CONECTA_VERTICAL_AND_SOCIAL_PRESERVED_BUILD_OK');
