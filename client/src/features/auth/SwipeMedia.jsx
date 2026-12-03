import React,{useContext,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {Camera,Plus,Image as ImageIcon,Video,Trash2,FileText,Send,X,Pencil,Copy,Flag,Check} from 'lucide-react'
import {swipeRequest} from './swipeApi.js'
import {messagesRequest} from './messagesApi.js'
import './swipeMedia.css'
const PHOTO_MAX=512000,VIDEO_MAX=2000000
const PDF='application/pdf',DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document',XLSX='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const docTypes={pdf:PDF,docx:DOCX,xlsx:XLSX}
const kinds=[{id:'photo',label:'Fotografía',detail:'JPG, PNG, WebP · hasta 20 MB (500 KB optimizada)',accept:'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp',Icon:ImageIcon},{id:'video',label:'Video',detail:'MP4, WebM · hasta 2 MB',accept:'video/mp4,video/webm,.mp4,.webm',Icon:Video},{id:'file',label:'Archivo',detail:'PDF, DOCX, XLSX · hasta 2 MB',accept:'.pdf,.docx,.xlsx',Icon:FileText}]
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const base64=file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(Error('No se pudo leer el archivo'));reader.readAsDataURL(file)})
const fromFile=f=>{if(!f||!['image/jpeg','image/png','image/webp','video/mp4','video/webm'].includes(f.mediaType)||typeof f.base64!=='string'||f.base64.length>2700000)throw Error('Archivo no válido');return 'data:'+f.mediaType+';base64,'+f.base64}
export async function prepareImage(file){
 if(!file||!file.type.startsWith('image/')||file.type==='image/svg+xml'||file.size>20000000)throw Error('Elige una fotografía compatible de hasta 20 MB')
 const bitmap=await createImageBitmap(file)
 try{
  const scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height))
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo preparar la imagen')
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
  for(const q of [.85,.7,.55,.4,.28]){const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',q));if(blob&&blob.size<=PHOTO_MAX)return {filename:(file.name.replace(/\.[^.]+$/,'').replace(/[\\/\x00-\x1f\x7f]/g,'_').slice(0,170)||'fotografia')+'.jpg',mediaType:'image/jpeg',base64:await base64(blob)}}
  throw Error('La fotografía sigue siendo demasiado grande')
 }finally{bitmap.close?.()}
}
export async function prepareChatFile(file,kind){
 const ext=file?.name?.split('.').at(-1)?.toLowerCase(),imageTypes={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'},videoTypes={mp4:'video/mp4',webm:'video/webm'}
 if(kind==='photo'&&imageTypes[ext]&&file.size>0&&file.size<=20000000)return prepareImage(new File([file],file.name,{type:imageTypes[ext]}))
 const type=kind==='video'?videoTypes[ext]:kind==='file'?docTypes[ext]:null
 if(!type||!file?.size||file.size>VIDEO_MAX)throw Error('Elige un archivo del formato indicado, dentro del peso máximo.')
 const filename=file.name.replace(/[\\/\x00-\x1f\x7f]/g,'_')
 if(filename.length>180)throw Error('El nombre del archivo es demasiado largo')
 return {filename,mediaType:type,base64:await base64(file)}
}
export function CardMainPhoto({client,role,profileId,children}){
 const [src,setSrc]=useState(null)
 useEffect(()=>{let live=true;setSrc(null);if(client&&role==='Cliente'&&uuid.test(profileId))swipeRequest(client,'main-photo',role,undefined,{profileId}).then(r=>{if(live&&r.photo)setSrc(fromFile(r.photo))}).catch(()=>{});return()=>{live=false}},[client,role,profileId])
 return src?<img className="sw-main-photo" src={src} alt="Fotografía principal publicada por el prestador" onError={()=>setSrc(null)}/>:children
}
export function MainPhotoEditor({client,role}){
 const [saved,setSaved]=useState(null),[pending,setPending]=useState(null),[consent,setConsent]=useState(false),[busy,setBusy]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const live=useRef(true),lock=useRef(false),input=useRef(null)
 useEffect(()=>{live.current=true;setBusy(true);swipeRequest(client,'main-photo',role).then(r=>{if(live.current)setSaved(r.photo?fromFile(r.photo):null)}).catch(e=>{if(live.current)setError(e.message)}).finally(()=>{if(live.current)setBusy(false)});return()=>{live.current=false}},[client,role])
 async function choose(e){const f=e.target.files?.[0];e.target.value='';if(!f||lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');setPending(null);setConsent(false);try{const prepared=await prepareImage(f);if(live.current)setPending(prepared)}catch(e){if(live.current)setError(e.message)}finally{lock.current=false;if(live.current)setBusy(false)}}
 async function save(remove=false){if(lock.current||busy||!remove&&(!pending||!consent))return;lock.current=true;setBusy(true);setError('');setNotice('');try{const r=await swipeRequest(client,'main-photo',role,remove?{remove:true}:{file:pending,consent:true});if(live.current){setSaved(r.photo?fromFile(r.photo):null);setPending(null);setConsent(false);setNotice(remove?'Fotografía retirada.':'Fotografía principal guardada.')}}catch(e){if(live.current)setError(e.message)}finally{lock.current=false;if(live.current)setBusy(false)}}
 return <section className="mt-media-editor" aria-label="Fotografía principal de Swipe"><h3>Fotografía principal de mi tarjeta</h3><p>Esta imagen será visible para los clientes cuando publiques tu tarjeta en Swipe. No utilices documentos de identidad ni información privada.</p>{(pending||saved)?<img className="mt-media-preview" src={pending?fromFile(pending):saved} alt={pending?'Vista previa de fotografía':'Fotografía principal guardada'}/>:<div className="mt-media-placeholder"><Camera size={28}/><span>Sin fotografía principal</span></div>}<input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={choose}/><button type="button" className="btn out" disabled={busy} onClick={()=>input.current?.click()}><Camera size={17}/> {saved?'Cambiar fotografía':'Seleccionar fotografía'}</button>{pending&&<><label className="mt-media-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> Autorizo mostrar esta fotografía en mi tarjeta publicada.</label><button type="button" className="btn" disabled={busy||!consent} onClick={()=>save()}>Guardar fotografía</button><button type="button" className="chip" disabled={busy} onClick={()=>{setPending(null);setConsent(false)}}>Cancelar</button></>}{saved&&!pending&&<button type="button" className="chip" disabled={busy} onClick={()=>save(true)}><Trash2 size={15}/> Retirar fotografía</button>}{busy&&<small role="status">Procesando fotografía…</small>}{notice&&<p role="status">{notice}</p>}{error&&<p role="alert" className="mt-media-error">{error}</p>}</section>
}
const ChatEditingContext=React.createContext(null)
export function ChatEditingScope({children}){
 const [edit,setEdit]=useState(null),[saving,setSaving]=useState(false),[error,setError]=useState(''),[expired,setExpired]=useState(false)
 const locked=useRef(false)
 function start(m,save){
  if(locked.current||!m.me||m.kind!=='text'||m.editedAt||typeof save!=='function')return
  const deadline=Date.parse(m.createdAt)+300000
  if(!Number.isFinite(deadline)||Date.now()>=deadline)return
  setError('');setExpired(false);setEdit({id:m.id,original:m.body,draft:m.body,deadline,save})
 }
 function change(draft){if(!locked.current)setEdit(prev=>prev?{...prev,draft}:null)}
 function cancel(){if(!locked.current){setEdit(null);setError('');setExpired(false)}}
 useEffect(()=>{if(!edit)return;const t=setTimeout(()=>setExpired(true),Math.max(0,edit.deadline-Date.now()));return()=>clearTimeout(t)},[edit?.id,edit?.deadline])
 const valid=!!edit&&!expired&&!!edit.draft.trim()&&edit.draft.trim()!==edit.original&&edit.draft.length<=3000
 async function confirm(){
  if(locked.current||!valid)return
  if(Date.now()>=edit.deadline){setExpired(true);return}
  locked.current=true;setSaving(true);setError('')
  try{await edit.save(edit.id,edit.draft.trim());setEdit(null);setExpired(false)}
  catch(e){setError(e.message||'No se pudo editar el mensaje')}
  finally{locked.current=false;setSaving(false)}
 }
 return <ChatEditingContext.Provider value={{edit,start,change,cancel,confirm,valid,saving,error,expired}}>{children}</ChatEditingContext.Provider>
}
export function ChatMediaComposer({sendMedia,sendText,disabled=false}){
 const input=useRef(null),textRef=useRef(null),wrap=useRef(null),lock=useRef(false),[text,setText]=useState(''),[file,setFile]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[menu,setMenu]=useState(false),[choice,setChoice]=useState(null)
 const editor=useContext(ChatEditingContext),edit=editor?.edit
 const ready=!!(text.trim()||file),maxLength=file?1000:3000
 useEffect(()=>{if(edit){setMenu(false);setChoice(null);textRef.current?.focus()}},[edit?.id])
 useEffect(()=>{if(!edit)return;const key=e=>{if(e.key==='Escape'&&!editor.saving){e.preventDefault();editor.cancel()}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)},[edit?.id,editor?.saving])
 useEffect(()=>{if(textRef.current){textRef.current.style.height='28px';textRef.current.style.height=Math.min(100,Math.max(28,textRef.current.scrollHeight))+'px'}},[text,edit?.draft,edit?.id])
 useEffect(()=>{if(!menu&&!choice)return;const escape=e=>{if(e.key==='Escape'){setMenu(false);setChoice(null)}};const outside=e=>{if(!wrap.current?.contains(e.target)&&!lock.current){setMenu(false);setChoice(null)}};document.addEventListener('keydown',escape);document.addEventListener('pointerdown',outside);return()=>{document.removeEventListener('keydown',escape);document.removeEventListener('pointerdown',outside)}},[menu,choice])
 async function choose(e){const f=e.target.files?.[0];e.target.value='';if(!f||lock.current||!choice||edit)return;lock.current=true;setBusy(true);setError('');try{const prepared=await prepareChatFile(f,choice.id);setFile(prepared);setChoice(null);setMenu(false)}catch(e){setError(e.message)}finally{lock.current=false;setBusy(false)}}
 async function send(e){e?.preventDefault();if(edit){if(!disabled&&!busy)await editor.confirm();return}if(lock.current||disabled||!ready)return;if(text.length>maxLength){setError('Reduce el texto del adjunto a 1000 caracteres.');return}lock.current=true;setBusy(true);setError('');try{if(file)await sendMedia(file,text.trim());else await sendText(text.trim());setFile(null);setText('');setChoice(null);setMenu(false)}catch(e){setError(e.message||'No se pudo enviar el mensaje')}finally{lock.current=false;setBusy(false)}}
 function select(k){setMenu(false);setChoice(k);setError('')}
 return <div ref={wrap} className="mt-chat-compose-wrap">
 {!edit&&menu&&<div className="mt-chat-menu" aria-label="Tipos de adjuntos">{kinds.map(k=><button type="button" key={k.id} onClick={()=>select(k)}><k.Icon size={21}/><span>{k.label}<small>{k.detail}</small></span></button>)}</div>}
 {!edit&&choice&&<div className="mt-chat-menu mt-chat-choice"><div className="mt-chat-choice-head"><choice.Icon size={20}/><b>{choice.label}</b><button type="button" className="mt-chat-icon" aria-label="Cerrar opciones de adjunto" disabled={busy} onClick={()=>setChoice(null)}><X size={18}/></button></div><small>{choice.detail}</small><small>Solo los participantes del Match podrán acceder.</small><input ref={input} type="file" hidden accept={choice.accept} onChange={choose}/><button type="button" className="mt-chat-choose" disabled={busy||disabled} onClick={()=>input.current?.click()}>Seleccionar desde el dispositivo</button></div>}
 {!edit&&file&&<div className="mt-chat-draft">{file.mediaType.startsWith('image/')?<img src={fromFile(file)} alt="Vista previa"/>:file.mediaType.startsWith('video/')?<Video size={25}/>:<FileText size={25}/>}<div><b>{file.filename}</b><small>{Math.ceil((file.base64.length*3/4-(file.base64.endsWith('==')?2:file.base64.endsWith('=')?1:0))/1000)} KB · Adjunto listo</small></div><button type="button" className="mt-chat-icon" disabled={busy} aria-label="Quitar adjunto" onClick={()=>setFile(null)}><X size={18}/></button></div>}
 {!edit&&error&&<p role="alert" className="mt-chat-error">{error}</p>}{busy&&<small role="status">Procesando…</small>}
 {edit&&<><div className="mt-composer-edit-head"><Pencil size={16}/><div><b>Editando mensaje</b><span>{edit.original}</span></div><button type="button" className="mt-chat-icon" aria-label="Cancelar edición" disabled={editor.saving} onClick={editor.cancel}><X size={18}/></button></div>{editor.expired&&<p role="alert" className="mt-chat-error">El plazo de cinco minutos para editar ha terminado.</p>}{editor.error&&<p role="alert" className="mt-chat-error">{editor.error}</p>}</>}
 <form className="mt-chat-composer" onSubmit={send}>{!edit&&<button type="button" className="mt-chat-icon mt-chat-plus" aria-label="Agregar adjunto" aria-expanded={menu||!!choice} disabled={busy||disabled} onClick={()=>{setChoice(null);setMenu(v=>!v)}}><Plus size={25}/></button>}<textarea ref={textRef} rows={1} maxLength={edit?3000:maxLength} value={edit?edit.draft:text} placeholder="Escribe un mensaje..." aria-label={edit?"Editar mensaje":"Escribe un mensaje"} disabled={busy||disabled||!!editor?.saving} onChange={e=>edit?editor.change(e.target.value):setText(e.target.value)}/>{edit?<button type="submit" className="mt-chat-icon mt-chat-send mt-chat-confirm-edit" aria-label="Confirmar edición" disabled={busy||disabled||editor.saving||!editor.valid}><Check size={20}/></button>:ready?<button type="submit" className="mt-chat-icon mt-chat-send" aria-label="Enviar mensaje" disabled={busy||disabled}><Send size={20}/></button>:<div className="mt-chat-quick">{kinds.map(k=><button type="button" key={k.id} className="mt-chat-icon" aria-label={'Adjuntar '+k.label.toLowerCase()} title={k.detail} disabled={busy||disabled} onClick={()=>select(k)}><k.Icon size={21}/></button>)}</div>}</form>
 </div>
}
export function ChatMediaMessage({m,context}){
 const [src,setSrc]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const image=m.attachment?.mediaType?.startsWith('image/'),video=m.attachment?.mediaType?.startsWith('video/'),Icon=image?ImageIcon:video?Video:FileText
 async function open(){if(busy)return;setBusy(true);setError('');try{const r=await messagesRequest(context.client,'media',context.role,undefined,{requestId:context.requestId,messageId:m.id});if(r.file?.mediaType!==m.attachment.mediaType)throw Error('El archivo no coincide con el mensaje');if(image||video)setSrc(fromFile(r.file));else{if(!Object.values(docTypes).includes(r.file.mediaType)||typeof r.file.base64!=='string'||r.file.base64.length>2700000)throw Error('Archivo no válido');const blob=new Blob([Uint8Array.from(atob(r.file.base64),c=>c.charCodeAt(0))],{type:'application/octet-stream'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=m.attachment.filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <div className={'msg mt-media-message'+(m.me?' me':'')}><div className="row"><Icon size={19}/><b>{m.body}</b></div><small>{m.attachment.filename} · {Math.ceil(m.attachment.size/1000)} KB</small>{src?(image?<img src={src} alt="Fotografía del chat" loading="lazy"/>:<video src={src} controls playsInline preload="metadata"/>):<button type="button" className="chip" disabled={busy} onClick={open}>{busy?'Cargando…':image?'Ver fotografía':video?'Ver video':'Descargar archivo'}</button>}{m.attachment.caption&&<div style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.attachment.caption}</div>}{error&&<small role="alert">{error}</small>}</div>
}

export function ProjectReferencePhoto({client,role,projectId,detail=false,children}){
 const [src,setSrc]=useState(null)
 useEffect(()=>{let active=true;setSrc(null);if(client&&role&&uuid.test(projectId))swipeRequest(client,'project-reference',role,undefined,{projectId}).then(r=>{if(active&&r.photo)setSrc(fromFile(r.photo))}).catch(()=>{});return()=>{active=false}},[client,role,projectId])
 return src?<img className={detail?'mt-media-preview':'sw-main-photo'} src={src} alt="Fotografía de referencia del proyecto" onError={()=>setSrc(null)}/>:children||null
}

const localDate=new Intl.DateTimeFormat('es-CL',{timeZone:'America/Santiago',day:'2-digit',month:'2-digit',year:'numeric'})
const localHour=new Intl.DateTimeFormat('es-CL',{timeZone:'America/Santiago',hour:'2-digit',minute:'2-digit',hour12:false})
export function chatMessageTime(value,now=new Date()){
 const d=new Date(value);if(!value||!Number.isFinite(d.getTime()))return ''
 const time=localHour.format(d),date=localDate.format(d)
 return date===localDate.format(now)?time:date+' · '+time
}
const reportReasons=[['harassment','Acoso u hostigamiento'],['threats','Amenazas o intimidación'],['verbal_abuse','Insultos o violencia verbal'],['discrimination','Discriminación'],['sexual_harassment','Acoso sexual'],['fraud','Fraude o suplantación'],['privacy','Divulgación de información privada'],['spam','Spam o contacto no deseado'],['inappropriate_content','Contenido inapropiado'],['other','Otro motivo']]
const requestedActions=[['warning','Solicitar una advertencia formal al usuario'],['block','Solicitar bloqueo o restricción de contacto'],['formal_channel','Solicitar comunicación solo por un canal formal'],['account_review','Solicitar revisión de la cuenta y posibles sanciones'],['record_only','Dejar constancia de lo ocurrido'],['review','Que MATCHTER evalúe y recomiende una medida'],['other','Otra medida']]
function ReportForm({messageId,onReport,onClose}){
 const [reason,setReason]=useState(''),[requestedAction,setRequestedAction]=useState(''),[details,setDetails]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false)
 async function submit(e){e.preventDefault();if(busy)return;setBusy(true);setError('');try{await onReport(messageId,reason,details,requestedAction);setDone(true)}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <section className="card mt-chat-edit" aria-label="Denunciar">{done?<><b>Denuncia registrada</b><p>Tu reporte ha sido guardado. Si estás en peligro inmediato, contacta a los servicios de emergencia.</p><button type="button" className="btn sm" onClick={onClose}>Entendido</button></>:<form onSubmit={submit}><b>{messageId?'Denunciar mensaje':'Reportar conversación'}</b><p>El equipo autorizado podrá revisar los antecedentes necesarios del reporte, según la política de privacidad.</p><label>Motivo<select required value={reason} onChange={e=>setReason(e.target.value)}><option value="">Selecciona un motivo</option>{reportReasons.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>¿Qué te gustaría que hiciéramos?<select required value={requestedAction} onChange={e=>setRequestedAction(e.target.value)}><option value="">Selecciona la medida que solicitas</option>{requestedActions.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><small>Tu solicitud orientará la revisión. Las medidas no se aplican automáticamente; el equipo evaluará los antecedentes y las necesidades de protección.</small><textarea maxLength={2000} value={details} onChange={e=>setDetails(e.target.value)} required={reason==='other'||requestedAction==='other'} placeholder="Antecedentes adicionales" aria-label="Antecedentes adicionales"/>{error&&<p role="alert">{error}</p>}<div className="row"><button type="button" className="chip" disabled={busy} onClick={onClose}>Cancelar</button><button type="submit" className="btn sm" disabled={busy||!reason||!requestedAction||((reason==='other'||requestedAction==='other')&&!details.trim())}>Enviar denuncia</button></div></form>}</section>
}
export function ChatPrivacyNotice(){return <details className="card" style={{margin:'6px 0',fontSize:12}}><summary><b>Chat privado con respaldo de tu proyecto</b></summary><p>Esta conversación es privada entre sus participantes. Los mensajes se conservan como respaldo y podrán incorporarse al expediente del proyecto, según las condiciones de acceso y la normativa aplicable. Ante denuncias o controversias, personal autorizado podrá revisar los antecedentes estrictamente necesarios. Mantén una comunicación respetuosa y evita insultos, amenazas, acoso y divulgar información privada de terceros.</p></details>}
export function ChatMessageFrame({m,onRead,onEdit,onReport,children}){
 const editor=useContext(ChatEditingContext),[editError,setEditError]=useState(''),[now,setNow]=useState(Date.now())
 const [menu,setMenu]=useState(false),[report,setReport]=useState(false)
 const hold=useRef(null),origin=useRef(null),bubble=useRef(null),popup=useRef(null),anchor=useRef(null),held=useRef(false)
 function stopHold(){clearTimeout(hold.current);hold.current=null;origin.current=null}
 const interactive=e=>e.target.closest?.('button,input,textarea,select,a,video,audio,[contenteditable=true]')
 function showMenu(target){stopHold();anchor.current=target&&bubble.current?.contains(target)?target:bubble.current;document.dispatchEvent(new Event('matchter:message-menu'));setMenu(true)}
 function dismiss(){setMenu(false)}
 useEffect(()=>()=>clearTimeout(hold.current),[])
 const deadline=Date.parse(m.createdAt)+300000,canEdit=!!editor&&!!onEdit&&m.me&&m.kind==='text'&&!m.editedAt&&Number.isFinite(deadline)&&now<deadline
 useEffect(()=>{if(!canEdit)return;const timer=setTimeout(()=>setNow(Date.now()),Math.max(0,deadline-Date.now()+10));return()=>clearTimeout(timer)},[canEdit,deadline])

 const ref=useRef(null),notify=useRef(onRead);notify.current=onRead
 const actual=m.kind!=='workflow'&&typeof m.id==='string'&&uuid.test(m.id)
 useEffect(()=>{
  if(!actual||m.me||!ref.current||typeof IntersectionObserver==='undefined')return
  let visible=false
  const seen=()=>{if(visible&&document.visibilityState==='visible')notify.current?.(m.id)}
  const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting&&e.intersectionRatio>0);seen()},{threshold:0.05})
  observer.observe(ref.current);document.addEventListener('visibilitychange',seen)
  return()=>{observer.disconnect();document.removeEventListener('visibilitychange',seen)}
 },[actual,m.id,m.me])
 useLayoutEffect(()=>{
  if(!menu||!popup.current||!bubble.current)return
  const place=()=>{
   const p=popup.current,a=(anchor.current?.isConnected?anchor.current:bubble.current)?.getBoundingClientRect();if(!p||!a)return
   const v=window.visualViewport,vl=v?.offsetLeft||0,vt=v?.offsetTop||0,vw=v?.width||window.innerWidth,vh=v?.height||window.innerHeight,edge=8,gap=9
   const w=Math.min(184,Math.max(0,vw-2*edge)),x=Math.max(vl+edge,Math.min(a.right-w,vl+vw-edge-w))
   const above=Math.max(0,a.top-vt-edge-gap),below=Math.max(0,vt+vh-edge-a.bottom-gap),preferAbove=above>=p.offsetHeight||above>=below
   const available=preferAbove?above:below
   Object.assign(p.style,{width:w+'px',left:x+'px',top:preferAbove?'auto':Math.max(vt+edge,a.bottom+gap)+'px',bottom:preferAbove?Math.max(0,window.innerHeight-a.top+gap)+'px':'auto',visibility:'visible'})
   p.dataset.side=preferAbove?'above':'below';p.style.setProperty('--message-arrow',Math.max(12,Math.min(w-12,a.right-x-12))+'px');p.style.setProperty('--message-menu-height',available+'px')
  }
  place();window.addEventListener('resize',place);window.visualViewport?.addEventListener('resize',place)
  return()=>{window.removeEventListener('resize',place);window.visualViewport?.removeEventListener('resize',place)}
 },[menu,canEdit])
 useEffect(()=>{
  if(!menu)return
  const outside=e=>{if(!popup.current?.contains(e.target)&&!bubble.current?.contains(e.target))dismiss()}
  const scroll=e=>{if(!popup.current?.contains(e.target))dismiss()}
  const key=e=>{if(e.key==='Escape'){e.preventDefault();dismiss();bubble.current?.focus({preventScroll:true})}}
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);document.addEventListener('matchter:message-menu',dismiss);window.addEventListener('scroll',scroll,true)
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key);document.removeEventListener('matchter:message-menu',dismiss);window.removeEventListener('scroll',scroll,true)}
 },[menu])
 const time=chatMessageTime(m.createdAt)
 if(!actual)return children
 const status=m.receipt==='read'?'Leído':m.receipt==='delivered'?'Recibido':'Enviado'
 return <div ref={ref} className={'mt-message-frame'+(m.me?' mt-message-own':'')+(m.kind==='text'?' mt-message-text':'')}><div ref={bubble} className="mt-message-press-target" tabIndex={0} aria-label="Mensaje. Mantén presionado para ver opciones" onContextMenu={e=>{if(interactive(e))return;e.preventDefault();held.current=true;showMenu(e.target)}} onKeyDown={e=>{if(e.target!==bubble.current)return;if(e.key==='ContextMenu'||e.key==='F10'&&e.shiftKey){e.preventDefault();showMenu(bubble.current)}}} onPointerDown={e=>{if(interactive(e)||e.button!==0)return;stopHold();held.current=false;origin.current=[e.clientX,e.clientY];const target=e.target;hold.current=setTimeout(()=>{held.current=true;showMenu(target)},500)}} onPointerMove={e=>{if(origin.current&&Math.hypot(e.clientX-origin.current[0],e.clientY-origin.current[1])>10)stopHold()}} onPointerUp={stopHold} onPointerCancel={stopHold} onPointerLeave={stopHold} onClickCapture={e=>{if(held.current){e.preventDefault();e.stopPropagation();held.current=false}}}>{children}</div>{menu&&createPortal(<div ref={popup} className="mt-message-context" role="group" aria-label="Opciones del mensaje" onClick={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()}><div className="mt-message-context-items">{canEdit&&<button type="button" onClick={()=>{dismiss();editor.start(m,onEdit);setEditError('')}}><Pencil size={15}/>Editar</button>}<button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(m.attachment?.caption||m.body);dismiss()}catch{setEditError('No se pudo copiar el mensaje');dismiss()}}}><Copy size={15}/>Copiar</button>{onReport&&m.me===false&&<button type="button" onClick={()=>{dismiss();setReport(true)}}><Flag size={15}/>Denunciar</button>}</div></div>,document.body)}{report&&m.me===false&&onReport&&<ReportForm messageId={m.id} onReport={onReport} onClose={()=>setReport(false)}/>}{editError&&<small role="alert">{editError}</small>}{time&&<div className="mt-message-meta">{m.editedAt&&<span title={m.originalBody?'Original: '+m.originalBody:undefined}>Editado</span>}<time dateTime={new Date(m.createdAt).toISOString()}>{time}</time>{m.me&&<span className={'mt-message-receipt'+(status==='Leído'?' mt-receipt-read':'')} role="img" aria-label={status} title={status}><svg width="17" height="13" viewBox="0 0 20 15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m2 8 4 4 8-9"/>{status!=='Enviado'&&<path d="m9 11 2 1 8-9"/>}</svg></span>}</div>}</div>
}

export function ChatOptions({job}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[notice,setNotice]=useState('')
 const root=useRef(null),panel=useRef(null),trigger=useRef(null),[report,setReport]=useState(false)
 const visible=open||report
 const closeMenu=()=>{setOpen(false);trigger.current?.focus({preventScroll:true})}
 useLayoutEffect(()=>{
  if(!visible||!trigger.current||!panel.current)return
  const place=()=>{
   const button=trigger.current,popup=panel.current;if(!button||!popup)return
   const a=button.getBoundingClientRect(),v=window.visualViewport,edge=8,gap=5
   const left=v?.offsetLeft||0,top=v?.offsetTop||0,width=v?.width||window.innerWidth,height=v?.height||window.innerHeight
   const w=Math.max(0,Math.min(260,width-2*edge,width*.9))
   const below=Math.max(0,top+height-edge-a.bottom-gap),above=Math.max(0,a.top-gap-top-edge)
   const down=below>=Math.min(240,above)||below>=above
   const maxHeight=Math.floor(down?below:above)
   Object.assign(popup.style,{left:Math.max(left+edge,Math.min(a.right-w,left+width-edge-w))+'px',width:w+'px',maxHeight:maxHeight+'px',top:down?Math.max(top+edge,a.bottom+gap)+'px':'auto',bottom:down?'auto':Math.max(0,window.innerHeight-a.top+gap)+'px',visibility:'visible'})
  }
  const scroll=e=>{if(!panel.current?.contains(e.target))place()}
  place();window.addEventListener('resize',place);window.addEventListener('scroll',scroll,true);window.visualViewport?.addEventListener('resize',place);window.visualViewport?.addEventListener('scroll',place)
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(place):null
  observer?.observe(trigger.current)
  return()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',scroll,true);window.visualViewport?.removeEventListener('resize',place);window.visualViewport?.removeEventListener('scroll',place);observer?.disconnect()}
 },[visible,report])
 useEffect(()=>{if(!open||report)return;const close=e=>{if(!root.current?.contains(e.target)&&!panel.current?.contains(e.target))setOpen(false)};const key=e=>{if(e.key==='Escape'){e.preventDefault();closeMenu()}};document.addEventListener('pointerdown',close);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',key)}},[open,report])
 async function toggle(){if(busy||job.privacy===null)return;setBusy(true);setNotice('');try{await job.changePrivacy(!job.privacy)}catch(e){setNotice(e.message||'No se pudo guardar')}finally{setBusy(false)}}
 return <div className="mt-chat-options" ref={root}><button ref={trigger} type="button" aria-label="Opciones de chat" aria-expanded={visible} className="mt-chat-options-trigger" onClick={()=>{if(report)return;setOpen(v=>!v);setNotice('')}}><svg width="20" height="22" viewBox="0 0 20 22" fill="currentColor" aria-hidden="true"><circle cx="10" cy="5" r="1.8"/><circle cx="10" cy="11" r="1.8"/><circle cx="10" cy="17" r="1.8"/></svg></button>{visible&&createPortal(<div ref={panel} className="mt-chat-options-menu mt-chat-options-floating" role="region" aria-label={report?'Reportar conversación':'Opciones de chat'} onClick={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()}>{report?<ReportForm messageId={null} onReport={job.reportChat} onClose={()=>{setReport(false);trigger.current?.focus({preventScroll:true})}}/>:<><b>Opciones de chat</b><button type="button" role="switch" aria-checked={job.privacy===true} disabled={busy||job.privacy===null} onClick={toggle}><span>Confirmaciones de lectura<small>Si las desactivas, no se muestran los ticks azules en ninguno de los dos sentidos.</small></span><span className={'mt-chat-toggle'+(job.privacy?' on':'')} aria-hidden="true"/></button><button type="button" onClick={()=>{setOpen(false);job.openWorkflow('agreement')}}>Ver proyecto asociado</button>{job.reportChat&&<button type="button" onClick={()=>{setOpen(false);setReport(true)}}>Reportar conversación</button>}<button type="button" onClick={()=>setNotice('El bloqueo y su vinculación con reclamos formales aún no están habilitados en esta versión de prueba. Puedes reportar la conversación.')}>Bloquear usuario</button><small>No se pueden eliminar mensajes ni conversaciones vinculadas al proyecto.</small>{notice&&<div className="card" role="alert"><b>Aviso</b><p>{notice}</p><button type="button" className="btn sm" onClick={()=>setNotice('')}>Entendido</button></div>}</>}</div>,document.body)}</div>
}
