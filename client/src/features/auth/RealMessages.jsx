import React,{useEffect,useRef,useState} from 'react'
import {Play,BriefcaseBusiness,MessagesSquare,UserRound,ChevronRight,FileText} from 'lucide-react'
import {Chat,Overlay} from '../../approved/visual.js'
import {messagesRequest} from './messagesApi.js'
import {ChatEditingScope} from './SwipeMedia.jsx'
import {projectChatMilestones} from './chatMilestoneModel.mjs'
import {ProjectFunctionScreen} from './ProjectFunctionScreen.jsx'
import {projectScreen,projectContext} from './projectScreenModel.mjs'
import '../projects/myProjects.css'
import './walletApproved.css'
import './messageSources.css'
const merge=(a,b)=>[...new Map([...a,...b].map(m=>[m.id,m])).values()].sort((x,y)=>String(x.createdAt).localeCompare(String(y.createdAt))||x.id.localeCompare(y.id))
const display=m=>({...m,t:m.stageNo?'Etapa '+m.stageNo+' · '+m.body:m.body})
export function Thread({client,role,thread,onBack,initialTarget}){
 const [items,setItems]=useState([]),[hasMore,setHasMore]=useState(false),[busy,setBusy]=useState(true),[error,setError]=useState('')
 const [workflow,setWorkflow]=useState(null),[workflowError,setWorkflowError]=useState(''),[screen,setScreen]=useState(initialTarget?projectScreen(initialTarget):null)
 const [claimStage,setClaimStage]=useState(null)
 const [privacy,setPrivacy]=useState(null)
 const [freshMilestones,setFreshMilestones]=useState([]),[milestoneNavigationError,setMilestoneNavigationError]=useState('')
 const threadRoot=useRef(null),navigation=useRef(0),highlightTimer=useRef(null)
 useEffect(()=>()=>{++navigation.current;clearTimeout(highlightTimer.current)},[])

 const privacySeq=useRef(0)
 async function loadPrivacy(){const seq=++privacySeq.current;try{const r=await messagesRequest(client,'chat-privacy',role);if(alive.current&&seq===privacySeq.current)setPrivacy(r.enabled===true)}catch{}}
 async function changePrivacy(enabled){++privacySeq.current;const r=await messagesRequest(client,'chat-privacy',role,{enabled});if(alive.current){setPrivacy(r.enabled===true);load(false,true)}}
 async function editMessage(id,body){const r=await messagesRequest(client,'edit',role,{requestId:thread.id,messageId:id,body});if(!r.edit?.editedAt)throw Error('No se confirmó la edición');if(alive.current)setItems(prev=>prev.map(m=>m.id===id?{...m,originalBody:m.originalBody??m.body,body:r.edit.body,editedAt:r.edit.editedAt}:m))}
 const [coordination,setCoordination]=useState(null),[coordinationError,setCoordinationError]=useState('')
 const coordinationSeq=useRef(0),coordinationBusy=useRef(false)
 async function refreshCoordination(){if(coordinationBusy.current)return;const seq=++coordinationSeq.current;try{const data=await messagesRequest(client,'coordination',role,undefined,{requestId:thread.id});if(alive.current&&seq===coordinationSeq.current){setCoordination(data);setCoordinationError('')}}catch(e){if(alive.current&&seq===coordinationSeq.current)setCoordinationError(e.message)}}
 async function changeCoordination(payload){if(coordinationBusy.current)throw Error('Espera a que se complete la acción anterior');coordinationBusy.current=true;++coordinationSeq.current;try{const data=await messagesRequest(client,'coordination',role,{requestId:thread.id,...payload});if(alive.current){setCoordination(data);setCoordinationError('')}}catch(e){throw e}finally{coordinationBusy.current=false;refreshCoordination()}}
 const workflowSeq=useRef(0)
 async function refreshWorkflow(){const seq=++workflowSeq.current;try{const data=await messagesRequest(client,'workflow',role,undefined,{requestId:thread.id});if(alive.current&&seq===workflowSeq.current){setWorkflow(data);setWorkflowError('')}}catch(e){if(alive.current&&seq===workflowSeq.current)setWorkflowError(e.message)}}
 const receiptQueue=useRef({delivered:new Set(),read:new Set(),seen:new Set(),deliveredSeen:new Set()}),receiptBusy=useRef(false)
 const loaded=useRef(false),inFlight=useRef(false),alive=useRef(true),retry=useRef(null),oldest=useRef(null),sending=useRef(false)
 async function flushReceipts(){
  const q=receiptQueue.current;if(receiptBusy.current||!alive.current||(!q.delivered.size&&!q.read.size))return
  const ids=[...new Set([...q.read,...q.delivered])].slice(0,100),read=ids.filter(id=>q.read.has(id)),delivered=ids.filter(id=>q.delivered.has(id))
  receiptBusy.current=true
  try{await messagesRequest(client,'receipts',role,{requestId:thread.id,delivered,read});for(const id of ids){q.delivered.delete(id);q.deliveredSeen.add(id)}for(const id of read){q.read.delete(id);q.seen.add(id)}}catch{}finally{receiptBusy.current=false}
 }
 function markRead(id){const q=receiptQueue.current;if(!q.seen.has(id)){q.read.add(id);flushReceipts()}}
 useEffect(()=>{alive.current=true;load(false);loadPrivacy();refreshWorkflow();refreshCoordination();const refresh=()=>{if(document.visibilityState!=='hidden'){load(false,true);refreshWorkflow();refreshCoordination()}};const timer=setInterval(refresh,8000),receiptTimer=setInterval(flushReceipts,2000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);return()=>{alive.current=false;clearInterval(timer);clearInterval(receiptTimer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}},[thread.id,role,client])
 async function load(older=false,quiet=false){
  if(inFlight.current||older&&!oldest.current)return null
  inFlight.current=true;if(!quiet)setBusy(true)
  try{
   const data=await messagesRequest(client,'history',role,undefined,{requestId:thread.id,receipts:'1',...(older?{before:oldest.current}:{})})
   if(!Array.isArray(data.messages))throw Error('Historial no válido')
   if(!alive.current)return
   const first=data.messages[0]
   if(!loaded.current||older){setHasMore(data.hasMore===true);if(first)oldest.current=first.id}
   setItems(prev=>merge(prev,data.messages));loaded.current=true;setError('');for(const m of data.messages)if(!m.me&&!receiptQueue.current.deliveredSeen.has(m.id))receiptQueue.current.delivered.add(m.id);flushReceipts();return {messages:data.messages,hasMore:data.hasMore===true}
  }catch(e){if(alive.current)setError(e.message);return null}
  finally{inFlight.current=false;if(alive.current)setBusy(false)}
 }
 async function send(_id,input){
  if(sending.current)throw Error('Espera a que termine el envío anterior')
  if(!loaded.current)throw Error('Espera a que se cargue la conversación')
  const payload=typeof input==='string'?{body:input.trim()}:{request:input}
  if(payload.body==='')return
  const fingerprint=JSON.stringify(payload)
  const key=retry.current?.fingerprint===fingerprint?retry.current.key:crypto.randomUUID()
  retry.current={fingerprint,key};sending.current=true
  try{const data=await messagesRequest(client,'send',role,{requestId:thread.id,clientMessageId:key,...payload})
   if(!data.message?.id)throw Error('El servidor no confirmó el envío')
   retry.current=null
   if(alive.current){setItems(prev=>merge(prev,[data.message]));setError('');if(payload.request){setFreshMilestones(prev=>[...prev,data.message.id]);refreshCoordination()}}
  }finally{sending.current=false}
 }
 async function sendMedia(file,caption=''){
  if(sending.current||!loaded.current)throw Error('La conversación aún no está disponible o hay un envío en curso')
  const fingerprint=JSON.stringify({file,caption}),key=retry.current?.fingerprint===fingerprint?retry.current.key:crypto.randomUUID()
  retry.current={fingerprint,key};sending.current=true
  try{const data=await messagesRequest(client,'media',role,{requestId:thread.id,clientMessageId:key,file,caption});if(!data.message?.id||data.message.kind!=='media')throw Error('El servidor no confirmó el adjunto');retry.current=null;if(alive.current){setItems(prev=>merge(prev,[data.message]));setError('')}}finally{sending.current=false}
 }
 const p={id:thread.id,name:thread.peerName,e:'👤',c:'#e6e9ef'}
 const context=projectContext({client,role,thread,workflow,onClaim:stage=>{setClaimStage(stage);setScreen('claims')}})
 const openWorkflow=target=>{setScreen(projectScreen(target));refreshWorkflow()}
 async function reportChat(messageId,reason,details,requestedAction){const r=await messagesRequest(client,'report',role,{requestId:thread.id,messageId,reason,details,requestedAction});if(!r.report?.id)throw Error('No se confirmó la denuncia');return r.report}
 const projection=projectChatMilestones(items,workflow,coordination,freshMilestones)
 async function jumpToMilestone(id){
  const seq=++navigation.current;setMilestoneNavigationError('')
  const find=()=>Array.from(threadRoot.current?.querySelectorAll('[data-milestone-id]')||[]).find(el=>el.dataset.milestoneId===id)
  const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  let remaining=hasMore
  while(alive.current&&seq===navigation.current){
   await frame()
   const el=find()
   if(el){el.scrollIntoView({block:'center',behavior:'smooth'});el.focus({preventScroll:true});el.classList.add('mt-milestone-highlight');clearTimeout(highlightTimer.current);highlightTimer.current=setTimeout(()=>el.classList.remove('mt-milestone-highlight'),2200);return}
   if(!remaining){setMilestoneNavigationError('No se encontró la tarjeta en el historial disponible.');return}
   if(inFlight.current){await new Promise(r=>setTimeout(r,80));continue}
   const page=await load(true,true)
   if(!page){if(alive.current)setMilestoneNavigationError('No se pudo cargar el historial. Intenta nuevamente.');return}
   remaining=page.hasMore
  }
 }
 const job={milestones:projection.index,milestoneMap:projection.visible,jumpToMilestone,milestoneNavigationError,id:thread.id,project:thread.project,sendMedia,markRead,privacy,changePrivacy,editMessage,reportChat,agreementRequired:true,clientId:'client',providerId:'provider',agreementContext:context,workflow,workflowError,openWorkflow,refreshWorkflow,coordination,changeCoordination}
 const actor={id:role==='Cliente'?'client':'provider'}
 if(screen)return <ProjectFunctionScreen client={client} role={role} thread={thread} target={screen} workflow={workflow} error={workflowError} claimStage={claimStage} onClaim={stage=>{setClaimStage(stage);setScreen('claims')}} onNavigate={openWorkflow} onRefresh={refreshWorkflow} onBack={()=>{if(initialTarget){onBack();return}setScreen(null);refreshWorkflow();load(false,true)}}/>
 const combined=projection.messages.map(display)
 return <>{error&&<p className="mt-real-chat-error" role="alert">{error} <button type="button" className="chip" onClick={()=>load(false)}>Reintentar</button></p>}{coordinationError&&<p className="mt-real-chat-error" role="alert">{coordinationError} <button className="chip" onClick={refreshCoordination}>Reintentar</button></p>}<div ref={threadRoot}><ChatEditingScope key={role+':'+thread.id}><Chat p={p} job={job} actor={actor} msgs={combined} send={send} onBack={onBack} real={true} onRefresh={()=>{load(false);refreshWorkflow();refreshCoordination()}} onOlder={()=>load(true)} hasMore={hasMore} loading={busy}/></ChatEditingScope></div></>
}
export function RealMessages({client,role,initialRequestId,initialTarget,onBack,embedded=false,onThreadChange}){
 const [threads,setThreads]=useState([]),[active,setActive]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState('')
 const [source,setSource]=useState('all')
 const first=useRef(initialRequestId),alive=useRef(true),listInFlight=useRef(false)
 async function load(quiet=false){if(listInFlight.current)return;listInFlight.current=true;if(!quiet){setBusy(true);setError('')}try{const data=await messagesRequest(client,'',role);if(!Array.isArray(data.threads))throw Error('Conversaciones no válidas');if(!alive.current)return;setThreads(data.threads);setError('');if(first.current){const t=data.threads.find(x=>x.id===first.current);first.current=null;if(t)setActive(t);else setError('Conversación no disponible')}}catch(e){if(alive.current)setError(e.message)}finally{listInFlight.current=false;if(alive.current)setBusy(false)}}
 useEffect(()=>{alive.current=true;load();return()=>{alive.current=false}},[client,role])
 useEffect(()=>{if(active)return;const refresh=()=>{if(document.visibilityState!=='hidden')load(true)};const timer=setInterval(refresh,8000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);return()=>{clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}},[client,role,active])
 useEffect(()=>{onThreadChange?.(!!active);return()=>onThreadChange?.(false)},[active,onThreadChange])
 if(active)return <Thread key={active.id} client={client} role={role} thread={active} initialTarget={initialTarget} onBack={()=>{if(!embedded&&initialRequestId){onBack();return}setActive(null);load()}}/>
 // The existing authenticated endpoint reads only accepted swipe_requests.
 // Never attribute a thread to Play or Works until their own authenticated services are integrated.
 const sources=[['matches','Swipe'],['play','Play'],['works','Works']]
 const visible=source==='all'||source==='matches'?threads:[]
 const list=<div className="mt-message-list">
  <div className="mw-approved mt-message-intro"><header className="mw-approved-intro mt-message-intro-card"><div className="mt-message-intro-main"><div className="mw-intro-copy"><div className="mw-intro-eyebrow"><span/> TUS MENSAJES, EN ORDEN</div><h2>Mensajes</h2><p>Encuentra tus conversaciones y mantén el contacto con tu comunidad en un solo lugar.</p></div><span className="mw-approved-intro-icon" aria-hidden="true"><MessagesSquare size={30} strokeWidth={1.65}/></span></div>
  <div className="mp-filter mt-message-sources" role="group" aria-label="Origen de los mensajes">{sources.map(([id,label])=><button key={id} type="button" className={source===id?'active':''} aria-pressed={source===id} onClick={()=>setSource(id)}>{label}</button>)}</div>
  <button type="button" className={'mt-all-messages'+(source==='all'?' active':'')} aria-pressed={source==='all'} onClick={()=>setSource('all')}><MessagesSquare size={20}/><span>Todos los mensajes</span><ChevronRight size={16}/></button></header></div>
  {source==='all'||source==='matches'?<><div className="row sp mt-message-refresh"><span className="mut">Conversaciones</span>{error&&<button type="button" className="chip" disabled={busy} onClick={()=>load()}>Reintentar</button>}</div>{error&&<p role="alert" style={{color:'#a02222'}}>{error}</p>}{busy?<p className="mut" role="status">Cargando conversaciones…</p>:visible.length?<div className="mt-inbox-rows">{visible.map(t=><button type="button" className="card row mt-inbox-thread" key={t.id} onClick={()=>setActive(t)}><span className="mt-inbox-avatar" aria-hidden="true"><UserRound size={23}/></span><span className="mt-inbox-copy"><span className="mt-inbox-name"><b>{t.peerName}</b>{source==='all'&&<span className="mt-inbox-origin">Swipe</span>}</span><span className="mut mt-inbox-preview">{t.lastMessage||'Inicia la conversación'}</span></span><ChevronRight size={17} className="mt-inbox-arrow"/></button>)}</div>:!error&&<div className="mt-message-source-empty"><span className="mt-source-icon"><MessagesSquare size={26}/></span><b>No tienes conversaciones</b><p>Cuando se acepte una solicitud, tu conversación aparecerá aquí.</p></div>}</>:<div className="mt-message-source-empty"><span className="mt-source-icon" aria-hidden="true">{source==='play'?<Play size={26}/>:<BriefcaseBusiness size={26}/>}</span><b>{source==='play'?'Mensajes de Play':'Mensajes de Works'}</b><p>Las conversaciones de {source==='play'?'Play':'Works'} estarán disponibles cuando se complete la integración de este módulo.</p></div>}
 </div>
 return embedded?list:<Overlay title="Mensajes" onBack={onBack}>{list}</Overlay>
}
