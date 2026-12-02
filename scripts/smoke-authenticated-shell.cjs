// Browser-like regression of the real authenticated shell against isolated API fixtures.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
 const output=path.resolve('scripts/.shell-smoke-bundle.cjs');
 buildSync({stdin:{contents:"export {ProfileSwitchPanel} from './client/src/features/auth/ProfileSwitch.jsx'; export {ProfileRating,ReputationPage,summarizeReviews} from './client/src/features/auth/ProfileReputation.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty','.js':'jsx','.webp':'dataurl','.png':'dataurl','.svg':'dataurl'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:output,logLevel:'silent'});
 const dom=new JSDOM('<div id="root"></div>',{url:'https://matchter.example.invalid/',pretendToBeVisual:true});
 global.window=dom.window;global.document=dom.window.document;global.FormData=dom.window.FormData;global.sessionStorage=dom.window.sessionStorage;global.localStorage=dom.window.localStorage;global.IS_REACT_ACT_ENVIRONMENT=true;
 window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});window.HTMLElement.prototype.scrollIntoView=()=>{};
 const React=require('react'),{createRoot}=require('react-dom/client'),{ProfileSwitchPanel,ProfileRating,ReputationPage,summarizeReviews}=require(output),{act}=React;
 let activeRole='Cliente',availability=null,coverage=null;const published={id:'published-qa',category:'Electricidad',targetRole:'Todos',published:true,details:{projectTitle:'Vivienda QA',description:'Construcción',location:'Temuco',area:'140 m²',budget:45000000}};global.fetch=async(url,opts)=>{
  const p=new URL(url,'https://matchter.example.invalid').pathname;let data={},ok=true;
  if(p.endsWith('/profiles/switch')){activeRole=JSON.parse(opts.body).role;data={activeRole,profiles:[{role:activeRole,id:'fixture-provider'}]}}else if(p.endsWith('/config'))data={walletHistoryEnabled:true,myProjectsEnabled:true}
  else if(p.endsWith('/profiles'))data={activeRole,profiles:[{role:activeRole,id:'fixture-client'}]}
  else if(p.endsWith('/profiles/details'))data={role:activeRole,details:{city:'Temuco',specialty:'',bio:'Descripción privada QA',workMode:'',businessName:''}}
  else if(p.endsWith('/swipe/availability')){if(opts?.method==='POST')availability=JSON.parse(opts.body).status;data={role:activeRole,status:availability}}else if(p.endsWith('/swipe/coverage')){if(opts?.method==='POST')coverage=JSON.parse(opts.body).radius;data={role:activeRole,city:'Temuco',radius:coverage}}else if(p.endsWith('/swipe/own'))data={card:null};else if(p.endsWith('/swipe/requests'))data={requests:[]}
  else if(p.endsWith('/messages'))data={threads:[{id:'fixture-match',peerName:'Proveedor QA',project:'Proyecto QA',peerRole:'Profesional',lastMessage:'Mensaje QA'}]}
  else if(p.endsWith('/my-projects'))data={projects:[],hasMore:false}
  else if(p.endsWith('/wallet'))data={demo:true,realPaymentsEnabled:false,movements:[]}
  else if(p.endsWith('/swipe/public-projects'))data={projects:[published],welcomeSeen:true,selectedProjectId:published.id};else if(p.endsWith('/swipe/edit-project')){const b=JSON.parse(opts.body);assert.equal(b.projectId,published.id);published.details.projectTitle=b.project.title;data={project:published}};else if(p.endsWith('/swipe/project-cards')||p.endsWith('/swipe/project-favorites'))data={projects:[]};else if(p.endsWith('/swipe/cards'))data={cards:[]}
  else if(p.endsWith('/swipe/favorites'))data={cards:[]}
  else{ok=false;data={message:'Fixture: no disponible'}}
  return {ok,status:ok?200:403,json:async()=>data};
 };
 const root=createRoot(document.getElementById('root')),client={getJWTToken:async()=>'aaa.bbb.ccc'};
 const wait=()=>new Promise(r=>setTimeout(r,30));
 const click=async(el)=>{assert.ok(el,'Expected control');await act(async()=>{el.click();await wait()})};
 const header=()=>document.querySelector('.mt-shared-header'),nav=()=>document.querySelector('.mt-functional-shell>.mn-nav'),back=()=>header().querySelector('.mt-header-back');
 const tab=label=>nav()?.querySelector('[aria-label="'+label+'"]');
 function primary(title){assert.equal(header().querySelector('.logo').firstChild.textContent,'Matchter');assert.ok(nav());assert.equal(back(),null);if(title==='Explorar'){assert.equal(header().querySelector('.logo small'),null);assert.ok(header().querySelector('[aria-label="Volver al perfil anterior"]'));assert.ok(header().querySelector('[aria-label="Filtros de búsqueda"]'))}else assert.equal(header().querySelector('.logo small').textContent,title)}
 try{
 await act(async()=>{root.render(React.createElement(ProfileSwitchPanel,{client,session:{user:{name:'QA',email:'qa@example.invalid'}},profile:{role:'Cliente'},onLogout(){}}));await wait()});await act(wait);
 primary('Mi perfil');
 const profileAction=label=>Array.from(document.querySelectorAll('.cp-menu-row')).find(b=>b.textContent.includes(label));
 assert.ok(document.querySelector('.cp-root'));assert.equal(document.querySelector('.cp-root form'),null);assert.equal(document.querySelector('.cp-root').textContent.includes('qa@example.invalid'),false);assert.match(document.querySelector('.cp-person').textContent,/Temuco/);
 const camera=document.querySelector('.cp-avatar-wrap>.cp-camera');assert.ok(camera);assert.equal(camera.closest('.cp-switch'),null);assert.ok(document.querySelector('.cp-identity>.cp-switch'));await click(camera);assert.equal(header().querySelector('.logo small').textContent,'Fotografía de perfil');assert.match(document.querySelector('.cp-panel').textContent,/no se suben ni guardan/);await click(back());primary('Mi perfil');
 await click(profileAction('Mis datos personales'));assert.match(document.querySelector('.cp-root').textContent,/qa@example.invalid/);assert.ok(document.querySelector('.mt-details form'));await click(back());
 await click(profileAction('Mi perfil público'));assert.match(document.querySelector('.cp-root').textContent,/no publicado/);assert.doesNotMatch(document.querySelector('.cp-root').textContent,/qa@example.invalid/);await click(back());
 await click(profileAction('Mis solicitudes'));assert.equal(header().querySelector('.logo small').textContent,'Mis solicitudes');assert.ok(document.querySelector('.sw-request-filters'));assert.equal(document.querySelector('.sw-real-tabs'),null);await click(back());
 await click(document.querySelector('.cp-switch'));assert.ok(document.querySelector('.mt-profile-menu'));assert.equal(document.querySelectorAll('.mt-profile-menu button').length,4);await click(document.querySelector('.cp-switch'));
 const rating=document.querySelector('.cp-identity-row .pr-rating');assert.ok(rating);assert.equal(rating.querySelector('.pr-score').textContent,'—/5');assert.equal(rating.querySelectorAll('.pr-stars g').length,5);assert.match(rating.textContent,/Sin datos aún/);
 await click(rating);assert.equal(header().querySelector('.logo small').textContent,'Calificaciones');assert.ok(document.querySelector('.pr-summary'));assert.match(document.querySelector('.pr-role').textContent,/Cliente/);assert.match(document.querySelector('.pr-review').textContent,/Reputación en integración/);assert.equal(document.querySelectorAll('.pr-bar-row').length,5);assert.ok(back());await click(back());primary('Mi perfil');
 console.log('MATCHTER_CLIENT_PROFILE_CAMERA_PRIVACY_FIXTURE_OK');
 await click(tab('Mensajes'));primary('Mensajes');assert.ok(document.querySelector('.mt-message-list'));assert.equal(document.querySelector('.ov'),null);
 const sources=()=>Array.from(document.querySelectorAll('.mt-message-sources button'));
 const all=()=>document.querySelector('.mt-all-messages');
 assert.deepEqual(sources().map(b=>b.textContent),['Matches','Play','Works']);
 assert.equal(all().getAttribute('aria-pressed'),'true');assert.equal(document.querySelector('.mt-inbox-origin').textContent,'Matches');assert.match(document.querySelector('.mt-message-list').textContent,/Proveedor QA/);
 await click(sources()[0]);primary('Mensajes');assert.equal(sources()[0].getAttribute('aria-pressed'),'true');assert.match(document.querySelector('.mt-message-list').textContent,/Proveedor QA/);assert.equal(document.querySelector('.mt-inbox-origin'),null);
 await click(sources()[1]);primary('Mensajes');assert.equal(sources()[1].getAttribute('aria-pressed'),'true');assert.match(document.querySelector('.mt-message-list').textContent,/Mensajes de Play/);assert.doesNotMatch(document.querySelector('.mt-message-list').textContent,/Proveedor QA/);
 await click(sources()[2]);primary('Mensajes');assert.match(document.querySelector('.mt-message-list').textContent,/Mensajes de Works/);assert.doesNotMatch(document.querySelector('.mt-message-list').textContent,/Proveedor QA/);
 await click(all());primary('Mensajes');assert.equal(document.querySelector('.mt-inbox-origin').textContent,'Matches');assert.equal(document.querySelectorAll('.mt-inbox-thread').length,1);
 console.log('MATCHTER_INBOX_SOURCE_SELECTOR_FIXTURE_OK');
 await click(tab('Mis proyectos'));primary('Mis proyectos');assert.ok(document.querySelector('.mp-root'));const publications=document.querySelector('.mp-public-header');assert.ok(publications);assert.equal(document.querySelector('.mp-header').nextElementSibling,publications);assert.match(publications.textContent,/Proyecto activo en Swipe/);assert.match(publications.textContent,/Vivienda QA/);const publicButton=t=>[...publications.querySelectorAll('button')].find(b=>b.textContent.trim()===t);await click(publicButton('Ver mi proyecto'));assert.match(publications.querySelector('.sw-project-summary').textContent,/140 m²/);await click(publicButton('Modificar mi proyecto'));assert.equal(publications.querySelector('[name="title"]').value,'Vivienda QA');await click(publicButton('Volver'));assert.ok(publications.querySelector('.sw-published-card'));console.log('MATCHTER_MY_PROJECTS_PUBLIC_HEADER_FIXTURE_OK');
 await click(tab('Explorar'));primary('Explorar');assert.ok(document.querySelector('.sw-real'));
 await click(header().querySelector('[aria-label="Ajustes"]'));assert.equal(header().querySelector('.logo small').textContent,'Ajustes');assert.equal(nav(),null);assert.ok(back());
 await click(Array.from(document.querySelectorAll('.ms-modes button')).find(b=>b.textContent.includes('Oscuro')));assert.equal(document.documentElement.dataset.matchterTheme,'dark');
 await click(back());primary('Explorar');
 await click(tab('Mi perfil'));primary('Mi perfil');
 await click(Array.from(document.querySelectorAll('.mt-functional-shortcuts button')).find(b=>b.textContent.includes('Mis favoritos')));assert.equal(header().querySelector('.logo small').textContent,'Mis favoritos');assert.ok(back());assert.equal(nav(),null);assert.match(document.querySelector('.sw-real').textContent,/Perfiles guardados/);await click(back());primary('Mi perfil');
 await click(Array.from(document.querySelectorAll('.mt-functional-shortcuts button')).find(b=>b.textContent.includes('Wallet')));assert.ok(back());assert.equal(nav(),null);assert.equal(header().querySelector('.logo small').textContent,'Wallet');
 await click(back());primary('Mi perfil');
 console.log('MATCHTER_PRIMARY_NAV_HEADER_THEME_FIXTURE_OK');
 await click(document.querySelector('.cp-switch'));await click([...document.querySelectorAll('.mt-profile-menu button')].find(b=>b.textContent.includes('Maestros y contratistas')));primary('Mi perfil');assert.ok(document.querySelector('[aria-label="Mi perfil profesional"]'));
 assert.match(profileAction('Mi disponibilidad').textContent,/Disponibilidad sin indicar/);
 await click(profileAction('Mi disponibilidad'));assert.equal(header().querySelector('.logo small').textContent,'Mi disponibilidad');assert.equal(document.querySelectorAll('.pa-option').length,3);assert.equal(document.querySelectorAll('.pa-option[aria-pressed=true]').length,0);
 await click(document.querySelector('.pa-option[data-status=limited]'));assert.equal(availability,'limited');assert.equal(document.querySelector('.pa-option[data-status=limited]').getAttribute('aria-pressed'),'true');await click(back());primary('Mi perfil');assert.match(profileAction('Mi disponibilidad').textContent,/Disponibilidad limitada/);
 await click(profileAction('Mi disponibilidad'));assert.equal(document.querySelector('.pa-option[data-status=limited]').getAttribute('aria-pressed'),'true');await click(document.querySelector('.pa-option[data-status=available]'));assert.equal(availability,'available');await click(back());assert.match(profileAction('Mi disponibilidad').textContent,/Disponible/);
 await click(profileAction('Mi tarjeta de Explorar'));assert.equal(header().querySelector('.logo small').textContent,'Mi tarjeta de Explorar');assert.ok(document.querySelector('.sw-real-form'));assert.equal(document.querySelector('.sw-real-tabs'),null);await click(back());
 console.log('MATCHTER_PROVIDER_PROFILE_AVAILABILITY_FIXTURE_OK');
 await click(profileAction('Mi zona de trabajo'));assert.equal(header().querySelector('.logo small').textContent,'Mi zona de trabajo');assert.equal(document.querySelectorAll('.pc-options input').length,6);assert.equal(document.querySelectorAll('.pc-options input:checked').length,0);assert.ok(document.querySelector('.pc-save').disabled);
 await click(document.querySelectorAll('.pc-options input')[2]);assert.ok(document.querySelector('.pc-map svg circle[stroke-dasharray]'));await click(document.querySelector('.pc-save'));assert.equal(coverage,50);assert.match(document.querySelector('.pc-card').textContent,/Cobertura laboral guardada/);await click(back());await click(profileAction('Mi zona de trabajo'));assert.ok(document.querySelectorAll('.pc-options input')[2].checked);await click(back());console.log('MATCHTER_PROVIDER_COVERAGE_EDITOR_FIXTURE_OK');
 const fixture=Array.from({length:25},(_,i)=>({id:'fixture-'+i,score:i<20?5:4,comment:'Comentario de prueba '+i,createdAt:'2026-01-'+String(i+1).padStart(2,'0')}));
 assert.equal(summarizeReviews(fixture).average,4.8);assert.equal(summarizeReviews([]).count,0);assert.equal(summarizeReviews(null).count,null);
 await act(async()=>{root.render(React.createElement(ProfileRating,{reviews:fixture}));await wait()});assert.equal(document.querySelector('.pr-score').textContent,'4,8/5');assert.match(document.querySelector('.pr-count').textContent,/25 calificaciones/);const rects=[...document.querySelectorAll('.pr-stars clipPath rect')];assert.equal(rects.length,5);assert.equal(Number(rects[0].getAttribute('width')),19.2);assert.ok(Math.abs(Number(rects[4].getAttribute('width'))-15.36)<0.0001);
 await act(async()=>{root.render(React.createElement(ReputationPage,{role:'Profesional',reviews:fixture}));await wait()});assert.equal(document.querySelectorAll('.pr-review').length,25);assert.match(document.querySelector('.pr-role').textContent,/Profesional/);await click(Array.from(document.querySelectorAll('.pr-filters button')).find(b=>b.textContent==='Menores'));assert.match(document.querySelector('.pr-review p').textContent,/Comentario de prueba 24/);
 console.log('MATCHTER_PROFILE_RATING_HORIZONTAL_FIXTURE_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(output,{force:true})}
})().catch(e=>{console.error(e.stack);process.exit(1)});
