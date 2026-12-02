import React,{useEffect,useRef,useState} from 'react'
import {Camera,Paperclip,Image as ImageIcon,Video,Trash2} from 'lucide-react'
import {swipeRequest} from './swipeApi.js'
import {messagesRequest} from './messagesApi.js'
import './swipeMedia.css'
const PHOTO_MAX=512000,VIDEO_MAX=2000000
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
export async function prepareChatFile(file){
 if(file?.type.startsWith('image/'))return prepareImage(file)
 if(!file||!['video/mp4','video/webm'].includes(file.type)||!file.size||file.size>VIDEO_MAX)throw Error('Selecciona un video MP4 o WebM de hasta 2 MB')
 return {filename:file.name,mediaType:file.type,base64:await base64(file)}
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
export function ChatMediaComposer({sendMedia,disabled=false}){
 const input=useRef(null),lock=useRef(false),[file,setFile]=useState(null),[preview,setPreview]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('')
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview])
 async function choose(e){const f=e.target.files?.[0];e.target.value='';if(!f||lock.current)return;lock.current=true;setBusy(true);setError('');setFile(null);setPreview('');try{const prepared=await prepareChatFile(f);setFile(prepared);setPreview(URL.createObjectURL(f))}catch(e){setError(e.message)}finally{lock.current=false;setBusy(false)}}
 async function send(){if(lock.current||!file||disabled)return;lock.current=true;setBusy(true);setError('');try{await sendMedia(file);setFile(null);setPreview('')}catch(e){setError(e.message)}finally{lock.current=false;setBusy(false)}}
 return <div className="mt-chat-media"><input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" onChange={choose}/><button type="button" className="chip mt-media-attach" aria-label="Adjuntar fotografía o video" title="Adjuntar fotografía o video" disabled={busy||disabled} onClick={()=>input.current?.click()}><Paperclip size={19}/></button>{file&&<div className="mt-media-draft"><b>{file.filename}</b>{file.mediaType.startsWith('image/')?<img src={preview} alt="Fotografía seleccionada"/>:<video src={preview} controls playsInline preload="metadata"/>}<small>Solo los participantes de este Match podrán consultar el archivo.</small><button type="button" className="btn" disabled={busy||disabled} onClick={send}>Enviar adjunto</button><button type="button" className="chip" disabled={busy} onClick={()=>{setFile(null);setPreview('')}}>Cancelar</button></div>}{busy&&<small role="status">Procesando adjunto…</small>}{error&&<small role="alert" className="mt-media-error">{error}</small>}</div>
}
export function ChatMediaMessage({m,context}){
 const [src,setSrc]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const image=m.attachment?.mediaType?.startsWith('image/'),Icon=image?ImageIcon:Video
 async function open(){if(busy||src)return;setBusy(true);setError('');try{const r=await messagesRequest(context.client,'media',context.role,undefined,{requestId:context.requestId,messageId:m.id});if(r.file?.mediaType!==m.attachment.mediaType)throw Error('El archivo no coincide con el mensaje');setSrc(fromFile(r.file))}catch(e){setError(e.message)}finally{setBusy(false)}}
 return <div className={'msg mt-media-message'+(m.me?' me':'')}><div className="row"><Icon size={19}/><b>{m.body}</b></div><small>{m.attachment.filename}</small>{src?(image?<img src={src} alt="Fotografía del chat" loading="lazy"/>:<video src={src} controls playsInline preload="metadata"/>):<button type="button" className="chip" disabled={busy} onClick={open}>{busy?'Cargando…':image?'Ver fotografía':'Ver video'}</button>}{error&&<small role="alert">{error}</small>}</div>
}

export function ProjectReferencePhoto({client,role,projectId,detail=false,children}){
 const [src,setSrc]=useState(null)
 useEffect(()=>{let active=true;setSrc(null);if(client&&role&&uuid.test(projectId))swipeRequest(client,'project-reference',role,undefined,{projectId}).then(r=>{if(active&&r.photo)setSrc(fromFile(r.photo))}).catch(()=>{});return()=>{active=false}},[client,role,projectId])
 return src?<img className={detail?'mt-media-preview':'sw-main-photo'} src={src} alt="Fotografía de referencia del proyecto" onError={()=>setSrc(null)}/>:children||null
}
