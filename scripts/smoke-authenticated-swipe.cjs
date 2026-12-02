// Browser-like smoke test of the actual authenticated SWIPE component using local API fixtures only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
 const output=path.resolve('scripts/.swipe-smoke-bundle.cjs');
 buildSync({stdin:{contents:"export {RealSwipe} from './client/src/features/auth/RealSwipe.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty','.js':'jsx','.webp':'dataurl','.png':'dataurl'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:output,logLevel:'silent'});
 const dom=new JSDOM('<div id="left"></div><div id="right"></div><div id="root"></div>',{url:'https://matchter.example.invalid/',pretendToBeVisual:true});
 global.window=dom.window;global.document=dom.window.document;global.FormData=dom.window.FormData;global.sessionStorage=dom.window.sessionStorage;global.IS_REACT_ACT_ENVIRONMENT=true;
 const React=require('react'),{createRoot}=require('react-dom/client'),{RealSwipe}=require(output),{act}=React;
 const calls=[],profile={id:'provider-fixture',displayName:'Profesional QA',role:'Profesional',city:'Labranza',specialty:'Electricidad',bio:'Instalaciones eléctricas domiciliarias, mantenimiento y proyectos. Trabajamos con planificación y atención a los detalles.',saved:false,availability:'limited',coverageRadius:50};
 let saved=false,requestStatus='pending',messageOpened=null,failFavorite=true;const animations=[];
 window.matchMedia=()=>({matches:false});window.Element.prototype.animate=function(){animations.push(this.className?.baseVal||this.className);const a={cancel(){a.oncancel?.()}};setTimeout(()=>a.onfinish?.(),0);return a};
 global.fetch=async(url,opts)=>{
  const pathName=new URL(url,'https://matchter.example.invalid').pathname.split('/').pop(),body=opts.body?JSON.parse(opts.body):null;
  calls.push({pathName,body,availability:new URL(url,'https://matchter.example.invalid').searchParams.get('availability')});let response={};
  if(pathName==='details')response={role:'Cliente',details:{city:'Temuco',specialty:'',bio:'',workMode:'',businessName:''}};
  else if(pathName==='own')response={card:{city:'Labranza'}};
  else if(pathName==='cards'||pathName==='favorites')response={cards:pathName==='favorites'&&!saved?[]:[{...profile,saved}]};
  else if(pathName==='favorite'){if(failFavorite){failFavorite=false;return{ok:false,status:503,json:async()=>({message:'Error de prueba'})}}saved=body.saved;response={saved,targetId:profile.id}}
  else if(pathName==='invite'){assert.equal(body.targetId,profile.id);assert.equal(body.details.projectTitle,'Obra QA');assert.equal(body.details.budget,4990);response={request:{id:'request-fixture',status:'pending'},duplicate:false}}
  else if(pathName==='requests')response={requests:[{id:'request-fixture',direction:'incoming',status:requestStatus,details:{projectTitle:'Obra QA',description:'Prueba',location:'Temuco'}}]};
  else if(pathName==='respond'){assert.equal(body.decision,'accepted');requestStatus='accepted';response={request:{id:'request-fixture',status:'accepted'},match:{id:'request-fixture',requestId:'request-fixture'}}}
  else throw Error('Unexpected route '+pathName);
  return {ok:true,json:async()=>response};
 };
 const client={getJWTToken:async()=>'aaa.bbb.ccc'},root=createRoot(document.getElementById('root'));
 const delay=()=>new Promise(r=>setTimeout(r,30));
 const click=async(el)=>{assert.ok(el,'Expected UI control');await act(async()=>{el.click();await delay()})};
 const byText=(t)=>Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()===t);
 try{
  await act(async()=>{root.render(React.createElement(RealSwipe,{key:'client',client,role:'Cliente',headerLeft:document.getElementById('left'),headerRight:document.getElementById('right'),onOpenMessages:id=>messageOpened=id}));await delay()});await act(delay);
  const sections=()=>Array.from(document.querySelectorAll('.sw-section-tabs>.sw-section-tab'));assert.deepEqual(sections().map(b=>b.textContent),['Explorar','Favoritos','Solicitudes']);assert.equal(sections()[0].getAttribute('aria-pressed'),'true');
  await click(sections()[1]);assert.equal(sections()[1].getAttribute('aria-pressed'),'true');await click(sections()[2]);assert.equal(sections()[2].getAttribute('aria-pressed'),'true');await click(sections()[0]);assert.equal(sections()[0].getAttribute('aria-pressed'),'true');assert.ok(document.querySelector('.sw-live-deck'));console.log('MATCHTER_EXPLORE_THREE_TABS_FIXTURE_OK');
  assert.ok(document.querySelector('.sw-live-card'));assert.match(document.body.textContent,/Profesional QA/);assert.equal(document.querySelector('.sw-live-card img'),null);assert.equal(document.querySelector('.sw-live-hero .pa-badge').textContent,'Disponibilidad limitada');assert.match(document.querySelector('.sw-distance-label').textContent,/^A 14 km de ti$/);
  assert.equal(document.querySelector('.sw-live-about strong').textContent,'Sobre mí');assert.equal(document.querySelector('.sw-live-bio').textContent,profile.bio);assert.equal(document.querySelector('.sw-live-bio').classList.contains('clamp'),false);assert.ok(document.querySelector('.sw-live-portfolio'));
  await click(document.querySelector('[aria-label="Filtros de búsqueda"]'));const availSelect=document.querySelector('[aria-label="Disponibilidad"]');assert.ok(availSelect);await act(async()=>{availSelect.value='available_limited';availSelect.dispatchEvent(new window.Event('change',{bubbles:true}));await delay()});await click(byText('Aplicar filtros'));assert.equal(calls.filter(x=>x.pathName==='cards').at(-1).availability,'available_limited');
  const undo=()=>document.querySelector('[aria-label="Volver al perfil anterior"]');
  assert.ok(undo().disabled);await click(document.querySelector('[aria-label="Pasar"]'));assert.equal(document.querySelector('.sw-live-card'),null);assert.equal(undo().disabled,false);await click(undo());assert.ok(document.querySelector('.sw-live-card'));assert.ok(undo().disabled);
  await click(document.querySelector('[aria-label="Guardar perfil"]'));assert.equal(saved,false);assert.equal(animations.length,0);assert.equal(document.querySelector('[aria-label="Guardar perfil"]').getAttribute('aria-pressed'),'false');
  await click(document.querySelector('[aria-label="Guardar perfil"]'));assert.equal(saved,true);assert.equal(document.querySelector('[aria-label="Quitar de favoritos"] svg').getAttribute('fill'),'#ffd447');assert.ok(animations.includes('sw-favorite-flight'));assert.equal(calls.filter(x=>x.pathName==='invite').length,0);
  await click(byText('Más información'));assert.match(document.body.textContent,/Sobre mí/);assert.equal(document.querySelector('.sw-live-overlay .sw-distance-label').textContent,'A 14 km de ti');assert.match(document.querySelector('.sw-live-overlay .pc-card').textContent,/50 km/);assert.match(document.querySelector('.sw-live-overlay .pc-card').textContent,/Dentro de su cobertura laboral/);assert.ok(document.querySelector('.sw-live-overlay .pc-map svg circle[stroke-dasharray]'));assert.equal(document.querySelector('.sw-live-overlay .pc-save'),null);console.log('MATCHTER_PUBLIC_COVERAGE_FIXTURE_OK');
  await click(document.querySelector('.sw-live-overlay [aria-label="Me interesa"]'));
  const form=document.querySelector('.request-form');assert.ok(form);assert.equal(calls.filter(x=>x.pathName==='invite').length,0);
  for(const [k,v] of Object.entries({projectTitle:'Obra QA',description:'Prueba de integración',location:'Temuco',budget:'4990'}))form.elements.namedItem(k).value=v;
  await click(form.querySelector('[data-explicit="true"]'));assert.equal(calls.filter(x=>x.pathName==='invite').length,1);assert.equal(document.querySelector('.mt'),null);assert.equal(messageOpened,null);
  assert.match(document.body.textContent,/Solicitud privada enviada/);
  await click(byText('Favoritos'));assert.ok(document.querySelector('.sw-live-favorite'));assert.equal(document.querySelector('.sw-live-favorite .sw-distance-label').textContent,'A 14 km de ti');
  await act(async()=>{root.render(React.createElement(RealSwipe,{key:'provider',client,role:'Profesional',onOpenMessages:id=>messageOpened=id}));await delay()});await act(delay);
  assert.match(document.querySelector('.sw-distance-request').textContent,/A 14 km de ti/);assert.ok(byText('Aceptar y crear Match'));assert.equal(document.querySelector('.sw-request-filters button.active').textContent,'Pendientes');await click(byText('Aceptar y crear Match'));assert.ok(document.querySelector('.mt'));assert.equal(document.querySelector('.sw-request-filters button.active').textContent,'Matches');assert.equal(messageOpened,null);
  await click(byText('Iniciar conversación'));assert.equal(messageOpened,'request-fixture');
  console.log('MATCHTER_REAL_SWIPE_UI_FIXTURE_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(output,{force:true})}
})().catch(e=>{console.error(e.stack);process.exit(1)});
