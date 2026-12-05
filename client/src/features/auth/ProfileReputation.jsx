import React,{useId,useState} from 'react'
import {ChevronRight,UserRound} from 'lucide-react'
import {displayRole} from '../../profileRoles.js'
import './profileReputation.css'

const star='M12 2.5 14.9 8.6 21.6 9.5 16.7 14.2 17.9 20.9 12 17.7 6.1 20.9 7.3 14.2 2.4 9.5 9.1 8.6Z'
const fmt=n=>n.toLocaleString('es-CL',{minimumFractionDigits:1,maximumFractionDigits:1})
// Only pass participant-authorized reviews from a trusted reputation service.
// Existing project_review_demos are explicitly private and do not qualify.
export function summarizeReviews(reviews){
 if(!Array.isArray(reviews))return {available:false,count:null,average:null,buckets:[0,0,0,0,0]}
 const valid=reviews.filter(r=>Number.isInteger(r?.score)&&r.score>=1&&r.score<=5)
 const buckets=[0,0,0,0,0];valid.forEach(r=>buckets[r.score-1]++)
 return {available:true,count:valid.length,average:valid.length?valid.reduce((s,r)=>s+r.score,0)/valid.length:null,buckets}
}
export function RatingStars({value=0}){
 const uid=useId()
 return <svg className="pr-stars" viewBox="0 0 120 24" aria-hidden="true" focusable="false">{[0,1,2,3,4].map(i=>{const id=uid+'-star-'+i,part=Math.min(1,Math.max(0,(value??0)-i));return <g key={i} transform={'translate('+(i*24)+' 0)'}><defs><clipPath id={id}><rect x="2.4" y="0" width={19.2*part} height="24"/></clipPath></defs><path d={star} fill="var(--pr-empty,#dce2e8)"/><path d={star} fill="#ffd447" stroke="#dca817" strokeWidth=".6" clipPath={'url(#'+id+')'}/></g>})}</svg>
}
export function ProfileRating({reviews=null,onOpen,disabled=false,qa=false}){
 const {average,count,available}=summarizeReviews(reviews)
 const label=available?(count===1?'1 calificación':count+' calificaciones'):'Sin datos aún'
 return <button type="button" className="pr-rating" disabled={disabled} aria-label={'Ver calificaciones: '+(average===null?label:fmt(average)+' de 5, '+label)} onClick={onOpen}><span className="pr-score">{average===null?'—/5':fmt(average)+'/5'}</span><span className="pr-rating-copy"><RatingStars value={average}/><span className="pr-count">{label}{qa?' · Prueba':''}<ChevronRight size={12}/></span></span></button>
}
export function ReputationPage({role,reviews=null,qa=false}){
 const {average,count,available,buckets}=summarizeReviews(reviews),[sort,setSort]=useState('recent')
 const valid=Array.isArray(reviews)?reviews.filter(r=>Number.isInteger(r?.score)&&r.score>=1&&r.score<=5):[]
 const byDate=(a,b)=>(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0)
 const ordered=[...valid].sort((a,b)=>sort==='highest'?b.score-a.score||byDate(a,b):sort==='lowest'?a.score-b.score||byDate(a,b):byDate(a,b))
 return <section className="pr-page" aria-label="Calificaciones del perfil"><div className="pr-summary"><div className="pr-overview"><span className="pr-score">{average===null?'—/5':fmt(average)+'/5'}</span><RatingStars value={average}/><small>{available?count+' '+(count===1?'calificación':'calificaciones'):'Sin datos aún'}</small></div><div className="pr-distribution">{[5,4,3,2,1].map(n=><div className="pr-bar-row" key={n}><span>{n} ★</span><span className="pr-track"><span style={{width:(count?buckets[n-1]/count*100:0)+'%'}}/></span><small>{available?buckets[n-1]:'—'}</small></div>)}</div><div className="pr-role"><UserRound size={16}/> Reputación · {displayRole(role)}</div></div>{qa&&<p className="mut">Reputación de prueba · no se publica ni afecta la reputación real.</p>}<h3>Opiniones recibidas</h3><div className="mp-filter pr-filters" role="group" aria-label="Orden de calificaciones">{[['recent','Recientes'],['highest','Mejores'],['lowest','Menores']].map(([key,label])=><button type="button" key={key} aria-pressed={sort===key} className={sort===key?'active':''} onClick={()=>setSort(key)}>{label}</button>)}</div>{ordered.length?ordered.map((r,i)=><article className="pr-review" key={r.id||i}><div className="pr-review-head"><span className="pr-review-avatar"><UserRound size={20}/></span><div><b>{r.reviewerName||'Usuario de MATCHTER'}</b><small>{r.reviewerRole||''}{r.createdAt?' · '+new Date(r.createdAt).toLocaleDateString('es-CL'):''}</small></div><RatingStars value={r.score}/></div>{r.comment&&<p>{r.comment}</p>}</article>):<div className="pr-review"><b>{available?'Aún no tienes calificaciones':'Reputación en integración'}</b><p>{available?'Las opiniones recibidas aparecerán aquí.':'Las calificaciones de proyectos de prueba no se publican en los perfiles. Cuando esté conectada la reputación, podrás consultar aquí las opiniones de esta modalidad.'}</p></div>}</section>
}
