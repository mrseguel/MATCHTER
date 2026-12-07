import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {ArrowUp,ArrowDown,ArrowUpDown,Check,X} from 'lucide-react'
import {boundedIndex,indexFromScroll,tutorialKey} from './conectaNavigation.mjs'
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
 const sc=useRef(null),settle=useRef(null),hintTimer=useRef(null),latest=useRef(index),[hints,setHints]=useState(false),[tutorial,setTutorial]=useState(false),[booted,setBooted]=useState(false)
 const key=tutorialKey(accountId);
 useEffect(()=>{
   let seen=false;
   if(key)try{seen=localStorage.getItem(key)==='1'}catch{}
   setTutorial(!!key&&!seen);setBooted(true);
   return()=>{clearTimeout(settle.current);clearTimeout(hintTimer.current)}
 },[key]);
 useEffect(()=>{
   if(!booted||tutorial)return;
   setHints(true);
   hintTimer.current=setTimeout(()=>setHints(false),3000);
   return()=>clearTimeout(hintTimer.current)
 },[booted,tutorial]);
 function dismiss(){if(key)try{localStorage.setItem(key,'1')}catch{}setTutorial(false);onTutorialClose?.()}
 useLayoutEffect(()=>{
   const node=sc.current;if(!node)return;
   const i=boundedIndex(index,cards.length);latest.current=i;
   const target=i*node.clientHeight;
   if(Math.abs(node.scrollTop-target)>2)node.scrollTo({top:target,behavior:'auto'})
 },[index,cards.length]);
 useEffect(()=>{
   const node=sc.current;if(!node||typeof ResizeObserver==='undefined')return;
   const resize=new ResizeObserver(()=>{node.scrollTop=latest.current*node.clientHeight});
   resize.observe(node);return()=>resize.disconnect()
 },[]);
 function scroll(){
   clearTimeout(settle.current);
   settle.current=setTimeout(()=>{const node=sc.current;if(!node||disabled||tutorial)return;const i=indexFromScroll(node.scrollTop,node.clientHeight,cards.length);latest.current=i;onIndex(i)},100)
 }
 function keydown(e){
   if(disabled||tutorial||e.target.closest('button,input,select,textarea,a,[data-no-swipe]'))return;
   if(e.key==='ArrowDown'||e.key==='PageDown'||e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();onIndex(boundedIndex(index+(['ArrowDown','PageDown'].includes(e.key)?1:-1),cards.length))}
 }
 return <div className="cn-feed-frame">
 <div ref={sc} className="cn-feed" role="region" aria-label="Exploración de tarjetas" tabIndex={0} onScroll={scroll} onKeyDown={keydown} style={disabled||tutorial?{overflowY:'hidden'}:undefined}>
 {cards.map((c,i)=><div className="cn-feed-page" key={c.id} inert={i===index?undefined:''} aria-hidden={i!==index}>{renderCard(c)}</div>)}
 </div>
 {hints&&!tutorial&&<><span className="cn-hint cn-hint-up" aria-hidden="true"><ArrowUp size={11}/>Desliza hacia arriba para avanzar</span><span className="cn-hint cn-hint-down" aria-hidden="true">Desliza hacia abajo para volver<ArrowDown size={11}/></span></>}
 {tutorial&&<ConectaTutorial onClose={dismiss}/>}
 </div>
}
