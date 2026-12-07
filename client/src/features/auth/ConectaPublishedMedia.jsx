import React,{useEffect,useState} from 'react'
import {ImageOff,Images,BriefcaseBusiness,GraduationCap} from 'lucide-react'
import {socialRequest} from './experience/socialProfileApi.js'
import './conectaPublishedMedia.css'

// The existing public profile API is the sole source of avatar and portfolio data.
function usePublicProfile(client,id){
 const [state,setState]=useState({loading:true,profile:null,error:false})
 useEffect(()=>{let live=true;setState({loading:true,profile:null,error:false})
  if(!client||!id){setState({loading:false,profile:null,error:false});return}
  socialRequest(client,'',undefined,{profileId:id}).then(p=>{if(live)setState({loading:false,profile:p?.id===id&&p.published?p:null,error:false})}).catch(()=>{if(live)setState({loading:false,profile:null,error:true})})
  return()=>{live=false}
 },[client,id])
 return state
}
function usePublicPhoto(client,id,slot){
 const [src,setSrc]=useState('')
 useEffect(()=>{let live=true;setSrc('')
  if(!client||!id||!slot)return
  socialRequest(client,'photo',undefined,{profileId:id,slot}).then(r=>{if(live&&r.photo?.mediaType==='image/jpeg'&&typeof r.photo.base64==='string')setSrc('data:image/jpeg;base64,'+r.photo.base64)}).catch(()=>{})
  return()=>{live=false}
 },[client,id,slot])
 return src
}
export function PublishedAvatar({client,id,legacyUrl,initials}){
 const src=usePublicPhoto(client,id,'avatar'),[failed,setFailed]=useState(false)
 const url=src||legacyUrl||''
 useEffect(()=>setFailed(false),[url])
 return url&&!failed?<img src={url} alt="" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:initials
}
function WorkPhoto({client,id,slot,label,onOpen}){
 const src=usePublicPhoto(client,id,slot)
 return <button className="cn-work-photo" type="button" aria-label={label} disabled={!src} onClick={()=>src&&onOpen(src,label)}>{src?<img src={src} alt={label} loading="lazy"/>:<span><Images size={20}/> Cargando fotografía</span>}</button>
}
export function PublishedProfilePortfolio({client,id,compact=false,onPortfolio}){
 const {profile,loading,error}=usePublicProfile(client,id),[preview,setPreview]=useState(null)
 const photos=(profile?.photos||[]).filter(s=>/^work[1-6]$/.test(s))
 const title=profile?.highlights?.[0]?.title
 const description=profile?.highlights?.[0]?.description
 return <section className="card cn-published-portfolio">
 <div className="row sp"><b>{compact?'Portafolio de proyectos':'Portafolio de trabajos'}</b>{compact&&<button type="button" className="chip" onClick={onPortfolio}>Ver portafolio</button>}</div>
 {loading?<p className="mut" role="status">Cargando portafolio…</p>:error?<p className="mut">No se pudo cargar el portafolio. Vuelve a abrirlo para reintentar.</p>:photos.length?<>{!compact&&title&&<h3>{title}</h3>}{!compact&&description&&<p className="mut">{description}</p>}<p className="mut">{photos.length} fotografías publicadas</p><div className="cn-work-grid">{(compact?photos.slice(0,3):photos).map((slot,i)=><WorkPhoto key={slot} client={client} id={id} slot={slot} label={'Fotografía de trabajo '+(i+1)} onOpen={(src,label)=>setPreview({src,label})}/>)}</div></>:<div className="cn-portfolio-empty"><ImageOff size={24}/><p className="mut">Todavía no hay fotografías publicadas.</p></div>}
 {preview&&<div className="cn-image-viewer" role="dialog" aria-modal="true" aria-label={preview.label} onClick={()=>setPreview(null)} onKeyDown={e=>{if(e.key==='Escape')setPreview(null)}}><button autoFocus type="button" aria-label="Cerrar fotografía" onClick={()=>setPreview(null)}>×</button><img src={preview.src} alt={preview.label} onClick={e=>e.stopPropagation()}/></div>}
 </section>
}
export function PublishedProfileExperience({client,id}){
 const {profile}=usePublicProfile(client,id)
 const d=profile?.details
 if(!d)return null
 return <>{(d.years!=null||d.experience)&&<div className="card cn-profile-extra"><b><BriefcaseBusiness size={17}/> Experiencia laboral</b>{d.years!=null&&<strong>{d.years} años de experiencia</strong>}{d.experience&&<p>{d.experience}</p>}</div>}{d.training&&<div className="card cn-profile-extra"><b><GraduationCap size={17}/> Formación y certificaciones</b><p>{d.training}</p></div>}</>
}
