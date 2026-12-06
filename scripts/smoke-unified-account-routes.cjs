// Regression of the assembled, final account and header paths using isolated API fixtures.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
 const bundle=path.resolve('scripts/.identity-account-smoke-bundle.cjs');
 buildSync({stdin:{contents:"export {ProfileSwitchPanel} from './client/src/features/auth/ProfileSwitch.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty','.js':'jsx','.webp':'dataurl','.png':'dataurl','.svg':'dataurl'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:bundle,logLevel:'silent'});
 const dom=new JSDOM('<div id="root"></div>',{url:'https://matchter.example.invalid/',pretendToBeVisual:true});
 global.window=dom.window;global.document=dom.window.document;global.FormData=dom.window.FormData;global.sessionStorage=dom.window.sessionStorage;global.localStorage=dom.window.localStorage;global.IS_REACT_ACT_ENVIRONMENT=true;
 window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});window.HTMLElement.prototype.scrollIntoView=()=>{};
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{ProfileSwitchPanel}=require(bundle);
 const roles=['Cliente','Maestro o contratista','Profesional','Empresa'];let role='Cliente';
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
 else if(p.endsWith('/swipe/public-projects'))data={projects:[],welcomeSeen:true,selectedProjectId:null};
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
 for(const wanted of roles){
 if(role!==wanted){await click(document.querySelector('.cp-switch'));const label={'Maestro o contratista':'Maestros y contratistas','Profesional':'Profesionales','Empresa':'Empresa'}[wanted];await click([...document.querySelectorAll('.mt-profile-menu button')].find(b=>b.textContent.includes(label)));assert.equal(role,wanted)}
 const profile=main().querySelector('.cp-root'),children=[...profile.children];
 assert.equal(children[0].className,'cp-identity');
 assert.ok(children[1].classList.contains('mt-account-first'));
 assert.ok(children[2].classList.contains('mt-account-verification'));
 assert.match(children[3].textContent,/Mis proyectos/);
 assert.match(children.at(-2).textContent,/Privacidad y seguridad/);
 assert.equal(profile.querySelectorAll('.mt-account-first .cp-menu-row').length,1);
 assert.equal(action('Mi perfil público'),undefined);
 assert.equal(action('Mi tarjeta de Explorar'),undefined);
 assert.ok(profile.querySelector('.cp-camera svg'));
 if(role==='Empresa')assert.match(profile.querySelector('.cp-person h2').textContent,/Empresa QA/);
 const expected=role==='Empresa'?'Mis datos de empresa':role==='Cliente'?'Mis datos personales':'Mis antecedentes profesionales';
 await click(action(expected));assert.equal(title(),expected);assert.ok(main().querySelector('.mt-unified-account'));assert.equal(main().dataset.adnScreen,'account-data');
 assert.match(main().textContent,/private@example.invalid/);
 if(role==='Empresa'){assert.match(main().textContent,/RUT de empresa/);assert.match(main().textContent,/Razón social declarada/);assert.match(main().textContent,/Representante legal/)}
 await click(main().querySelector('.mt-details .mt-profile-primary'));assert.ok(main().querySelector('.mt-details form'));await click(main().querySelector('.mt-profile-secondary'));
 await click(tab('Perfil público'));assert.equal(title(),expected);assert.ok(main().querySelector('.mt-public-profile'));assert.doesNotMatch(main().textContent,/private@example.invalid/);
 if(role!=='Cliente'){assert.match(main().textContent,/PUBLIC_FIXTURE/);assert.doesNotMatch(main().textContent,/PRIVATE_FIXTURE/);const publish=[...main().querySelectorAll('button')].find(b=>b.textContent.includes('Administrar mi tarjeta pública'));await click(publish);assert.equal(title(),expected);assert.ok(main().querySelector('.sw-real-form'));await click([...main().querySelectorAll('button')].find(b=>b.textContent==='Volver a vista pública'));assert.ok(main().querySelector('.mt-public-profile'))}
 await click(tab('Mis datos'));assert.ok(main().querySelector('.mt-details'));await click(back());assert.equal(title(),'Mi perfil');
 await click(action('Verificación de perfil'));assert.equal(title(),'Mis verificaciones');assert.match(main().textContent,/Verificación de identidad/);assert.match(main().textContent,/\$2\.990/);assert.match(main().textContent,/\$10\.000/);await click(back());
 await click(action('Privacidad y seguridad'));assert.equal(title(),'Privacidad y seguridad');const visibility=[...main().querySelectorAll('button')].find(b=>b.textContent.includes('Visibilidad de mi perfil'));await click(visibility);assert.equal(title(),expected);assert.ok(main().querySelector('.mt-public-profile'));await click(back());assert.equal(title(),'Privacidad y seguridad');await click(back());
 await click(nav('SWIPE')||nav('Explorar'));assert.ok(header().querySelector('.mt-swipe-brand'));assert.equal(header().querySelector('.mt-swipe-brand').textContent,'Swipe');assert.ok(header().querySelector('.mw-swipe-front'));assert.equal(header().querySelector('.logo small'),null);assert.ok(header().querySelector('[aria-label="Ajustes"]'));assert.ok(header().querySelector('[aria-label="Notificaciones"]'));
 await click(nav('Mi perfil'));assert.equal(title(),'Mi perfil');assert.equal(header().querySelector('.mt-swipe-brand'),null);
 console.log('MATCHTER_IDENTITY_PROFILE_ROLE_OK '+role);
 }
 console.log('MATCHTER_IDENTITY_PROFILE_FOUR_ROLES_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(bundle,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
