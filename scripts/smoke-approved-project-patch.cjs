const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
const bundle=path.resolve('scripts/.approved-project-patch-smoke.cjs');
buildSync({stdin:{contents:"export {ProjectSummary,PublicProjectForm} from './client/src/features/auth/PublicSwipeProjects.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty','.js':'jsx','.webp':'dataurl','.png':'dataurl','.svg':'dataurl'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:bundle,logLevel:'silent'});
const dom=new JSDOM('<div id="root"></div>',{url:'https://matchter.example.invalid/',pretendToBeVisual:true});
Object.assign(global,{window:dom.window,document:dom.window.document,FileReader:dom.window.FileReader,FormData:dom.window.FormData,sessionStorage:dom.window.sessionStorage,localStorage:dom.window.localStorage,IS_REACT_ACT_ENVIRONMENT:true});
const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{ProjectSummary,PublicProjectForm}=require(bundle),root=createRoot(document.getElementById('root'));
const q=s=>document.querySelector(s),wait=()=>new Promise(r=>setTimeout(r,20));
try{
await act(async()=>{root.render(React.createElement(ProjectSummary,{project:{id:'p',title:'Remodelación de living y cocina',zone:'Temuco',description:'Descripción original',specifications:'LEGADO NO MOSTRAR',budget:350000,area:'45',timeline:'30 días',targetRole:'Maestro o contratista'}}));await wait()});
assert.equal(q('.mt-detail-hero h2').textContent,'Remodelación de living y cocina');assert.ok(q('.mt-detail-eyebrow'));assert.match(q('.mt-detail-metrics').textContent,/45 m²/);assert.match(q('.mt-detail-description').textContent,/Descripción original/);assert.doesNotMatch(q('.mt-detail-description').textContent,/Especificaciones|LEGADO NO MOSTRAR/);
let saved;const publication={id:'p',category:'Otros',targetRole:'Todos',details:{projectTitle:'Remodelación de living y cocina',description:'Descripción original',specifications:'LEGADO NO MOSTRAR',location:'Temuco',budget:350000,area:'45 m²',timeline:'30 días'}};
await act(async()=>{root.render(React.createElement(PublicProjectForm,{project:publication,role:'Cliente',busy:false,onSubmit:async x=>{saved=x}}));await wait()});
const f=q('.mt-publication-adn'),area=f.elements.namedItem('area');assert.equal(f.querySelectorAll('.mt-pub-section').length,4);assert.equal(area.type,'number');assert.equal(area.value,'45');assert.equal(q('.sw-project-area-field span').textContent,'m²');assert.equal(f.elements.namedItem('specifications'),null);
await act(async()=>{Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set.call(area,'62.5');area.dispatchEvent(new window.Event('input',{bubbles:true}));await wait()});
await act(async()=>{f.querySelector('input[type=checkbox]').click();f.dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}));await wait()});
assert.equal(saved.area,'62.5 m²');assert.equal(saved.title,publication.details.projectTitle);
console.log('MATCHTER_APPROVED_PROJECT_DETAIL_AND_FORM_DOM_OK');
}finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(bundle,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
