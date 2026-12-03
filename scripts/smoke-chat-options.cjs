const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
 const output=path.resolve('scripts/.chat-options-smoke.cjs');
 buildSync({stdin:{contents:"export {ChatOptions} from './client/src/features/auth/SwipeMedia.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:output,logLevel:'silent'});
 const dom=new JSDOM('<div id="header" style="overflow:auto;height:36px"><div id="root"></div></div><div id="outside"></div>',{pretendToBeVisual:true,url:'https://matchter.example.invalid/'});
 global.window=dom.window;global.document=dom.window.document;global.IS_REACT_ACT_ENVIRONMENT=true;
 Object.defineProperty(window,'innerWidth',{value:320,configurable:true});Object.defineProperty(window,'innerHeight',{value:280,configurable:true});
 window.HTMLElement.prototype.getBoundingClientRect=function(){return this.classList.contains('mt-chat-options-trigger')?{left:272,right:304,top:18,bottom:52,width:32,height:34}:{left:0,right:0,top:0,bottom:0,width:0,height:0}};
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{ChatOptions}=require(output);
 const root=createRoot(document.getElementById('root'));let toggled=null,workflow=null;
 try{
 await act(async()=>root.render(React.createElement(ChatOptions,{job:{privacy:true,changePrivacy:async v=>{toggled=v},openWorkflow:v=>{workflow=v},reportChat:async()=>{}}})));
 const trigger=document.querySelector('.mt-chat-options-trigger'),click=async el=>act(async()=>el.click()),popup=()=>document.querySelector('.mt-chat-options-floating');
 await click(trigger);assert.ok(popup());assert.equal(popup().parentElement,document.body);assert.equal(document.querySelector('#header .mt-chat-options-floating'),null);assert.equal(popup().style.top,'57px');assert.equal(popup().style.maxHeight,'215px');assert.ok(parseFloat(popup().style.left)>=8);assert.ok(parseFloat(popup().style.left)+parseFloat(popup().style.width)<=312);
 const sheet=fs.readFileSync('client/src/features/auth/swipeMedia.css','utf8');assert.match(sheet,/mt-chat-options-menu\.mt-chat-options-floating\{[^}]*position:fixed[^}]*overflow-y:auto[^}]*overscroll-behavior:contain/);
 await click(popup().querySelector('[role="switch"]'));assert.equal(toggled,false);assert.ok(popup());
 await act(async()=>document.getElementById('outside').dispatchEvent(new window.Event('pointerdown',{bubbles:true})));assert.equal(popup(),null);
 await click(trigger);await act(async()=>document.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true})));assert.equal(popup(),null);
 await click(trigger);await click([...popup().querySelectorAll('button')].find(b=>b.textContent==='Reportar conversación'));assert.ok(popup().querySelector('form'));assert.equal(popup().parentElement,document.body);await click([...popup().querySelectorAll('button')].find(b=>b.textContent==='Cancelar'));assert.equal(popup(),null);
 await click(trigger);await click([...popup().querySelectorAll('button')].find(b=>b.textContent==='Ver proyecto asociado'));assert.equal(workflow,'agreement');assert.equal(popup(),null);
 console.log('MATCHTER_CHAT_OPTIONS_PORTAL_SCROLL_FIXTURE_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(output,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
