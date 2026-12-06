const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
const bundle=path.resolve('scripts/.approved-profile-smoke.cjs');
buildSync({stdin:{contents:"export {ClientProfile} from './client/src/features/auth/ClientProfile.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty','.js':'jsx','.webp':'dataurl','.png':'dataurl','.svg':'dataurl'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:bundle,logLevel:'silent'});
const dom=new JSDOM('<div id="root"></div>',{url:'https://matchter.example.invalid/',pretendToBeVisual:true});
Object.assign(global,{window:dom.window,document:dom.window.document,FileReader:dom.window.FileReader,FormData:dom.window.FormData,sessionStorage:dom.window.sessionStorage,localStorage:dom.window.localStorage,IS_REACT_ACT_ENVIRONMENT:true});
window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});window.HTMLElement.prototype.scrollIntoView=()=>{};
global.fetch=async url=>({ok:true,status:200,json:async()=>String(url).includes('/profiles/details')?{role:'Cliente',details:{city:'Temuco',specialty:'',bio:'',workMode:'',businessName:''}}:{}});
const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{ClientProfile}=require(bundle),root=createRoot(document.getElementById('root'));
const q=s=>document.querySelector(s),wait=()=>new Promise(r=>setTimeout(r,25));let opened=null,toggled=0;
const render=async(verification,reviews)=>{await act(async()=>{root.render(React.createElement(ClientProfile,{role:'Cliente',client:{getJWTToken:async()=>'aaa.bbb.ccc'},session:{user:{name:'Prueba Matchter',emailVerified:true}},verification,rating:reviews===null?null:{reviews},ready:true,blocked:false,open:false,onToggle:()=>toggled++,onOpen:s=>opened=s}));await wait()});await act(wait)};
const click=async s=>{assert.ok(q(s));await act(async()=>{q(s).click();await wait()})};
try{
 await render(null,null);
 assert.equal(q('.cp-adn-verification'),null);assert.equal(q('.cp-adn-verified-label'),null);assert.match(q('.cp-adn-person').textContent,/Prueba MatchterTemuco/);assert.doesNotMatch(q('.cp-adn-person').textContent,/Perfil de cliente/);
 assert.equal(q('.cp-adn-score').textContent,'—/5');assert.match(q('.cp-adn-active').textContent,/Navegando con perfil cliente/);
 await render({identityVerificationStatus:'verified'},[...Array(20).fill({score:5}),...Array(5).fill({score:4})]);
 assert.equal(q('.cp-adn-score').textContent,'4,8/5');assert.match(q('.cp-adn-rating-text').textContent,/25 calificaciones/);assert.equal(q('.cp-adn-verification').title,'Cuenta verificada');assert.equal(q('.cp-adn-verified-label').textContent,'Cuenta verificada');assert.equal(document.querySelectorAll('.cp-adn-verification').length,1);
 await click('.cp-adn-verification');assert.equal(opened,'verification');await click('.cp-adn-rating');assert.equal(opened,'ratings');await click('.cp-camera');assert.equal(opened,'photo');await click('.cp-switch');assert.equal(toggled,1);
 await render({identityVerificationStatus:'verified',profileVerificationStatus:'verified'},[...Array(7).fill({score:4}),...Array(3).fill({score:3})]);
 assert.equal(q('.cp-adn-score').textContent,'3,7/5');assert.equal(q('.cp-adn-verification').title,'Perfil verificado');assert.equal(q('.cp-adn-verified-label').textContent,'Perfil verificado');assert.equal(document.querySelectorAll('.cp-adn-verification').length,1);
 await render({profileVerificationStatus:'verified'},[{score:5}]);assert.equal(q('.cp-adn-score').textContent,'5,0/5');assert.equal(q('.cp-adn-verification'),null);
 await render({identityVerificationStatus:'pending'},[]);assert.equal(q('.cp-adn-score').textContent,'—/5');assert.equal(q('.cp-adn-verification'),null);assert.match(q('.cp-adn-rating-text').textContent,/Sin calificaciones aún/);
 const css=fs.readFileSync('client/src/features/auth/approvedProfileCard.css','utf8');assert.match(css,/\.cp-adn-score strong\{[^}]*color:#fff!important/);assert.match(css,/\.cp-adn-score>span\{[^}]*color:#fff!important/);assert.match(css,/min-width:100px/);
 console.log('MATCHTER_PROFILE_STATES_RATINGS_ACTIONS_OK');
}finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(bundle,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
