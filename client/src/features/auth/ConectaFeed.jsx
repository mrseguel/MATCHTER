import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowUp,ArrowDown,ArrowUpDown,Check,X} from 'lucide-react'
import {boundedIndex,tutorialKey,CONECTA_TRANSITION_MS,clamp,easeDeck,deckPose,dragTarget,settleDuration} from './conectaNavigation.mjs'
import './conecta.css'

function Avatar({helmet=false}){
 const id=React.useId().replace(/:/g,'')
 return <svg viewBox="0 0 130 110" width="112" height="95" aria-hidden="true">
 <defs><radialGradient id={id+'skin'} cx=".35" cy=".25" r=".9"><stop stopColor="#f3d7bf"/><stop offset="1" stopColor="#b77e60"/></radialGradient><linearGradient id={id+'shirt'} x2="1" y2="1"><stop stopColor={helmet?'#6087a5':'#7e9b8a'}/><stop offset="1" stopColor={helmet?'#1b354e':'#365749'}/></linearGradient><linearGradient id={id+'hat'} x2=".8" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#b8cbd9"/></linearGradient></defs>
 <path d="M15 110v-11q0-30 50-30t50 30v11" fill={'url(#'+id+'shirt)'}/>
 <rect x="54" y="62" width="22" height="23" rx="8" fill={'url(#'+id+'skin)'}/>
 <ellipse cx="65" cy="46" rx="27" ry="32" fill={'url(#'+id+'skin)'}/>
 {helmet?<><path d="M35 34Q35 3 65 3t30 31Z" fill={'url(#'+id+'hat)'}/><rect x="28" y="31" width="74" height="8" rx="4" fill={'url(#'+id+'hat)'}/></>:<path d="M38 42Q25 8 57 9Q92-4 96 37l-8 7-5-19Q63 35 44 24Z" fill="#504237"/>}
 <path d="M48 45q5-3 10 0m14 0q5-3 10 0" stroke="#795743" strokeWidth="1.5" fill="none"/>
 <ellipse cx="53" cy="50" rx="3" ry="3.7" fill="#36444d"/><ellipse cx="77" cy="50" rx="3" ry="3.7" fill="#36444d"/>
 <path d="M65 51l-2 9h4" stroke="#a77056" fill="none"/><path d="M57 65q8 8 16 0" fill="#9b5948"/><path d="M59 65h12q-6 4-12 0" fill="#fff"/>
 </svg>
}
function DemoCard({helmet,name,role}){
 return <div className="cn-demo-page"><div className="cn-demo-card"><div className={'cn-avatar '+(helmet?'cn-avatar-blue':'cn-avatar-green')}><Avatar helmet={helmet}/></div><strong>{name}</strong><small>{role}</small></div><div className="cn-demo-actions"><span>Pasar</span><span>Me interesa</span></div></div>
}
export function ConectaTutorial({onClose}){
 const ok=useRef(null),close=useRef(null);
 useEffect(()=>{const previous=document.activeElement;ok.current?.focus();return()=>previous?.focus?.()},[]);
 function keys(e){if(e.key==='Escape'){e.preventDefault();onClose()}if(e.key==='Tab'){e.preventDefault();(document.activeElement===ok.current?close:ok).current?.focus()}}
 return createPortal(<div className="cn-tutorial-layer"><section className="cn-tutorial" role="dialog" aria-modal="true" aria-labelledby="cn-tutorial-title" onKeyDown={keys}>
 <button ref={close} className="cn-close" type="button" aria-label="Cerrar bienvenida" onClick={onClose}><X size={18}/></button>
 <div className="cn-tutorial-header"><svg viewBox="0 0 48 48" width="43" height="43" aria-hidden="true"><rect x="19" y="9" width="24" height="33" rx="6" fill="#ffc58b" transform="rotate(8 31 25)"/><rect x="6" y="5" width="24" height="33" rx="6" fill="#ed7925" transform="rotate(-8 18 21)"/><rect x="10" y="9" width="16" height="25" rx="3" stroke="#fff9" fill="none" transform="rotate(-8 18 21)"/></svg><h2 id="cn-tutorial-title">Así funciona Conecta</h2><p>Descubre personas a tu ritmo.</p></div>
 <div className="cn-demo-stage" aria-hidden="true"><div className="cn-demo-window"><div className="cn-demo-track"><DemoCard helmet name="Carlos Muñoz" role="Maestro independiente"/><DemoCard name="Andrés Silva" role="Profesional eléctrico"/></div></div></div>
 <div className="cn-tutorial-body"><div className="cn-tutorial-row"><span><ArrowUpDown size={17}/></span><div><b>Explora libremente</b><p>Desliza hacia arriba o abajo. Puedes volver a cualquier tarjeta.</p></div></div><div className="cn-tutorial-row"><span><Check size={17}/></span><div><b>Tú decides cuándo actuar</b><p>Deslizar solo sirve para navegar. Utiliza Pasar o Me interesa para decidir.</p></div></div>
 <button ref={ok} className="cn-ok" type="button" onClick={onClose}>Entendido</button></div></section></div>,document.querySelector('.mt-functional-shell')||document.getElementById('root')||document.body)
}

export function ConectaFeed({cards,index,onIndex,renderCard,disabled=false,accountId,onTutorialClose}){
 const sc=useRef(null),hintTimer=useRef(null),position=useRef(index),committed=useRef(index),goal=useRef(index),frame=useRef(0),drag=useRef(null),suppress=useRef(false),wheelAt=useRef(-Infinity),listRef=useRef(''),readyRef=useRef(false),latest=useRef(null)
 const touchHandlers=useRef(null),moving=useRef(false),height=useRef(1),painted=useRef(new Set()),reducedRef=useRef(false),pendingPaint=useRef(null),dragFrame=useRef(0);
 const [hints,setHints]=useState(false),[tutorial,setTutorial]=useState(false),[booted,setBooted]=useState(false)
 const key=tutorialKey(accountId),deckIndex=boundedIndex(index,cards.length),locked=disabled||tutorial;
 const signature=cards.map(c=>c.id).join('|');
 latest.current={count:cards.length,onIndex,locked,index:deckIndex};
 const reduced=()=>reducedRef.current;
 function stop(){if(frame.current){cancelAnimationFrame(frame.current);frame.current=0}if(dragFrame.current){cancelAnimationFrame(dragFrame.current);dragFrame.current=0}pendingPaint.current=null}
 function measure(){height.current=sc.current?.clientHeight||1}
 function paint(value,reset=false){
   const node=sc.current;if(!node)return;
   position.current=value;
   const h=height.current,r=reduced(),next=new Set([Math.floor(value),Math.ceil(value)].filter(i=>i>=0&&i<node.children.length));
   const indices=reset?Array.from({length:node.children.length},(_,i)=>i):new Set([...painted.current,...next]);
   for(const i of indices){
     const page=node.children[i];if(!page)continue;
     const pose=deckPose(i-value,h,r);
     page.style.visibility=pose.visible?'visible':'hidden';
     page.style.transform=pose.transform;page.style.opacity=String(pose.opacity);
     page.style.willChange=next.has(i)?'transform, opacity':'auto';
   }
   painted.current=next;
 }
 function queuePaint(value){
   pendingPaint.current=value;
   if(dragFrame.current)return;
   dragFrame.current=requestAnimationFrame(()=>{
     dragFrame.current=0;
     const value=pendingPaint.current;pendingPaint.current=null;
     if(value!=null)paint(value);
   });
 }
 function flushPaint(){
   if(dragFrame.current){cancelAnimationFrame(dragFrame.current);dragFrame.current=0}
   const value=pendingPaint.current;pendingPaint.current=null;
   if(value!=null)paint(value);
 }
 function finish(to,notify){
   stop();goal.current=to;committed.current=to;paint(to);moving.current=false;
   if(notify&&latest.current.index!==to)latest.current.onIndex(to);
 }
 function go(value,notify=true){
   flushPaint();const to=boundedIndex(value,latest.current.count),from=position.current;
   stop();goal.current=to;
   if(reduced()||Math.abs(from-to)<.0001){finish(to,notify);return}
   moving.current=true;
   const start=performance.now(),duration=settleDuration(to-from);
   function tick(now){
     const t=clamp((now-start)/duration,0,1);
     paint(from+(to-from)*easeDeck(t));
     if(t<1)frame.current=requestAnimationFrame(tick);else finish(to,notify);
   }
   frame.current=requestAnimationFrame(tick);
 }
 useEffect(()=>{
   let seen=false;if(key)try{seen=localStorage.getItem(key)==='1'}catch{}
   setTutorial(!!key&&!seen);setBooted(true);
   return()=>clearTimeout(hintTimer.current)
 },[key]);
 useEffect(()=>{
   if(!booted||tutorial)return;
   setHints(true);hintTimer.current=setTimeout(()=>setHints(false),3000);
   return()=>clearTimeout(hintTimer.current)
 },[booted,tutorial]);
 function dismiss(){if(key)try{localStorage.setItem(key,'1')}catch{}setTutorial(false);onTutorialClose?.()}
 useLayoutEffect(()=>{
   if(!readyRef.current||listRef.current!==signature){
     readyRef.current=true;listRef.current=signature;drag.current=null;measure();paint(deckIndex,true);finish(deckIndex,false);return
   }
   if(deckIndex!==goal.current||(!frame.current&&!drag.current&&Math.abs(position.current-deckIndex)>.0001))go(deckIndex,false);
 },[deckIndex,signature]);
 useLayoutEffect(()=>{
   if(locked){drag.current=null;finish(deckIndex,false)}
 },[locked]);
 useEffect(()=>{
   const node=sc.current;if(!node)return;
   measure();reducedRef.current=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>{measure();paint(position.current,true)});
   resize?.observe(node);
   function wheel(e){
     if(latest.current.locked||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||Math.abs(e.deltaY)<3)return;
     e.preventDefault();
     if(frame.current||drag.current)return;
     const now=performance.now();if(now-wheelAt.current<340)return;
     wheelAt.current=now;go(committed.current+Math.sign(e.deltaY));
   }
   node.addEventListener('wheel',wheel,{passive:false});
   return()=>{resize?.disconnect();node.removeEventListener('wheel',wheel);stop()}
 },[]);
 function down(e){
   if(e.pointerType==='touch')return;
   suppress.current=false;
   if(locked||frame.current||e.isPrimary===false||e.button!==0||e.target.closest('input,select,textarea,[contenteditable=true],[data-no-swipe]'))return;
   drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,origin:committed.current,axis:null};
 }
 function move(e){
   if(e.pointerType==='touch')return;
   const d=drag.current;if(!d||d.id!==e.pointerId||locked)return;
   const dy=d.y-e.clientY,dx=e.clientX-d.x;
   if(!d.axis){
     if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
     d.axis=Math.abs(dy)>=Math.abs(dx)?'vertical':'horizontal';
     if(d.axis==='vertical'){
       suppress.current=true;moving.current=true;
       try{sc.current.setPointerCapture(e.pointerId)}catch{}
     }
   }
   if(d.axis!=='vertical')return;
   if(e.cancelable)e.preventDefault();
   const h=height.current;
   const next=clamp(d.origin+clamp(dy/(h*.83),-1,1),0,latest.current.count-1);
   queuePaint(next);
 }
 function up(e,cancel=false){
   if(e.pointerType==='touch')return;
   const d=drag.current;if(!d||d.id!==e.pointerId)return;
   drag.current=null;
   if(d.axis!=='vertical')return;
   try{if(sc.current.hasPointerCapture(e.pointerId))sc.current.releasePointerCapture(e.pointerId)}catch{}
   const to=cancel||locked?d.origin:dragTarget(d.origin,d.y-e.clientY,sc.current.clientHeight,latest.current.count);
   go(to,!cancel&&!locked);
 }
 // Native non-passive touch handling keeps Safari's touch stream independent
 // of the pointer-capture lifecycle and of the moving card's hit-testing.
 touchHandlers.current={
   start(e){
     suppress.current=false;
     if(locked||frame.current||e.touches.length!==1||e.target.closest('input,select,textarea,[contenteditable=true],[data-no-swipe]'))return;
     const t=e.changedTouches[0];
     drag.current={id:t.identifier,x:t.clientX,y:t.clientY,lastY:t.clientY,origin:committed.current,axis:null,touch:true};
   },
   move(e){
     const d=drag.current;if(!d?.touch||locked)return;
     const t=Array.from(e.changedTouches).find(t=>t.identifier===d.id);if(!t)return;
     const dy=d.y-t.clientY,dx=t.clientX-d.x;d.lastY=t.clientY;
     if(!d.axis){
       if(Math.max(Math.abs(dx),Math.abs(dy))<5)return;
       d.axis=Math.abs(dy)>=Math.abs(dx)?'vertical':'horizontal';
       if(d.axis==='vertical'){suppress.current=true;moving.current=true}
     }
     if(d.axis!=='vertical')return;
     if(e.cancelable)e.preventDefault();
     const h=height.current;
     queuePaint(clamp(d.origin+clamp(dy/(h*.83),-1,1),0,latest.current.count-1));
   },
   end(e,cancel=false){
     const d=drag.current;if(!d?.touch)return;
     const t=Array.from(e.changedTouches).find(t=>t.identifier===d.id);
     if(!t&&!cancel)return;
     drag.current=null;
     if(d.axis!=='vertical')return;
     if(e.cancelable)e.preventDefault();
     const delta=d.y-(t?.clientY??d.lastY);
     const to=cancel||locked?d.origin:dragTarget(d.origin,delta,sc.current.clientHeight,latest.current.count);
     go(to,!cancel&&!locked);
   }
 };
 useEffect(()=>{
   const node=sc.current;if(!node)return;
   const start=e=>touchHandlers.current.start(e),move=e=>touchHandlers.current.move(e),end=e=>touchHandlers.current.end(e),cancel=e=>touchHandlers.current.end(e,true);
   node.addEventListener('touchstart',start,{passive:true});
   node.addEventListener('touchmove',move,{passive:false});
   node.addEventListener('touchend',end,{passive:false});
   node.addEventListener('touchcancel',cancel,{passive:false});
   return()=>{node.removeEventListener('touchstart',start);node.removeEventListener('touchmove',move);node.removeEventListener('touchend',end);node.removeEventListener('touchcancel',cancel)}
 },[]);
 function keydown(e){
   if(locked||moving.current||e.target.closest('button,input,select,textarea,a,[data-no-swipe]'))return;
   if(['ArrowDown','PageDown','ArrowUp','PageUp'].includes(e.key)){
     e.preventDefault();go(committed.current+(['ArrowDown','PageDown'].includes(e.key)?1:-1))
   }
 }
 return <div className="cn-feed-frame">
 <div ref={sc} className="cn-feed cn-depth-feed" role="region" aria-label="Exploración de tarjetas" tabIndex={0} onKeyDown={keydown}
 onPointerDown={down} onPointerMove={move} onPointerUp={e=>up(e)} onPointerCancel={e=>up(e,true)} onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)up(e,true)}}
 onClickCapture={e=>{if((suppress.current&&e.detail!==0)||moving.current||locked){e.preventDefault();e.stopPropagation();suppress.current=false}}} onDragStart={e=>e.preventDefault()}>
 {cards.map((c,i)=><div className="cn-feed-page" key={c.id} style={{zIndex:i+1}} inert={i===deckIndex?undefined:''} aria-hidden={i!==deckIndex}>{renderCard(c)}</div>)}
 </div>
 {hints&&!tutorial&&<><span className="cn-hint cn-hint-up" aria-hidden="true"><ArrowUp size={11}/>Desliza hacia arriba para avanzar</span><span className="cn-hint cn-hint-down" aria-hidden="true">Desliza hacia abajo para volver<ArrowDown size={11}/></span></>}
 {tutorial&&<ConectaTutorial onClose={dismiss}/>}
 </div>
}
