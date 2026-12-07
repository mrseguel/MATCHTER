const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
 const bundle=path.resolve('scripts/.home-experience-smoke.cjs');
 buildSync({stdin:{contents:"export {ApprovedWelcome,ApprovedHomeSettings,ApprovedProfileSelector} from './client/src/features/auth/experience/ApprovedHomeExperience.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:bundle,logLevel:'silent'});
 const dom=new JSDOM('<div id="root"></div>',{url:'https://matchter.example.invalid/',pretendToBeVisual:true});
 Object.assign(global,{window:dom.window,document:dom.window.document,IS_REACT_ACT_ENVIRONMENT:true});
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{ApprovedWelcome,ApprovedHomeSettings,ApprovedProfileSelector}=require(bundle),root=createRoot(document.getElementById('root'));
 const mount=async(C,props)=>act(async()=>root.render(React.createElement(C,props)));
 const click=async(selector)=>act(async()=>{const b=document.querySelector(selector);assert.ok(b);b.click()});
 const buttons=()=>[...document.querySelectorAll('button')];
 let chosen=null;
 try{
 await mount(ApprovedWelcome,{available:['swipe','works','play','social'],onComplete:async v=>{chosen=v}});
 assert.equal(document.querySelectorAll('.mx-choice').length,5);assert.ok(document.querySelector('.mx-folder'));assert.ok(document.querySelector('.mx-checkbadge'));await click('.mx-choice:nth-of-type(2)');await click('.mx-primary');assert.equal(chosen,'swipe');
 await mount(ApprovedProfileSelector,{owner:true,professional:true,value:'social',onChange:v=>chosen=v});assert.equal(buttons().length,3);await click('.mx-profile-switch button:nth-child(2)');assert.equal(chosen,'professional');
 await mount(ApprovedProfileSelector,{owner:false,professional:true,value:'social',onChange:v=>chosen=v});assert.equal(buttons().length,2);assert.doesNotMatch(document.body.textContent,/Mi cuenta/);
 await mount(ApprovedHomeSettings,{value:'swipe',available:['swipe','projects','account'],onSave:async v=>{chosen=v}});assert.equal(document.querySelectorAll('.mx-option').length,8);assert.equal(document.querySelector('.mx-option:nth-child(2)').disabled,true);await click('.mx-option:nth-child(4)');await click('.mx-primary');assert.equal(chosen,'projects');assert.match(document.querySelector('[role=status]').textContent,/Mis proyectos/);
 const css=fs.readFileSync('client/src/features/auth/experience/homeExperience.css','utf8');assert.match(css,/h2\{[^}]*-webkit-text-fill-color:#152e50!important/);assert.match(css,/height:39px!important/);
 console.log('MATCHTER_HOME_EXPERIENCE_COMPONENT_SMOKE_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(bundle,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
