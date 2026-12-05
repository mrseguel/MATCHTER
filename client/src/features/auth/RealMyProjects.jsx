import {ProjectStageDownloads} from './DossierPermanentAccess.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {CheckCircle2,Clock3,Circle,ClipboardList,FileText,FolderOpen,Pencil} from 'lucide-react'
import {CardMainPhoto} from './SwipeMedia.jsx'
import {Overlay} from '../../approved/visual.js'
import {MyProjects} from '../projects/MyProjects.jsx'
import {messagesRequest} from './messagesApi.js'
import {Thread} from './RealMessages.jsx'
import {ProjectFunctionScreen} from './ProjectFunctionScreen.jsx'
import {projectScreen} from './projectScreenModel.mjs'
import {ProjectDossierPanel} from './ProjectDossierPanel.jsx'
import './realMyProjects.css'
import {ProjectsIntro,PublicProjectForm,ProjectSummary,projectCard,useMySwipePublications} from './PublicSwipeProjects.jsx'

const threadOf=p=>({id:p.id,project:p.title,peerName:p.person,peerRole:p.peerRole})
function ProjectDocument({client,role,project,target,onBack,onUpdated}){
 const [screen,setScreen]=useState(projectScreen(target)),[workflow,setWorkflow]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(true),[claimStage,setClaimStage]=useState(null)
 const alive=useRef(true),seq=useRef(0)
 async function refresh(){const n=++seq.current;setBusy(true);setError('');try{const r=await messagesRequest(client,'workflow',role,undefined,{requestId:project.id});if(alive.current&&seq.current===n)setWorkflow(r)}catch(e){if(alive.current&&seq.current===n){setWorkflow(null);setError(e.message)}}finally{if(alive.current&&seq.current===n)setBusy(false)}}
 useEffect(()=>{alive.current=true;refresh();return()=>{alive.current=false;++seq.current}},[client,role,project.id])
 const update=()=>{refresh();onUpdated?.()}
 const thread=threadOf(project)
 if(screen==='chat')return <Thread client={client} role={role} thread={thread} onBack={onBack}/>
 return <ProjectFunctionScreen client={client} role={role} thread={thread} target={screen} workflow={workflow} error={error} claimStage={claimStage} onClaim={stage=>{setClaimStage(stage);setScreen('claims')}} onNavigate={setScreen} onRefresh={update} onBack={onBack}/>
}

export function RealMyProjects({client,role,onPublic,onHeaderChange}){
 const publications=useMySwipePublications({client,role,onExplore:onPublic})
 const [publicationScreen,setPublicationScreen]=useState(null)
 const publicItems=role==='Cliente'?publications.data?.projects||[]:[]
 const currentPublication=publicItems.find(p=>p.id===publicationScreen?.id)
 useEffect(()=>{setPublicationScreen(null)},[client,role])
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
 <MyProjects renderPeerPhoto={(p,fallback)=>p.peerProfileId&&role==='Cliente'?<CardMainPhoto client={client} role={role} profileId={p.peerProfileId}>{fallback}</CardMainPhoto>:fallback} onHeaderChange={onHeaderChange} realProjects={projects} role={role} busy={busy} error={error} hasMore={!!cursor} onMore={()=>load(cursor)} onRetry={()=>load()} onPublic={role==='Cliente'?undefined:onPublic} renderPublicHeader={role==='Cliente'?()=> <section className="mp-public-header"><ProjectsIntro busy={!publications.data||publications.busy} onAdd={()=>setPublicationScreen({mode:'create'})}/></section>:undefined}
 publicProjects={role==='Cliente'?publicItems:null} publicationActiveId={publications.data?.selectedProjectId} publicationLoading={publications.loading} publicationError={role==='Cliente'?publications.error:''} onPublicationRetry={publications.retry} publicationBusy={publications.busy}
 onPublicationOpen={(id,mode)=>setPublicationScreen({id,mode})} onPublicationUse={publications.use} onPublicationClose={publications.close}
 onOpen={v=>setDocument({project:v.project,target:v.t})}
 renderStageDownloads={p=><ProjectStageDownloads key={p.id} client={client} role={role} requestId={p.id} enabled={p.formal&&p.documentAccessAvailable}/>} renderDossier={p=><ProjectDossierPanel key={p.id} compact client={client} role={role} requestId={p.id} access={{download:p.canDossier===true,zipEnabled:p.canZip===true}}/>}/>
 {role==='Cliente'&&publicationScreen&&<Overlay title={publicationScreen.mode==='create'?'Agregar proyecto':publicationScreen.mode==='edit'?'Modificar mi proyecto':'Detalle del proyecto'} onBack={()=>setPublicationScreen(null)}>
 <section className="mp-public-detail">
 {publications.error&&<p role="alert">{publications.error}</p>}
 {publicationScreen.mode==='create'||publicationScreen.mode==='edit'&&currentPublication?<PublicProjectForm key={publicationScreen.mode+':'+(currentPublication?.id||'new')} client={client} role={role} project={publicationScreen.mode==='edit'?currentPublication:null} busy={publications.busy} onBack={()=>setPublicationScreen(null)} onSubmit={async values=>{const ok=publicationScreen.mode==='edit'?await publications.edit(currentPublication.id,values):await publications.create(values);if(ok)setPublicationScreen(null)}}/>:currentPublication?<><ProjectSummary client={client} role={role} project={projectCard(currentPublication).project}/>{currentPublication.published&&<button type="button" className="sw-project-navy mt-detail-edit" onClick={()=>setPublicationScreen({id:currentPublication.id,mode:'edit'})}><Pencil size={17}/> Modificar mi proyecto</button>}</>:<p>Proyecto no disponible.</p>}
 </section></Overlay>}
 {document&&<ProjectDocument key={document.project.id+':'+document.target} client={client} role={role} project={document.project} target={document.target} onUpdated={refresh} onBack={()=>{setDocument(null);refresh()}}/>}
 </div>
}
