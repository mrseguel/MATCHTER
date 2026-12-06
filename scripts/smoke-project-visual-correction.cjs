// Regression of the assembled, final account and header paths using isolated API fixtures.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
 const bundle=path.resolve('scripts/.project-visual-correction-smoke.cjs');
 buildSync({stdin:{contents:"export {ProfileSwitchPanel} from './client/src/features/auth/ProfileSwitch.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty','.js':'jsx','.webp':'dataurl','.png':'dataurl','.svg':'dataurl'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:bundle,logLevel:'silent'});
 const dom=new JSDOM('<div id="root"></div>',{url:'https://matchter.example.invalid/',pretendToBeVisual:true});
 global.window=dom.window;global.document=dom.window.document;global.FormData=dom.window.FormData;global.sessionStorage=dom.window.sessionStorage;global.localStorage=dom.window.localStorage;global.IS_REACT_ACT_ENVIRONMENT=true;
 window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});window.HTMLElement.prototype.scrollIntoView=()=>{};
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{ProfileSwitchPanel}=require(bundle);
 let role='Cliente',selected=null,closeCalls=0;
 const pubA={id:'11111111-1111-4111-8111-111111111111',published:true,category:'Otros',targetRole:'Todos',createdAt:'2026-12-04',details:{projectTitle:'Terraza QA',location:'Carahue',description:'Obra nueva',budget:800000}},pubB={id:'22222222-2222-4222-8222-222222222222',published:true,category:'Otros',targetRole:'Todos',createdAt:'2026-12-03',details:{projectTitle:'Pintura QA',location:'Temuco',description:'Pintura',budget:500000}};
 const work={id:'33333333-3333-4333-8333-333333333333',title:'Obra en ejecución',person:'Prestador QA',state:'En ejecución',amount:800000,stageCount:3,received:1,formal:true,canContract:true,contractSigned:true,progress:33,date:'2026-12-05',demo:true},done={...work,id:'44444444-4444-4444-8444-444444444444',title:'Obra finalizada',state:'Finalizado',final:true,progress:100,received:3,completedAt:'2026-12-05T20:00:00Z'};
 global.fetch=async(url,opts)=>{const p=new URL(url,'https://matchter.example.invalid').pathname;let data={},ok=true;
 if(p.endsWith('/profiles/switch')){role=JSON.parse(opts.body).role;data={activeRole:role,profiles:[{role,id:'fixture-role'}]}}
 else if(p.endsWith('/profiles'))data={activeRole:role,profiles:[{role,id:'fixture-role'}]};
 else if(p.endsWith('/config'))data={myProjectsEnabled:true,walletHistoryEnabled:true,projectNotificationsEnabled:true,stageClaimsEnabled:true,inspectionsEnabled:true};
 else if(p.endsWith('/profiles/details'))data={role,details:{city:'Temuco',specialty:role==='Cliente'?'':'Electricidad',bio:'PRIVATE_FIXTURE',workMode:role==='Maestro o contratista'?'Contratista':'',businessName:role==='Empresa'?'Empresa QA':''}};
 else if(p.endsWith('/swipe/own'))data={card:{displayName:'PUBLIC_FIXTURE',city:'Carahue',specialty:'Especialidad pública',bio:'PUBLIC_BIO',workMode:'Contratista',published:true}};
 else if(p.endsWith('/swipe/main-photo'))data={photo:null};
 else if(p.endsWith('/swipe/availability'))data={role,status:null};
 else if(p.endsWith('/swipe/coverage'))data={role,city:'Temuco',radius:null};
 else if(p.endsWith('/swipe/requests'))data={requests:[]};
 else if(p.endsWith('/swipe/project-favorites')||p.endsWith('/swipe/project-cards'))data={projects:[]};
 else if(p.endsWith('/swipe/favorites')||p.endsWith('/swipe/cards'))data={cards:[]};
 else if(p.endsWith('/swipe/public-projects'))data={projects:[pubA,pubB],welcomeSeen:true,selectedProjectId:selected};
 else if(p.endsWith('/swipe/select-project')){selected=JSON.parse(opts.body).projectId;data={welcomeSeen:true,selectedProjectId:selected}}
 else if(p.endsWith('/swipe/close-project')){closeCalls++;data={ok:true}}
 else if(p.endsWith('/messages/my-projects'))data={projects:[done,work],hasMore:false};
 else if(p.endsWith('/messages/dossier/offers')){const id=new URL(url,'https://matchter.example.invalid').searchParams.get('requestId');assert.ok([work.id,done.id].includes(id));const entitled=id===done.id;data={available:true,stageCount:3,agreementVersion:1,contractRevision:1,reservationEnabled:true,full:{kind:'dossier',amountCLP:7990,currency:'CLP',stageCount:3,available:true,download:entitled,edition:entitled?'definitive':'provisional',zipEnabled:entitled},stages:[1,2,3].map(stageNo=>({kind:'stage-dossier',stageNo,title:'Etapa '+stageNo,amountCLP:4990,currency:'CLP',stageCount:3,available:true,download:entitled,stageExportEnabled:true,edition:entitled?'definitive':'provisional'}))}}
 else if(p.endsWith('/chat-privacy'))data={enabled:true};
 else if(p.endsWith('/project-notifications'))data={items:[]};
 else if(p.endsWith('/messages'))data={threads:[]};
 else{ok=false;data={message:'Fixture: no disponible'}}
 return {ok,status:ok?200:403,json:async()=>data};};
 const client={getJWTToken:async()=>'aaa.bbb.ccc'},root=createRoot(document.getElementById('root'));
 const wait=()=>new Promise(r=>setTimeout(r,35));
 const click=async(el)=>{assert.ok(el,'Expected navigation control');await act(async()=>{el.click();await wait()});await act(wait)};
 const main=()=>document.querySelector('.mt-profile-card'),header=()=>document.querySelector('.mt-shared-header'),action=t=>[...document.querySelectorAll('.cp-menu-row')].find(b=>b.textContent.includes(t)),back=()=>header().querySelector('.mt-header-back');
 const nav=t=>[...document.querySelectorAll('.mt-functional-shell>.mn-nav button')].find(b=>b.getAttribute('aria-label')===t);
 const tab=t=>[...main().querySelectorAll('.mt-unified-account>.mt-profile-view button')].find(b=>b.textContent===t);
 const title=()=>header().querySelector('.logo small')?.textContent;
 try{
 await act(async()=>{root.render(React.createElement(ProfileSwitchPanel,{client,session:{user:{name:'Cuenta QA',email:'private@example.invalid'}},profile:{role:'Cliente'},onLogout(){}}));await wait()});await act(wait);

 const buttons=scope=>[...scope.querySelectorAll('button')],by=(scope,t)=>buttons(scope).find(b=>b.textContent.trim()===t);
 const list=()=>main().querySelector('.mp-root');
 await click(action('Mis proyectos'));assert.equal(title(),'Mis proyectos');assert.ok(list());
 const headerMarkup=list().querySelector('.mp-public-header').innerHTML;
 assert.match(headerMarkup,/TUS PROYECTOS, EN ORDEN/);assert.match(headerMarkup,/Agregar proyecto/);
 assert.deepEqual([...list().querySelectorAll('.mp-compact-card')].map(e=>e.dataset.publicationId||e.dataset.projectId),[pubA.id,pubB.id,work.id,done.id]);
 assert.equal(list().querySelectorAll('.mp-bar,.mp-progress,.mp-primary,.mp-actions').length,0);
 assert.equal(list().querySelectorAll('.mp-compact-card button').length,0);
 assert.equal(list().querySelectorAll('.mp-compact-swipe-brand').length,2);
 assert.equal(list().querySelector('.mp-compact-swipe-brand').firstElementChild.textContent,'Swipe');
 assert.equal(list().querySelector('.mp-compact-swipe-brand .mw-swipe-front'),null);
 assert.match(list().querySelector('.mp-compact-publication').textContent,/Proyecto disponible para explorar en/);
 assert.deepEqual([...list().querySelectorAll('.mp-stats b')].map(e=>e.textContent),['4','2','1','1']);
 assert.ok(list().querySelector('.mp-stat-swipe'));assert.ok(list().querySelector('.mp-stat-running'));assert.ok(list().querySelector('.mp-stat-finished'));
 // Apply the compiled production styles in the same shell, rather than inspecting component class names alone.
 const html=fs.readFileSync('client/dist/index.html','utf8');
 const styles=[...html.matchAll(/<link\b[^>]*href="([^"]+\.css)"[^>]*>/g)].map(m=>m[1]);
 assert.ok(styles.length,'Production CSS missing');
 // The authenticated shell is lazy loaded: its CSS is not linked by the initial index.html.
 const lazy=fs.readdirSync('client/dist/assets').filter(f=>f.endsWith('.css')).map(f=>'/assets/'+f).filter(f=>!styles.includes(f));
 assert.ok(lazy.some(f=>/AuthLanding-/.test(f)),'Missing authenticated stylesheet');
 for(const href of [...styles,...lazy]){const style=document.createElement('style');style.textContent=fs.readFileSync(path.join('client/dist',href.replace(/^\//,'')),'utf8');document.head.append(style);assert.ok(style.sheet,'CSS parse failed: '+href)}
 assert.ok([...document.styleSheets].some(sheet=>[...sheet.cssRules].some(rule=>rule.selectorText?.includes('.mp-compact-card')&&rule.style?.getPropertyValue('background'))),'Final project rules not loaded');
 console.log('MATCHTER_COMPILED_AUTH_CSS_LOADED '+[...styles,...lazy].join(','));
 const computed=(el,prop)=>{assert.ok(el,'Missing visual target '+prop);return window.getComputedStyle(el)[prop]};
 const verifyColor=(el,prop,expected)=>{assert.equal(computed(el,prop),expected,el.className+' '+prop)};
 for(const card of list().querySelectorAll('.mp-compact-card')){verifyColor(card,'backgroundColor','rgb(255, 255, 255)');verifyColor(card,'borderTopColor','rgb(223, 229, 237)');verifyColor(card.querySelector('.mp-compact-copy strong'),'color','rgb(20, 46, 80)')}
 verifyColor(list().querySelector('.mp-compact-finished .mp-compact-status b'),'color','rgb(22, 132, 71)');
 verifyColor(list().querySelector('.mp-stat-total'),'backgroundColor','rgb(20, 46, 80)');
 verifyColor(list().querySelector('.mp-filter button.active'),'backgroundColor','rgb(255, 255, 255)');
 console.log('MATCHTER_PROJECT_COMPILED_COLORS_OK');

 await click(by(list().querySelector('.mp-filter'),'Finalizados'));assert.deepEqual([...list().querySelectorAll('.mp-compact-card')].map(e=>e.dataset.projectId),[done.id]);
 await click(by(list().querySelector('.mp-filter'),'Todos'));await click(list().querySelector('[data-project-id="'+work.id+'"]'));assert.equal(title(),'Detalle del proyecto');assert.ok(list().querySelector('.mp-detail-head'));assert.match(list().querySelector('.mp-detail-head').textContent,/Obra en ejecución/);assert.ok(list().querySelector('.mp-ringrow'));const summary=list().querySelector('.mp-adn-summary');assert.ok(summary);assert.match(summary.textContent,/RESUMEN DEL PROYECTO/);assert.match(summary.textContent,/Valor acordado/);assert.match(summary.textContent,/Etapas del proyecto/);assert.ok(summary.querySelector('.mp-adn-chat'));assert.match(list().querySelector('.mp-adn-progress').textContent,/Seguimiento del proyecto/);assert.match(list().querySelector('.mp-adn-management').textContent,/Gestiona tu proyecto/);assert.equal(list().querySelectorAll('.mp-adn-nav-copy small').length,8);verifyColor(summary,'backgroundColor','rgb(245, 247, 250)');assert.equal(list().querySelectorAll('.mp-section').length,8);const dossier=list().querySelector('.mdx-offer');assert.ok(dossier);assert.match(dossier.textContent,/Expediente integral de respaldo/);assert.match(dossier.textContent,/\$7\.990/);assert.match(dossier.textContent,/\$4\.990/);assert.match(dossier.textContent,/Incluido en MATCHTER Premium/);assert.match(dossier.textContent,/Acceso permanente y descargas ilimitadas/);assert.ok(dossier.querySelector('.mdx-stage-acquire'));assert.ok(dossier.querySelector('.mdx-primary'));verifyColor(dossier.querySelector('.mdx-stage-acquire'),'backgroundColor','rgb(255, 90, 0)');verifyColor(dossier.querySelector('.mdx-stage-acquire'),'color','rgb(255, 255, 255)');
 const contract=buttons(list()).find(b=>b.textContent.includes('Antecedentes contractuales'));await click(contract);assert.match(list().querySelector('.mp-section-detail').textContent,/Consultar contrato/);await click(back());assert.equal(title(),'Mis proyectos');await click(list().querySelector('[data-project-id="'+done.id+'"]'));assert.ok(list().querySelector('.mdx-offer'));assert.match(list().querySelector('.mdx-offer').textContent,/Descargar PDF completo/);assert.match(list().querySelector('.mdx-offer').textContent,/Descargar ZIP con originales/);assert.equal(list().querySelector('.mdx-stage-acquire'),null);await click(back());
 await click(list().querySelector('[data-publication-id="'+pubA.id+'"]'));const owned=()=>document.querySelector('.mp-owned-actions');assert.ok(owned());const hero=document.querySelector('.mp-adn-public-hero');assert.ok(hero);assert.match(hero.textContent,/Terraza QA/);assert.ok(hero.querySelector('.mp-adn-public-folder'));assert.ok(hero.querySelector('.mp-adn-public-status .mp-compact-swipe-brand'));assert.equal(owned().querySelector('.mp-compact-swipe-brand'),null);assert.match(owned().textContent,/Explorar con este proyecto en Swipe/);assert.match(owned().textContent,/Modificar proyecto/);assert.match(owned().textContent,/Retirar de Swipe/);await click(by(owned(),'Retirar de Swipe'));assert.ok(owned().querySelector('.mp-owned-confirm'));await click(by(owned(),'Cancelar'));assert.equal(closeCalls,0);await click(by(owned(),'Modificar proyecto'));assert.ok(document.querySelector('.mt-publication-adn'));assert.equal(document.querySelector('.mt-publication-adn').elements.namedItem('title').value,pubA.details.projectTitle);await click(document.querySelector('.real-my-projects .ov>.hd button'));assert.equal(document.querySelector('.mt-publication-adn'),null);
 await click(nav('Mi perfil'));await click(nav('Mis proyectos')||nav('Proyectos')||[...document.querySelectorAll('.mt-functional-shell>.mn-nav button')].find(b=>/proyecto/i.test(b.getAttribute('aria-label')||b.textContent)));assert.equal(title(),'Mis proyectos');assert.equal(list().querySelector('.mp-public-header').innerHTML,headerMarkup);assert.equal(list().querySelectorAll('.mp-compact-card').length,4);
 await click(list().querySelector('[data-publication-id="'+pubB.id+'"]'));await click(by(owned(),'Explorar con este proyecto en Swipe'));assert.equal(selected,pubB.id);assert.ok(header().querySelector('.mt-swipe-brand'));
 console.log('MATCHTER_APPROVED_PROJECT_VISUAL_AND_DOSSIER_ROUTES_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(bundle,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
