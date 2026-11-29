import {ProjectStageDownloads} from './DossierPermanentAccess.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {Overlay} from '../../approved/visual.js'
import {MyProjects} from '../projects/MyProjects.jsx'
import {messagesRequest} from './messagesApi.js'
import {Thread} from './RealMessages.jsx'
import {RealProjectAgreement} from './RealProjectAgreement.jsx'
import {RealContractDemo} from './RealContractDemo.jsx'
import {RealStageDemo} from './RealStageDemo.jsx'
import {StageClaimsPanel} from './StageClaimsPanel.jsx'
import {RealProjectReview} from './RealProjectReview.jsx'
import {ProjectDossierPanel} from './ProjectDossierPanel.jsx'
import './realMyProjects.css'

const threadOf=p=>({id:p.id,project:p.title,peerName:p.person,peerRole:p.peerRole})
const titles={agreement:'Acuerdo previo',contract:'Contrato escrito',stages:'Etapas y pagos',claims:'Reclamos y mediación',dossier:'Expediente integral de respaldo',review:'Recepción y calificación',coordination:'Visitas y cotizaciones'}
function ProjectDocument({client,role,project,target,onBack,onUpdated}){
 const [screen,setScreen]=useState(target),[workflow,setWorkflow]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(true),[claimStage,setClaimStage]=useState(null)
 const alive=useRef(true),seq=useRef(0)
 async function refresh(){const n=++seq.current;setBusy(true);setError('');try{const r=await messagesRequest(client,'workflow',role,undefined,{requestId:project.id});if(alive.current&&seq.current===n)setWorkflow(r)}catch(e){if(alive.current&&seq.current===n){setWorkflow(null);setError(e.message)}}finally{if(alive.current&&seq.current===n)setBusy(false)}}
 useEffect(()=>{alive.current=true;refresh();return()=>{alive.current=false;++seq.current}},[client,role,project.id])
 const update=()=>{refresh();onUpdated?.()}
 const thread=threadOf(project)
 const context={client,role,requestId:project.id,dossierEnabled:workflow?.dossierAccess!==undefined,stageMessagesAvailable:workflow?.stageMessagesAvailable===true,stageEvidenceAvailable:workflow?.stageEvidenceAvailable===true,providerLabel:workflow?.providerLabel||project.peerRole,onClaim:workflow?.claimsAvailable?stage=>{setClaimStage(stage);setScreen('claims')}:undefined}
 if(screen==='chat'||screen==='coordination')return <Thread client={client} role={role} thread={thread} onBack={onBack}/>
 return <Overlay title={titles[screen]||'Proyecto'} onBack={onBack}>
 <div className="card"><b>{project.title}</b><p className="mut">{workflow?.next?.title||'Consultando estado del proyecto'}</p></div>
 {error&&<div role="alert"><p>{error}</p><button className="btn out" onClick={refresh}>Reintentar</button></div>}
 {!workflow?(busy?<p role="status" className="mut">Cargando documentación…</p>:null):
 screen==='agreement'?<RealProjectAgreement context={context} project={project.title} standalone onAdvance={update}/>:
 screen==='contract'&&workflow.agreement?.confirmed?.client&&workflow.agreement?.confirmed?.provider?<RealContractDemo context={context} agreement={workflow.agreement} standalone onAdvance={update}/>:
 screen==='stages'&&workflow.stagesAvailable&&workflow.contract?<RealStageDemo context={context} contract={workflow.contract} onAdvance={update} onComplete={()=>{if(role==='Cliente')setScreen('review')}}/>:
 screen==='claims'&&workflow.claimsAvailable&&workflow.stagesAvailable?<StageClaimsPanel client={client} role={role} thread={thread} initialStage={claimStage} onBack={onBack}/>:
 screen==='review'&&workflow.complete&&workflow.contract?<RealProjectReview context={context} contract={workflow.contract} providerName={project.person} onSaved={update} onLater={onBack}/>:
 screen==='dossier'?<ProjectDossierPanel client={client} role={role} requestId={project.id} access={workflow.dossierAccess}/>:
 <p className="mut">Esta sección todavía no está disponible para el estado actual del proyecto.</p>}
 </Overlay>
}

export function RealMyProjects({client,role,onPublic}){
 const [projects,setProjects]=useState([]),[cursor,setCursor]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState(''),[document,setDocument]=useState(null)
 const alive=useRef(true),seq=useRef(0),loading=useRef(false)
 async function load(before=null,refreshOnly=false){
  if(loading.current)return
  loading.current=true;const n=++seq.current;setBusy(true);setError('')
  try{
   const data=await messagesRequest(client,'my-projects',role,undefined,before?{before}:{})
   if(!Array.isArray(data.projects)||data.hasMore===true&&typeof data.nextCursor!=='string')throw Error('Listado de proyectos no válido')
   if(!alive.current||seq.current!==n)return
   setProjects(old=>{if(refreshOnly){const fresh=new Map(data.projects.map(p=>[p.id,p]));return old.map(p=>fresh.get(p.id)||p)}return before?[...new Map([...old,...data.projects].map(p=>[p.id,p])).values()]:data.projects})
   if(!refreshOnly)setCursor(data.hasMore===true?data.nextCursor:null)
  }catch(e){if(alive.current&&seq.current===n)setError(e.message)}
  finally{if(seq.current===n){loading.current=false;if(alive.current)setBusy(false)}}
 }
 useEffect(()=>{alive.current=true;loading.current=false;load();return()=>{alive.current=false;++seq.current;loading.current=false}},[client,role])
 const refresh=()=>load(null,true)
 return <div className="real-my-projects">
 <MyProjects realProjects={projects} role={role} busy={busy} error={error} hasMore={!!cursor} onMore={()=>load(cursor)} onRetry={()=>load()} onPublic={onPublic}
 onOpen={v=>setDocument({project:v.project,target:v.t})}
 renderStageDownloads={p=><ProjectStageDownloads key={p.id} client={client} role={role} requestId={p.id} enabled={p.formal&&p.documentAccessAvailable}/>} renderDossier={p=><ProjectDossierPanel key={p.id} compact client={client} role={role} requestId={p.id} access={{download:p.canDossier===true,zipEnabled:p.canZip===true}}/>}/>
 {document&&<ProjectDocument key={document.project.id+':'+document.target} client={client} role={role} project={document.project} target={document.target} onUpdated={refresh} onBack={()=>{setDocument(null);refresh()}}/>}
 </div>
}
