import React,{useState} from 'react'
import {CheckCircle2,Clock3,Lock} from 'lucide-react'
import {DualStageProgress} from './DualStageProgress.jsx'
const money=n=>Number(n).toLocaleString('es-CL',{style:'currency',currency:'CLP'})
const dateCL=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?d.split('-').reverse().join('-'):d
const stamp=d=>d?new Date(d).toLocaleString('es-CL'):''
const labels={pending:'Pendiente de inicio',in_progress:'En ejecución',delivered:'Entrega notificada',accepted:'Etapa recibida conforme'}
function ProgressEntry({stage,busy,save}){
 const [value,setValue]=useState(String(stage.progressPercent))
 const n=Number(value),valid=value.trim()!==''&&Number.isFinite(n)&&n>stage.progressPercent&&n<=100&&Math.abs(n*100-Math.round(n*100))<1e-7
 return <div className="ct-form">
  <label>Avance de esta etapa (%)<input type="number" min={stage.progressPercent} max="100" step="0.01" value={value} onChange={e=>setValue(e.target.value)}/></label>
  <button type="button" className="btn out" disabled={busy||!valid} onClick={()=>save('progress',stage,n)}>Registrar avance</button>
 </div>
}
export function DirectStagePanel({state,side,context,busy,save,accepted,setAccepted,renderDownload}){
 const current=state.continuity?state.documentaryCurrentStage:state.currentStage
 const s=state.stages.find(t=>t.stageNo===current)
 const allWeighted=!state.dualProgress&&state.stages.every(t=>Number.isFinite(t.physicalPercent))
 const physical=allWeighted?state.stages.reduce((n,t)=>n+t.physicalPercent*t.progressPercent/100,0):null
 return <>
 {state.dualProgress&&<div className="mt-basic-stage-badge"><CheckCircle2 size={18}/> MATCHTER Básico</div>}<p className="mut">Sin resguardo de fondos. Los pagos de los trabajos se coordinan directamente entre las partes; los montos de obra son informativos.</p>
 <div className="wf-progress"><div><CheckCircle2 size={18} color="#16934a"/><span>Contrato formalizado · demo</span></div><div>{state.complete?<CheckCircle2 size={18} color="#16934a"/>:<Clock3 size={18}/>}<span>Etapas recibidas: {state.stages.filter(t=>t.acceptedAt).length} de {state.stages.length}</span></div><div><CheckCircle2 size={18} color={state.complete?'#16934a':'#a5aab4'}/><span>Recepción conforme</span></div></div>
 {physical!==null&&<div className="mut">Avance físico global informado: {physical.toLocaleString('es-CL',{maximumFractionDigits:2})} %</div>}
 {state.dualProgress?<DualStageProgress state={state} side={side} context={context} busy={busy} save={save} renderDownload={renderDownload}/>:state.stages.map(t=>{const done=!!t.acceptedAt,locked=!state.complete&&t.stageNo>state.currentStage,Icon=done?CheckCircle2:locked?Lock:Clock3,color=done?'#16934a':t.startedAt?'#b77908':'#9299a4';return <React.Fragment key={t.stageNo}><div className="wf-stage" style={{borderLeft:'3px solid '+color,padding:'10px 9px',margin:'6px 0'}}><div style={{display:'flex',gap:8,minWidth:0}}><Icon size={21} color={color} style={{flexShrink:0}}/><div><b>Etapa {t.stageNo} · {t.title}</b><small>Entrega prevista: {dateCL(t.date)}{t.physicalPercent!=null?' · Peso físico: '+t.physicalPercent+' %':''}</small><small style={{fontWeight:600,color}}>{locked?'Pendiente de etapa anterior':labels[t.status]}</small><small>Avance informado: {t.progressPercent} %</small>{t.startedAt&&<small>Inicio: {stamp(t.startedAt)}</small>}{t.deliveredAt&&<small>Entrega: {stamp(t.deliveredAt)}</small>}{t.acceptedAt&&<small>Recepción: {stamp(t.acceptedAt)}</small>}{Array.isArray(t.history)&&t.history.some(e=>e.action==='progress')&&<details><summary>Historial de avances</summary>{t.history.filter(e=>e.action==='progress').map((e,i)=><small key={i}>Avance informado: {e.progressPercent}% · {stamp(e.at)}</small>)}</details>}</div></div><b style={{whiteSpace:'nowrap'}}>{money(t.amount)}</b></div>{renderDownload?.(t)}</React.Fragment>})}
 <div className="row sp"><span>Total contractual · informativo</span><b>{money(state.stages.reduce((n,t)=>n+t.amount,0))}</b></div>
 {state.continuity&&state.documentaryComplete&&!state.complete&&<p className="mut" role="status">Seguimiento documental completado. Existen recepciones conformes pendientes.</p>}
 {state.complete?<div className="wf-done"><CheckCircle2 size={21}/> Proyecto recibido conforme.</div>:s&&<>
 {!state.dualProgress&&!s.startedAt&&['client','provider'].includes(side)&&<button type="button" className="mt-dual-btn navy" disabled={busy} onClick={()=>save('start',s)}>Registrar inicio de etapa {s.stageNo}</button>}
 {s.startedAt&&!s.deliveredAt&&(side==='provider'?<>{!state.dualProgress&&<ProgressEntry key={s.stageNo+':'+s.progressPercent} stage={s} busy={busy} save={save}/>}<button type="button" className="btn" disabled={busy} onClick={()=>{if(window.confirm('¿Notificar la entrega completa de esta etapa?'))save('deliver',s)}}>Notificar entrega de etapa {s.stageNo}</button></>:<p className="mut">Trabajos en ejecución. Esperando la entrega de esta etapa.</p>)}
 {s.deliveredAt&&(side==='client'?<><label className="wf-confirm"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/> Recibí conforme los trabajos acordados de esta etapa.</label><p className="mut">Esta confirmación registra la recepción de los trabajos; no autoriza ni realiza una transferencia de dinero.</p><button type="button" className="btn gr" disabled={busy||!accepted} onClick={()=>save('accept',s)}>Confirmar recepción de etapa {s.stageNo}</button></>:<p className="mut">Entrega notificada. Esperando recepción conforme del cliente.</p>)}
 </>}
 </>
}
