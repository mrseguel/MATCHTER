const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
 const bundle=path.resolve('scripts/.social-profile-smoke.cjs');
 buildSync({stdin:{contents:"export {PublicIdentityScreen} from './client/src/features/auth/experience/PublicIdentityScreen.jsx';export {ApprovedHomeSettings,HomeSettingsEntry} from './client/src/features/auth/experience/ApprovedHomeExperience.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty','.js':'jsx','.webp':'dataurl','.png':'dataurl','.svg':'dataurl'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:bundle,logLevel:'silent'});
 const dom=new JSDOM('<div id="root"></div>',{url:'https://matchter.example.invalid/',pretendToBeVisual:true});Object.assign(global,{window:dom.window,document:dom.window.document,IS_REACT_ACT_ENVIRONMENT:true});
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{PublicIdentityScreen,ApprovedHomeSettings,HomeSettingsEntry}=require(bundle),root=createRoot(document.getElementById('root'));
 const role='Maestro o contratista',details={displayName:'Perfil de prueba',handle:'prueba',city:'Temuco',bio:'Presentación',specialty:'Construcción',experience:'Empresa de prueba',training:'',years:5,published:true,showProjects:false};
 const profile={id:'00000000-0000-4000-8000-000000000001',role,own:true,published:true,details,photos:[],projects:[],followers:0,following:0,followed:false,videoCount:null,score:null,completed:null};
 global.fetch=async url=>({ok:true,json:async()=>({...profile,own:!String(url).includes('profileId=')})});
 const client={getJWTToken:async()=>'aaa.bbb.ccc'},wait=()=>new Promise(r=>setTimeout(r,20));
 const mount=async target=>{await act(async()=>{root.render(React.createElement(PublicIdentityScreen,{key:target||'own',client,role,targetId:target}));await wait()});await act(wait)};
 const click=async selector=>act(async()=>{assert.ok(document.querySelector(selector));document.querySelector(selector).click();await wait()});
 try{
 await mount(null);assert.equal(document.querySelectorAll('.msp-social-tabs [role=tab]').length,4);assert.ok(document.querySelector('.msp-cover .mx-profile-switch'));assert.ok(document.querySelector('.msp-add-highlight'));await click('.msp-add-highlight');assert.ok(document.querySelector('.msp-highlight-editor'));await click('.msp-highlight-editor .msp-secondary');assert.equal(document.querySelectorAll('.mx-profile-switch button').length,3);assert.match(document.body.textContent,/Un nuevo creador está por llegar/);await click('.mx-profile-switch button:nth-child(2)');assert.match(document.body.textContent,/Experiencia laboral/);assert.match(document.body.textContent,/Empresa de prueba/);await click('.msp-actions .msp-primary');assert.ok(document.querySelector('.msp-editor'));await mount('00000000-0000-4000-8000-000000000002');assert.equal(document.querySelectorAll('.mx-profile-switch button').length,2);assert.doesNotMatch(document.body.textContent,/Mi cuenta|Editar perfil/);assert.equal(document.querySelector('.msp-add-highlight'),null);assert.equal(document.querySelectorAll('.msp-social-tabs [role=tab]').length,2);
 let selected=null,done=0;
 await act(async()=>root.render(React.createElement(ApprovedHomeSettings,{value:'swipe',available:['swipe','social','account'],onSave:async v=>{selected=v},onDone:()=>done++})));
 assert.equal(document.querySelectorAll('.mx-radio,.mx-primary').length,0);await click('.mx-option:nth-child(5)');assert.equal(selected,'social');assert.equal(done,1);
 await act(async()=>root.render(React.createElement(HomeSettingsEntry,{value:'social',onOpen:()=>{}})));assert.match(document.querySelector('.mt-home-entry').textContent,/Mi perfil social/i);
 console.log('MATCHTER_FINAL_SOCIAL_REFINEMENTS_SMOKE_OK');console.log('MATCHTER_SOCIAL_PROFILE_COMPONENT_SMOKE_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(bundle,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
