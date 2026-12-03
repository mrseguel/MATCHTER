const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
 const output=path.resolve('scripts/.message-context-smoke.cjs');
 buildSync({stdin:{contents:"export {ChatMessageFrame,ChatMediaComposer,ChatEditingScope} from './client/src/features/auth/SwipeMedia.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:output,logLevel:'silent'});
 const dom=new JSDOM('<div id="root"></div><div id="outside"></div>',{pretendToBeVisual:true,url:'https://matchter.example.invalid/'});
 global.window=dom.window;global.document=dom.window.document;global.Event=dom.window.Event;global.IS_REACT_ACT_ENVIRONMENT=true;
 Object.defineProperty(window,'innerWidth',{value:320});Object.defineProperty(window,'innerHeight',{value:300});
 window.HTMLElement.prototype.getBoundingClientRect=function(){return {left:150,right:300,top:100,bottom:140,width:150,height:40}};
 const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{ChatMessageFrame,ChatMediaComposer,ChatEditingScope}=require(output),root=createRoot(document.getElementById('root'));
 const m={id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',kind:'text',me:true,body:'Mensaje QA',createdAt:new Date().toISOString()};
 const menu=()=>document.querySelector('.mt-message-context'),bubble=()=>document.querySelector('.mt-message-press-target'),click=async el=>act(async()=>el.click());
 const pointer=(type,x=100)=>new window.MouseEvent(type,{bubbles:true,button:0,clientX:x,clientY:100});
 const press=async()=>act(async()=>{bubble().dispatchEvent(pointer('pointerdown'));await new Promise(r=>setTimeout(r,560));bubble().dispatchEvent(pointer('pointerup'))});
 let sent=0,saved=[];
 const render=async me=>act(async()=>root.render(React.createElement(ChatEditingScope,{key:String(me)},React.createElement(ChatMessageFrame,{m:{...m,me},onEdit:async(id,body)=>saved.push({id,body}),onReport:async()=>{}},React.createElement('span',null,'Mensaje QA')),React.createElement(ChatMediaComposer,{sendText:async()=>{sent++},sendMedia:async()=>{sent++}}))));
 const input=()=>document.querySelector('.mt-chat-composer textarea');
 const change=async(value)=>act(async()=>{Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype,'value').set.call(input(),value);input().dispatchEvent(new window.Event('input',{bubbles:true}));});

 try{
 await render(true);assert.equal(document.querySelector('.mt-message-edit'),null);await act(async()=>{bubble().dispatchEvent(pointer('pointerdown'));bubble().dispatchEvent(pointer('pointermove',130));await new Promise(r=>setTimeout(r,550))});assert.equal(menu(),null);
 await press();assert.equal(menu().parentElement,document.body);assert.deepEqual([...menu().querySelectorAll('button')].map(x=>x.textContent),['Editar','Copiar']);assert.equal(menu().style.width,'184px');assert.ok(parseFloat(menu().style.left)>=8);
 await click(menu().querySelector('button'));assert.equal(menu(),null);assert.equal(input().getAttribute('aria-label'),'Editar mensaje');assert.equal(input().value,'Mensaje QA');assert.equal(document.querySelector('.mt-message-frame form'),null);assert.equal(document.querySelectorAll('textarea').length,1);assert.equal(document.querySelector('.mt-chat-plus'),null);assert.equal(document.querySelector('[aria-label="Confirmar edición"]').disabled,true);
 await click(document.querySelector('[aria-label="Cancelar edición"]'));assert.equal(input().getAttribute('aria-label'),'Escribe un mensaje');assert.ok(document.querySelector('.mt-chat-plus'));assert.equal(saved.length,0);
 await press();await click(menu().querySelector('button'));await change('Mensaje corregido');assert.equal(document.querySelector('[aria-label="Confirmar edición"]').disabled,false);await click(document.querySelector('[aria-label="Confirmar edición"]'));assert.deepEqual(saved,[{id:m.id,body:'Mensaje corregido'}]);assert.equal(sent,0);assert.equal(input().getAttribute('aria-label'),'Escribe un mensaje');assert.ok(document.querySelector('.mt-chat-plus'));console.log('MATCHTER_INLINE_COMPOSER_EDIT_FIXTURE_OK');
 await render(false);await act(async()=>bubble().dispatchEvent(new window.MouseEvent('contextmenu',{bubbles:true,cancelable:true})));assert.deepEqual([...menu().querySelectorAll('button')].map(x=>x.textContent),['Copiar','Denunciar']);
 await act(async()=>document.getElementById('outside').dispatchEvent(pointer('pointerdown')));assert.equal(menu(),null);await press();await click([...menu().querySelectorAll('button')].find(x=>x.textContent==='Denunciar'));assert.ok(document.querySelector('section[aria-label="Denunciar"]'));assert.equal(menu(),null);
 console.log('MATCHTER_MESSAGE_CONTEXT_COMPACT_LONGPRESS_FIXTURE_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(output,{force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
