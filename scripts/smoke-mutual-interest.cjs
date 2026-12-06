// Browser-like regression test with synthetic API fixtures. No writes to Neon.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
 const bundle=path.resolve('scripts/.mutual-interest-smoke.cjs');
 buildSync({stdin:{contents:"export {RealSwipe} from './client/src/features/auth/RealSwipe.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty','.js':'jsx','.webp':'dataurl','.png':'dataurl','.svg':'dataurl'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:bundle,logLevel:'silent'});
 const dom=new JSDOM('<div id="left"></div><div id="root"></div>',{url:'https://matchter.example.invalid/',pretendToBeVisual:true});
 global.window=dom.window;global.document=dom.window.document;global.FormData=dom.window.FormData;global.sessionStorage=dom.window.sessionStorage;global.localStorage=dom.window.localStorage;global.IS_REACT_ACT_ENVIRONMENT=true;
 window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});window.HTMLElement.prototype.scrollIntoView=()=>{};
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{RealSwipe}=require(bundle);
 const projectId='11111111-1111-4111-8111-111111111111',req='22222222-2222-4222-8222-222222222222',unrelated='33333333-3333-4333-8333-333333333333';
 const details={projectTitle:'Ampliación QA',description:'Construcción en madera',specifications:'Terminaciones',location:'Temuco',budget:8500000};
 let status='pending',changed=false,stale=false,include=true,role='Profesional',calls=[],opened=null;
 global.fetch=async(url,opts={})=>{
  const u=new URL(url,'https://matchter.example.invalid'),route=u.pathname.split('/').pop(),body=opts.body?JSON.parse(opts.body):null;calls.push({route,body,focus:u.searchParams.get('requestId')});
  let data={},ok=true;
  if(route==='own')data={card:{city:'Temuco'}};
  else if(route==='details')data={role,details:{city:'Temuco',specialty:'Electricidad',bio:'',workMode:'',businessName:''}};
  else if(route==='project-cards')data={projects:[{id:projectId,published:true,category:'Remodelación',targetRole:'Todos',details,incomingRequestId:include&&status==='pending'?req:null,incomingRequestChanged:changed}]};
  else if(route==='requests')data={requests:[{id:unrelated,status:'pending',direction:'incoming',details:{...details,projectTitle:'Ampliación QA'}},{id:req,status,direction:'incoming',details:{...details,publicProjectId:projectId}}]};
  else if(route==='respond'){assert.equal(body.role,role);assert.equal(body.requestId,req);assert.equal(body.decision,'accepted');if(stale&&body.projectId){status='accepted';ok=false;data={message:'Solicitud no disponible o ya respondida'}}else{if(body.projectId)assert.equal(body.projectId,projectId);status='accepted';data={request:{id:req,status},match:{id:req,requestId:req}}}}
  else if(route==='project-interest')throw Error('Must not create second request');
  else{ok=false;data={message:'Fixture sin datos'};}
  return {ok,status:ok?200:409,json:async()=>data};
 };
 const root=createRoot(document.getElementById('root')),client={getJWTToken:async()=>'aaa.bbb.ccc'};
 const wait=()=>new Promise(r=>setTimeout(r,35));
 const click=async(el)=>{assert.ok(el,'Missing UI action');await act(async()=>{el.click();await wait()});await act(wait)};
 const $=s=>document.querySelector(s),by=t=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===t);
 async function render(key,newRole='Profesional',options={}){role=newRole;status='pending';changed=!!options.changed;stale=!!options.stale;include=options.include!==false;calls=[];opened=null;sessionStorage.clear();await act(async()=>{root.render(React.createElement(RealSwipe,{key,client,role,headerLeft:document.getElementById('left'),onOpenMessages:id=>opened=id}));await wait()});await act(wait)}
 try{
  await render('review','Maestro o contratista');
  assert.ok($('.sw-live-card'));assert.ok($('.mt-interest-shade'));assert.ok($('.mt-interest-heart svg'));assert.ok($('#root').hasAttribute('inert'));assert.match($('.mt-interest-modal').textContent,/Ampliación QA/);
  await click($('[aria-label="Cerrar aviso"]'));assert.equal($('.mt-interest-modal'),null);assert.equal($('#root').hasAttribute('inert'),false);assert.ok($('.mt-interest-indicator'));assert.equal(calls.filter(x=>x.route==='respond').length,0);
  await click($('[aria-label="Pasar"]'));assert.equal($('.mt-interest-modal'),null);assert.equal(calls.filter(x=>x.route==='respond').length,0);
  await click($('[aria-label="Volver al perfil anterior"]'));assert.ok($('.mt-interest-indicator'));assert.equal($('.mt-interest-modal'),null);
  await click($('.mt-interest-indicator'));assert.equal(calls.filter(x=>x.route==='requests').at(-1).focus,req);assert.equal(document.activeElement?.dataset.requestId,req);
  await click($('[data-request-id="'+req+'"] .mt-rq-accept'));assert.equal(calls.filter(x=>x.route==='respond').length,1);assert.equal(calls.filter(x=>x.route==='respond')[0].body.projectId,undefined);assert.ok($('.sw-live-overlay .mt'));const next=$('.sw-live-overlay .mt [data-mt-match-next="true"]');assert.ok(next?.textContent.trim(),'Match continuation must be visible');console.log('MATCHTER_MATCH_NEXT_CONTROL '+next.textContent.trim());await click(next);assert.equal(opened,req);assert.equal($('.sw-live-overlay .mt'),null);console.log('MATCHTER_MATCH_NEXT_CHAT_ROUTE_OK');
  await render('modal-review','Empresa');await click(by('Revisar solicitud'));assert.equal(calls.filter(x=>x.route==='requests').at(-1).focus,req);assert.equal(document.activeElement?.dataset.requestId,req);assert.equal(calls.filter(x=>x.route==='respond').length,0);console.log('MATCHTER_MODAL_REVIEW_ROUTE_OK');
  await render('direct','Profesional');await click(by('Continuar explorando'));await click($('[aria-label="Me interesa"]'));assert.equal(calls.filter(x=>x.route==='respond').length,1);assert.equal(calls.find(x=>x.route==='respond').body.projectId,projectId);assert.equal($('.request-form'),null);assert.ok($('.sw-live-overlay .mt'));assert.equal(calls.filter(x=>x.route==='project-interest').length,0);
  await render('changed','Empresa',{changed:true});assert.match($('.mt-interest-modal').textContent,/actualizó/);await click(by('Continuar explorando'));await click($('[aria-label="Me interesa"]'));assert.equal(calls.filter(x=>x.route==='respond').length,0);assert.equal(calls.filter(x=>x.route==='requests').at(-1).focus,req);assert.ok($('[data-request-id="'+req+'"] .mt-rq-accept'));
  await render('stale','Empresa',{stale:true});await click(by('Continuar explorando'));await click($('[aria-label="Me interesa"]'));assert.equal(calls.filter(x=>x.route==='respond').length,1);assert.equal($('.sw-live-overlay .mt'),null);assert.ok($('[data-request-id="'+req+'"]'));assert.match($('[data-request-id="'+req+'"]').textContent,/Match confirmado/);
  await render('normal','Profesional',{include:false});assert.equal($('.mt-interest-modal'),null);assert.equal($('.mt-interest-indicator'),null);await click($('[aria-label="Me interesa"]'));assert.ok($('.request-form'));assert.equal(calls.filter(x=>x.route==='respond').length,0);
  console.log('MATCHTER_MUTUAL_INTEREST_DOM_ROUTES_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(bundle,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
