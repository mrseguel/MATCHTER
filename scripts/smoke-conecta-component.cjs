const {JSDOM}=require('jsdom'),{buildSync}=require('esbuild'),assert=require('node:assert/strict'),fs=require('node:fs');
const dom=new JSDOM('<div id="root"></div>',{url:'https://conecta.test/',pretendToBeVisual:true});
global.window=dom.window;global.document=dom.window.document;global.localStorage=dom.window.localStorage;global.IS_REACT_ACT_ENVIRONMENT=true;
global.requestAnimationFrame=fn=>setTimeout(()=>fn(performance.now()),12);global.cancelAnimationFrame=clearTimeout;
Object.defineProperty(dom.window.HTMLElement.prototype,'clientHeight',{get(){return 500}});
dom.window.HTMLElement.prototype.scrollTo=function(o){this.scrollTop=o.top;this.dispatchEvent(new dom.window.Event('scroll'))};
const outfile='scripts/.conecta-component-test.cjs';
buildSync({entryPoints:['client/src/features/auth/ConectaFeed.jsx'],bundle:true,platform:'node',format:'cjs',external:['react','react-dom'],loader:{'.css':'empty'},outfile,logLevel:'silent'});
const React=require('react'),{act}=React,{createRoot}=require('react-dom/client'),{ConectaFeed}=require('./.conecta-component-test.cjs');
let changes=[],decisions=0,dismissed=0;
const cards=[{id:'a'},{id:'b'},{id:'c'}];const root=createRoot(document.getElementById('root'));
function App({account}){const [index,setIndex]=React.useState(0);return React.createElement(ConectaFeed,{accountId:account,cards,index,onIndex:i=>{changes.push(i);setIndex(i)},onTutorialClose:()=>dismissed++,renderCard:c=>React.createElement('button',{onClick:()=>{decisions++;setIndex(Math.min(cards.findIndex(p=>p.id===c.id)+1,2))}},c.id)})}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{try{
 await act(async()=>root.render(React.createElement(App,{account:'test-a'})));
 assert.ok(document.querySelector('[role=dialog]'));
 assert.equal(document.querySelectorAll('.cn-demo-page').length,2);
 assert.equal(document.querySelector('.cn-hint'),null);
 await act(async()=>document.querySelector('.cn-ok').click());
 assert.equal(dismissed,1);assert.equal(document.querySelector('[role=dialog]'),null);
 assert.equal(document.querySelectorAll('.cn-hint').length,2);
 assert.equal(localStorage.getItem('matchter:conecta-tutorial:v1:test-a'),'1');
 const sc=document.querySelector('.cn-feed'),pages=()=>Array.from(sc.children);
 function ptr(target,type,x,y,id=1){const e=new dom.window.MouseEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,button:0});Object.defineProperty(e,'pointerId',{value:id});target.dispatchEvent(e)}
 async function gesture(y1,y2,x2=100,cancel=false){
  await act(async()=>{ptr(sc,'pointerdown',100,y1);ptr(sc,'pointermove',x2,y2);await sleep(25)});
  if(Math.abs(y1-y2)>50&&x2===100)assert.ok(pages().some(p=>p.style.transform.includes('rotateX')),'depth during drag');
  await act(async()=>{ptr(sc,cancel?'pointercancel':'pointerup',x2,y2);await sleep(640)});
 }
 assert.equal(pages()[0].style.transform,'none');
 assert.equal(pages()[1].style.visibility,'hidden');
 assert.equal(pages()[2].style.visibility,'hidden');
 function touch(type,y,x=100){
 const t={identifier:77,clientX:x,clientY:y},e=new dom.window.Event(type,{bubbles:true,cancelable:true});
 Object.defineProperties(e,{touches:{value:type==='touchend'||type==='touchcancel'?[]:[t]},changedTouches:{value:[t]}});
 pages()[0].querySelector('button').dispatchEvent(e);return e;
 }
 await act(async()=>{touch('touchstart',400);assert.equal(touch('touchmove',330).defaultPrevented,true);await sleep(25)});
 assert.equal(pages()[0].getAttribute('aria-hidden'),'false');
 await act(async()=>{touch('touchend',330);await sleep(640)});
 assert.equal(changes.at(-1),1);assert.equal(decisions,0);
 assert.equal(pages()[2].style.visibility,'hidden');
 // Return using native touch (dispatch from the current card).
 function backTouch(type,y){const t={identifier:78,clientX:100,clientY:y},e=new dom.window.Event(type,{bubbles:true,cancelable:true});Object.defineProperties(e,{touches:{value:type==='touchend'?[]:[t]},changedTouches:{value:[t]}});pages()[1].querySelector('button').dispatchEvent(e);return e;}
 await act(async()=>{backTouch('touchstart',200);assert.equal(backTouch('touchmove',270).defaultPrevented,true);backTouch('touchend',270);await sleep(640)});
 assert.equal(changes.at(-1),0);assert.equal(decisions,0);
 await gesture(400,200);assert.equal(changes.at(-1),1);assert.equal(decisions,0);
 assert.equal(pages()[1].style.transform,'none');assert.equal(pages()[0].style.opacity,'0');
 await gesture(200,400);assert.equal(changes.at(-1),0);assert.equal(decisions,0);
 await gesture(400,395,200);assert.equal(changes.at(-1),0);
 await gesture(400,200,100,true);assert.equal(changes.at(-1),0);
 await act(async()=>{sc.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true}));await sleep(640)});
 assert.equal(changes.at(-1),1);assert.equal(decisions,0);
 await act(async()=>pages()[1].querySelector('button').click());
 await act(async()=>await sleep(640));
 assert.equal(decisions,1);assert.equal(pages()[2].style.transform,'none');
 await act(async()=>{sc.dispatchEvent(new dom.window.WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true}));await sleep(640)});
 assert.equal(changes.at(-1),1);assert.equal(decisions,1);
 await act(async()=>{await sleep(3100)});
 assert.equal(document.querySelector('.cn-hint'),null);
 await act(async()=>root.render(null));await act(async()=>root.render(React.createElement(App,{account:'test-a'})));
 assert.equal(document.querySelector('[role=dialog]'),null);
 await act(async()=>root.render(React.createElement(App,{account:'test-b'})));assert.ok(document.querySelector('[role=dialog]'));
 await act(async()=>document.querySelector('.cn-close').click());assert.equal(dismissed,2);
 console.log('CONECTA_DEPTH_COMPONENT_TEST_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(outfile,{force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
