import {DocumentLinkIcon} from './DocumentLinkIcon.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {messagesRequest} from './messagesApi.js'
import {CheckCircle2,FileCheck,FolderOpen,CalendarDays,CalendarCheck,Layers,Wallet,ClipboardList,Handshake,UserRound,Clock3,ChevronDown,ArrowRight} from 'lucide-react'
import './agreementApproved.css'
import {RealContractDemo} from './RealContractDemo.jsx'
const dateCL=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')?d.split('-').reverse().join('-'):d
const clp=n=>'$'+Number(n).toLocaleString('es-CL')+' CLP'
const blankStage=()=>['','','','','']
const blank=project=>({title:project||'',scope:'',start:'',end:'',totalAmount:'',stages:[blankStage()]})
const percent=n=>Number(n).toLocaleString('es-CL',{maximumFractionDigits:2})+' %'
const ready=a=>!!(a?.confirmed?.client&&a?.confirmed?.provider)
const version=a=>a?.version||0
const fromAgreement=(a,project)=>a?{...a.data,totalAmount:a.data.totalAmount??a.data.stages.reduce((sum,s)=>sum+s[2],0),stages:a.data.stages.map(s=>[s[0],s[1],s[2],s[3]??'',s[4]??''])}:blank(project)
export function AgreementCards({agreement,providerLabel}){
 const data=agreement.data,stages=data.stages,total=stages.reduce((sum,s)=>sum+Number(s[2]),0),confirmed=ready(agreement)
 return <>
  <section className="mt-ag-card"><div className="mt-ag-heading"><FolderOpen size={20}/><h3>Resumen del proyecto</h3><span className={'mt-ag-status '+(confirmed?'ok':'')}>{confirmed?'Aprobado':'Por confirmar'}</span></div>
   <h4 className="mt-ag-project">{data.title}</h4><p className="mt-ag-scope">{data.scope}</p>
   <div className="mt-ag-total"><small>Monto total acordado</small><strong>{clp(total)}</strong></div>
   <div className="mt-ag-dates"><div><CalendarDays size={19}/><small>Inicio</small><b>{dateCL(data.start)}</b></div><div><CalendarCheck size={19}/><small>Término</small><b>{dateCL(data.end)}</b></div></div>
   <div className="mt-ag-counts"><span><Layers size={17}/>{stages.length} {stages.length===1?'etapa de ejecución':'etapas de ejecución'}</span><span><Wallet size={17}/>{stages.length} {stages.length===1?'pago':'pagos'}</span></div>
  </section>
  <section className="mt-ag-card"><div className="mt-ag-heading"><ClipboardList size={20}/><h3>Etapas acordadas</h3><small>Versión {agreement.version}</small></div>
   {stages.map((s,i)=><details key={agreement.version+':'+i} className="mt-ag-stage"><summary><span className="mt-ag-stage-num">{String(i+1).padStart(2,'0')}</span><span className="mt-ag-stage-name"><b>{s[0]}</b><small>{clp(s[2])}</small></span><ChevronDown size={18}/></summary><div className="mt-ag-stage-detail"><div><span>Fecha de entrega</span><b>{dateCL(s[1])}</b></div>{s[3]!=null&&<><div><span>Proporción del avance total</span><b>{percent(s[3])}</b></div><div className="mt-ag-weight" aria-label={'Proporción contractual '+percent(s[3])}><i style={{width:Math.max(0,Math.min(100,Number(s[3])))+'%'}}/></div><small>Proporción acordada, no avance ejecutado.</small></>}{s[4]&&<p className="mt-ag-scope">{s[4]}</p>}</div></details>)}
  </section>
  <section className="mt-ag-card"><div className="mt-ag-heading"><Handshake size={20}/><h3>Conformidad del acuerdo</h3></div>{['client','provider'].map(k=><div key={k} className="mt-ag-party"><span className="mt-ag-avatar"><UserRound size={18}/></span><span>{k==='client'?'Cliente':providerLabel||'Prestador de servicios'}</span><span className={agreement.confirmed[k]?'mt-ag-ok':'mt-ag-pending'}>{agreement.confirmed[k]?<CheckCircle2 size={17}/>:<Clock3 size={17}/>} {agreement.confirmed[k]?'Conforme':'Pendiente'}</span></div>)}<small>La conformidad del acuerdo previo no reemplaza la firma del contrato.</small></section>
 </>
}
export function AgreementNext({workflow,onNavigate,documents=[]}){
 const next=workflow?.next,one=workflow?.agreement?.data?.stages?.length===1,workTotal=one&&next?.target==='stages'&&next?.title==='Pagar etapa 1',contractFee=next?.target==='contract'&&['Pagar tarifa MATCHTER','Pagar modalidad Básica'].includes(next?.title)
 return <section className="mt-ag-card mt-ag-next"><small className="mt-ag-eyebrow">SIGUIENTE PASO</small><div className="mt-ag-next-title"><h3>{next?.title||'Comprobando estado…'}</h3>{workTotal&&<small>(Pago total de los trabajos)</small>}</div>
 {next?.target&&next.target!=='agreement'&&!next.waiting&&<button type="button" className="btn mt-ag-primary" onClick={()=>onNavigate(next.target)}>{next.title}<ArrowRight size={17}/></button>}
 {workTotal&&<small className="mt-ag-payment-note">Tu proyecto tiene una sola etapa. Este pago de prueba corresponde al monto total de los trabajos, no a la tarifa contractual.</small>}
 {contractFee&&<small className="mt-ag-payment-note">La tarifa corresponde a la gestión contractual. El seguimiento y respaldo son gratuitos. Beta: no se realizan cobros reales.</small>}
 <details className="mt-ag-docs"><summary><FolderOpen size={19}/><b>Revisar documentación y avances</b><ChevronDown size={17}/></summary><div className="mt-ag-doc-buttons">{documents.filter(d=>d[2]&&d[0]!=='agreement').map(([target,title])=><button key={target} type="button" className="btn out mt-doc-link" onClick={()=>onNavigate(target)}><DocumentLinkIcon target={target}/><span>{title}</span><ChevronDown className="mt-doc-chevron" size={15}/></button>)}</div></details></section>
}
export function RealProjectAgreement({context,project,onAdvance,standalone=false,footer=null}){
 const {client,role,requestId}=context
 const side=role==='Cliente'?'client':'provider'
 const [agreement,setAgreement]=useState(null),[loaded,setLoaded]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[edit,setEdit]=useState(null),[showContract,setShowContract]=useState(false)
 const alive=useRef(false),seq=useRef(0),saving=useRef(false),loading=useRef(false)
 const query={requestId}
 async function load(){
  if(loading.current||saving.current)return
  loading.current=true
  const ticket=++seq.current
  try{const r=await messagesRequest(client,'agreement',role,undefined,query)
   if(alive.current&&ticket===seq.current){setAgreement(r.agreement);setLoaded(true);setError('')}
  }catch(e){if(alive.current&&ticket===seq.current)setError(e.message)}
  finally{loading.current=false}
 }
 useEffect(()=>{alive.current=true;load();const timer=setInterval(load,8000);return()=>{alive.current=false;++seq.current;clearInterval(timer)}},[client,role,requestId])
 const openEdit=()=>setEdit({expectedVersion:version(agreement),data:fromAgreement(agreement,project)})
 const field=(k,v)=>setEdit(old=>({...old,data:{...old.data,[k]:v}}))
 const stage=(i,k,v)=>setEdit(old=>({...old,data:{...old.data,stages:old.data.stages.map((s,j)=>i===j?s.map((x,n)=>k===n?v:x):s)}}))
 const addStage=()=>setEdit(old=>({...old,data:{...old.data,stages:[...old.data.stages,blankStage()]}}))
 const removeStage=i=>setEdit(old=>({...old,data:{...old.data,stages:old.data.stages.filter((_,j)=>j!==i)}}))
 const draft=edit?.data
 const payments=draft?.stages.reduce((sum,s)=>sum+(Number(s[2])||0),0)||0
 const physical=(draft?.stages.reduce((sum,s)=>sum+Math.round((Number(s[3])||0)*100),0)||0)/100
 const totalsOK=!!draft&&Number(draft.totalAmount)>0&&payments===Number(draft.totalAmount)&&physical===100
 async function save(action,expectedVersion,data){
  if(saving.current)return
  saving.current=true;++seq.current;setBusy(true);setError('')
  try{const r=await messagesRequest(client,'agreement',role,{requestId,action,expectedVersion,...(data?{data}:{})})
   if(alive.current){setAgreement(r.agreement);setEdit(null);setLoaded(true);onAdvance?.()}
  }catch(e){if(alive.current){setError(e.message)}}
  finally{saving.current=false;if(alive.current)setBusy(false)}
 }
 const stale=edit&&edit.expectedVersion!==version(agreement)
 return <section className="wf-agreement" aria-label="Acuerdo previo al contrato">
  <div className="mt-ag-hero"><div><small className="mt-ag-eyebrow">FORMALIZACIÓN DEL PROYECTO</small><h2>Acuerdo previo al contrato</h2><p>{!loaded?'Consulta el estado de la preparación del acuerdo.':edit?'Define las condiciones, los montos, las etapas y los plazos del proyecto.':!agreement?'Prepara las condiciones, los montos, las etapas y los plazos del proyecto para que ambas partes puedan revisarlos y confirmarlos.':ready(agreement)?'Consulta los antecedentes y las condiciones acordadas por ambas partes.':'Revisa las condiciones propuestas y confirma el acuerdo o plantea los ajustes necesarios.'}</p></div><FileCheck size={33} strokeWidth={1.7}/></div>
  {!loaded?<p className="mut">Cargando acuerdo…</p>:edit?<form className="wf-form" onSubmit={e=>{e.preventDefault();if(stale||busy||!totalsOK)return;const data={...edit.data,totalAmount:Number(edit.data.totalAmount),stages:edit.data.stages.map(s=>[s[0],s[1],Number(s[2]),Number(s[3]),...(s[4]?.trim()?[s[4].trim()]:[])])};save('propose',edit.expectedVersion,data)}}>
   <h4>Datos acordados tras la visita</h4>
   <label>Proyecto<input required minLength={3} maxLength={150} value={edit.data.title} onChange={e=>field('title',e.target.value)}/></label>
   <label>Alcance y especificaciones (mínimo 20 caracteres)<textarea required minLength={20} maxLength={1800} rows={4} value={edit.data.scope} onChange={e=>field('scope',e.target.value)}/></label>
   <div className="wf-dates"><label>Inicio<input required type="date" value={edit.data.start} onChange={e=>field('start',e.target.value)}/></label><label>Término<input required type="date" min={edit.data.start||undefined} value={edit.data.end} onChange={e=>field('end',e.target.value)}/></label></div>
   <h4>Etapas, avance y pagos</h4>
   <p className="mut">Definan de común acuerdo cuántas etapas necesita el proyecto. Cada etapa corresponde a un pago. El porcentaje representa la parte de la obra a ejecutar en esa etapa, no necesariamente la proporción del precio.</p>
   <label>Valor total acordado (CLP)<input required type="number" min="1" max="5000000000000" step="1" value={edit.data.totalAmount} onChange={e=>field('totalAmount',e.target.value)}/></label>
   <div className="row sp"><b>{edit.data.stages.length} {edit.data.stages.length===1?'etapa · 1 pago':'etapas · '+edit.data.stages.length+' pagos'}</b><button type="button" className="chip mt-ag-add mt-ag-compact" disabled={busy||edit.data.stages.length>=50} onClick={addStage}>+ Agregar etapa</button></div>
   {edit.data.stages.map((s,i)=><fieldset key={i}><legend>Etapa {i+1} de {edit.data.stages.length}</legend><label>Trabajo a entregar<input required maxLength={200} value={s[0]} onChange={e=>stage(i,0,e.target.value)}/></label><label>Especificaciones y antecedentes acordados (opcional)<textarea maxLength={1200} rows={3} value={s[4]??''} onChange={e=>stage(i,4,e.target.value)} placeholder="Materiales, partidas, condiciones y precisiones conversadas para esta etapa"/></label><div className="wf-dates"><label>Fecha de entrega<input required type="date" min={edit.data.start||undefined} max={edit.data.end||undefined} value={s[1]} onChange={e=>stage(i,1,e.target.value)}/></label><label>Monto CLP<input required type="number" min="1" max="100000000000" step="1" value={s[2]} onChange={e=>stage(i,2,e.target.value)}/></label></div><label>Avance físico correspondiente a esta etapa (%)<input required type="number" min="0.01" max="100" step="0.01" value={s[3]} onChange={e=>stage(i,3,e.target.value)}/></label><button type="button" className="btn mt-ag-remove" disabled={busy||edit.data.stages.length===1} onClick={()=>removeStage(i)}>Eliminar etapa {i+1}</button></fieldset>)}
   <button type="button" className="btn mt-ag-add" disabled={busy||edit.data.stages.length>=50} onClick={addStage}>+ Agregar otra etapa</button>
   <div className="card"><div className="row sp"><span>Avance físico total</span><b>{percent(physical)} de 100 %</b></div><div className="row sp"><span>Pagos distribuidos</span><b>{clp(payments)}</b></div><div className="row sp"><span>Valor total acordado</span><b>{clp(draft.totalAmount||0)}</b></div><p role="status" className="mut">{totalsOK?'✓ Los porcentajes y los pagos cuadran.':'El avance debe sumar 100 % y los pagos deben coincidir con el valor total acordado.'}</p></div>
   <p className="mut">Al enviar esta propuesta confirmas estos antecedentes. La otra parte debe revisar y confirmar la misma versión.</p>
   {stale&&<p className="wf-error" role="alert">La otra parte cambió la propuesta. Vuelve a revisar la última versión antes de enviar ajustes.</p>}
   <button className="btn mt-ag-submit" disabled={busy||stale||ready(agreement)||!totalsOK}>{busy?'Guardando…':'Proponer y confirmar acuerdo'}</button>
   <button type="button" className="btn mt-ag-secondary" disabled={busy} onClick={()=>setEdit(null)}>Volver al acuerdo</button>
  </form>:agreement?<><AgreementCards agreement={agreement} providerLabel={context.providerLabel}/>
  {ready(agreement)?<><p className="mt-ag-confirm-note" role="status"><CheckCircle2 size={16}/> Ambas partes confirmaron esta versión.</p>{!standalone&&<><button type="button" className="btn" onClick={()=>setShowContract(v=>!v)}>{showContract?'Cerrar documento':'Leer y firmar contrato'}</button>{showContract&&<RealContractDemo key={agreement.version} context={context} agreement={agreement}/>}</>}</>:<>
  {!agreement.confirmed[side]&&<button type="button" className="btn" disabled={busy} onClick={()=>save('confirm',agreement.version)}>Confirmar que acordamos trabajar juntos</button>}
  <button type="button" className="btn out" disabled={busy} onClick={openEdit}>Proponer ajustes al acuerdo</button><p className="mut">Una propuesta nueva requiere confirmación de ambas partes.</p></>}</>:<><p className="mut">Todavía no hay una propuesta registrada.</p><button type="button" className="btn" onClick={openEdit}>Preparar acuerdo</button></>}
  {loaded&&!edit&&agreement&&footer}{error&&<p className="wf-error" role="alert">{error} <button type="button" className="chip" onClick={load}>Reintentar</button></p>}
 </section>
}
