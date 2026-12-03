import React,{useEffect,useState} from 'react'
import {CalendarDays,CalendarCheck,Clock3,FileText,CheckCircle2} from 'lucide-react'
import {messagesRequest} from './messagesApi.js'
import {coordinationEntries} from './projectConsultationModel.mjs'
import {ProjectConsultationIntro} from './ProjectConsultationIntro.jsx'
import './projectConsultation.css'
const dateOnly=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v.split('-').reverse().join('-'):'No registrada'
const stamp=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?new Date(v).toLocaleString('es-CL',{timeZone:'America/Santiago',dateStyle:'short',timeStyle:'short'}):'No registrada'
const money=n=>'$'+n.toLocaleString('es-CL')+' CLP'
const outcomes={attended:'Asistencia confirmada',not_received:'No fue recibido',no_show:'Prestador no asistió',other:'Otro resultado informado'}
function DateFields({value,label}){return <div className="mt-consult-date"><b>{label}</b><div className="mt-ag-dates"><div><CalendarDays size={18}/><small>Fecha</small><b>{dateOnly(value?.date)}</b></div><div><Clock3 size={18}/><small>Hora</small><b>{value?.time||'No registrada'}</b></div></div></div>}
export function CoordinationCards({records}){
 if(!records.length)return <section className="mt-ag-card"><h3>Sin visitas ni cotizaciones registradas</h3><p className="mt-ag-scope">Aquí podrás consultar las coordinaciones y propuestas económicas de tu proyecto cuando existan.</p></section>
 return records.map(x=><section key={x.id} className="mt-ag-card mt-consult-card">
 <div className="mt-ag-heading">{x.kind==='visit'?<CalendarCheck size={21}/>:<FileText size={21}/>}<h3>{x.kind==='visit'?'Visita técnica':'Cotización'} N.º {x.number}</h3>{(x.kind==='visit'&&x.status==='Visita realizada'||x.kind==='quote'&&x.quote)&&<CheckCircle2 size={19} color="#16934a"/>}</div>
 <span className="mt-consult-status">{x.status}</span><small>Solicitud registrada: {stamp(x.createdAt)}</small>
 {x.kind==='visit'?<>{x.scheduled?<DateFields value={x.scheduled} label="Horario acordado"/>:!x.proposal&&<small>No hay fecha y hora acordadas.</small>}{x.proposal&&<DateFields value={x.proposal} label="Propuesta pendiente de confirmación"/>}<div className="mt-consult-results"><b>Resultado de la visita</b>{x.reports.map(({side,report})=><div key={side}><div className="mt-consult-report"><span>{side==='client'?'Cliente':'Prestador de servicios'}</span><span className={report?.outcome==='attended'?'mt-ag-ok':'mt-ag-pending'}>{report?outcomes[report.outcome]||'Resultado informado':'Sin resultado registrado'}</span></div>{report?.note&&<p className="mt-ag-scope">{report.note}</p>}{report?.at&&<small>{stamp(report.at)}</small>}</div>)}</div></>:x.quote?<><div className="mt-consult-money"><small>Monto total cotizado</small><strong>{money(x.quote.amount)}</strong><small>Emitida: {stamp(x.quote.submittedAt)}</small></div><b>Descripción y condiciones</b><p className="mt-ag-scope">{x.quote.detail||'Sin descripción registrada'}</p></>:<p className="mt-ag-scope">Todavía no hay una cotización registrada.</p>}
 </section>)
}
export function ProjectCoordinationView({client,role,requestId,project}){
 const [records,setRecords]=useState(null),[error,setError]=useState(''),[retry,setRetry]=useState(0)
 useEffect(()=>{let live=true,busy=false;setRecords(null);setError('');async function refresh(){if(!live||busy||document.visibilityState==='hidden')return;busy=true;try{const q=await messagesRequest(client,'coordination',role,undefined,{requestId});const data=coordinationEntries(q);if(live){setRecords(data);setError('')}}catch(e){if(live)setError(e.message)}finally{busy=false}}refresh();const timer=setInterval(refresh,8000);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);return()=>{live=false;clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}},[client,role,requestId,retry])
 return <div className="mt-consult-root"><ProjectConsultationIntro title="Visitas y cotizaciones" description="Consulta las coordinaciones y propuestas económicas de tu proyecto." Icon={CalendarDays} project={project}/>{error&&<div className="mt-ag-card" role="alert"><p>{error}</p><button type="button" className="btn out" onClick={()=>setRetry(n=>n+1)}>Reintentar</button></div>}{records===null?!error&&<p role="status" className="mut">Consultando antecedentes…</p>:<CoordinationCards records={records}/>}</div>
}
