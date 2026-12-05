import {ProjectStageDownloads} from './DossierPermanentAccess.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {CheckCircle2,Clock3,Circle,ClipboardList,FileText,FolderOpen} from 'lucide-react'
import {PaymentsConsultation,InspectionConsultation,ClosingConsultation,ClaimsConsultation} from './ProjectConsultationViews.jsx'
import {CardMainPhoto} from './SwipeMedia.jsx'
import {ProjectConsultationIntro} from './ProjectConsultationIntro.jsx'
import {Overlay} from '../../approved/visual.js'
import {MyProjects} from '../projects/MyProjects.jsx'
import {messagesRequest} from './messagesApi.js'
import {Thread} from './RealMessages.jsx'
import {RealProjectAgreement,AgreementNext} from './RealProjectAgreement.jsx'
import {RealContractDemo} from './RealContractDemo.jsx'
import {RealStageDemo} from './RealStageDemo.jsx'
import {StageClaimsPanel} from './StageClaimsPanel.jsx'
import {RealProjectReview} from './RealProjectReview.jsx'
import {ProjectDossierPanel} from './ProjectDossierPanel.jsx'
import {ProjectCoordinationView} from './ProjectCoordinationView.jsx'
import './realMyProjects.css'
import {ProjectsIntro,PublicProjectForm,ProjectSummary,projectCard,useMySwipePublications} from './PublicSwipeProjects.jsx'

const threadOf=p=>({id:p.id,project:p.title,peerName:p.person,peerRole:p.peerRole})
const titles={agreement:'Acuerdo previo',contract:'Contrato escrito',notary:'Trámite notarial',contractDocument:'Contrato escrito',stages:'Etapas y avances',progress:'Etapas y avances',claims:'Reclamos y mediación',dossier:'Expediente integral de respaldo',review:'Recepción y cierre',coordination:'Visitas y cotizaciones',payments:'Pagos y comprobantes',inspection:'Inspecciones técnicas'}
function ProgressView({context,project,workflow}){
 const [tracking,setTracking]=useState(null),[error,setError]=useState('');
 useEffect(()=>{let live=true,busy=false;setError('');setTracking(null);async function refresh(){if(!live||busy||!workflow.stagesAvailable||document.visibilityState==='hidden')return;busy=true;try{const r=await messagesRequest(context.client,'stages',context.role,undefined,{requestId:project.id});if(r.digest!==workflow.contract?.digest)throw Error('El contrato cambió. Vuelve a abrir el proyecto.');if(live){setTracking(r);setError('')}}catch(e){if(live)setError(e.message)}finally{busy=false}}refresh();const timer=setInterval(refresh,8000);window.addEventListener('focus',refresh);return()=>{live=false;clearInterval(timer);window.removeEventListener('focus',refresh)}},[context.client,context.role,project.id,workflow.contract?.digest,workflow.stagesAvailable]);
 const stages=tracking?.stages||[],direct=tracking?.paymentMode==='direct',accepted=t=>direct?!!t.acceptedAt:!!(t.deliveredAt&&t.fundedAt&&t.releasedAt),received=stages.filter(accepted).length;
 const weighted=direct&&stages.length>0&&stages.every(t=>Number.isFinite(t.physicalPercent)&&Number.isFinite(t.progressPercent))&&Math.abs(stages.reduce((n,t)=>n+t.physicalPercent,0)-100)<.00001;
 const physical=weighted?Math.round(stages.reduce((n,t)=>n+t.physicalPercent*t.progressPercent/100,0)*100)/100:null;
 const completion=stages.length?Math.round(received/stages.length*100):0,percent=physical??completion;
 return <section className="mp-root"><div className="mp-card"><div className="mp-row"><h3>Avance del proyecto</h3></div>{!workflow.stagesAvailable?<p className="mut">Disponible al formalizar el contrato.</p>:error?<p role="alert">{error}</p>:!tracking?<p role="status">Consultando avances…</p>:<><div className="mp-ringrow"><svg viewBox="0 0 100 100" width="92" height="92" aria-label={weighted?'Avance físico informado':'Etapas recibidas'}><circle cx="50" cy="50" r="42" stroke="#e6e9ef" strokeWidth="8" fill="none"/><circle cx="50" cy="50" r="42" stroke={tracking.complete?'#16934a':'var(--mp-navy-ink)'} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={264*percent/100+' 264'} transform="rotate(-90 50 50)"/><text x="50" y="56" fontSize="20" textAnchor="middle" fontWeight="600" fill="currentColor">{percent}%</text></svg><div><b>{weighted?'Avance físico informado':'Etapas recibidas conforme'}</b><span>{received} de {stages.length} etapas</span><span>{tracking.complete?'Proyecto recibido conforme':'Etapa actual: '+(tracking.currentStage??'Por registrar')}</span></div></div>{!weighted&&<small>Porcentaje de etapas recibidas, no una medición del avance físico.</small>}{tracking.demo&&<small>Registros de prueba; no acreditan ejecución ni pagos reales.</small>}</>}</div>{stages.map(t=>{const done=accepted(t),status=done?'Recibida conforme':t.deliveredAt?'Entrega notificada':t.startedAt?'En ejecución':direct?'Pendiente de inicio':t.fundedAt?'Depósito de prueba registrado':'Pendiente';const Icon=done?CheckCircle2:t.startedAt||t.deliveredAt?Clock3:Circle;return <article className="mp-card" key={t.stageNo}><div className="mp-row"><Icon color={done?'#16934a':'var(--mp-navy-ink)'} size={20}/><b style={{flex:1}}>Etapa {t.stageNo} · {t.title}</b></div><small>{status}</small><small>Entrega pactada: {t.date||'Por registrar'}</small>{Number.isFinite(t.progressPercent)&&<div className="mp-progress"><div><span>Avance informado</span><b>{t.progressPercent}%</b></div><div className="mp-bar"><i style={{width:t.progressPercent+'%',background:'#13202d'}}/></div></div>}{[['Inicio registrado',t.startedAt],['Entrega registrada',t.deliveredAt],['Recepción registrada',direct?t.acceptedAt:done?t.releasedAt:null]].filter(x=>x[1]).map(([label,value])=><small key={label}>{label}: {new Date(value).toLocaleString('es-CL')}</small>)}{Array.isArray(t.history)&&t.history.filter(e=>e.action==='progress').map((e,i)=><small key={i}>Avance informado: {e.progressPercent}% · {new Date(e.at).toLocaleString('es-CL')}</small>)}</article>})}</section>
}
function ProjectDocument({client,role,project,target,onBack,onUpdated}){
 const [screen,setScreen]=useState(target),[workflow,setWorkflow]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(true),[claimStage,setClaimStage]=useState(null)
 const alive=useRef(true),seq=useRef(0)
 async function refresh(){const n=++seq.current;setBusy(true);setError('');try{const r=await messagesRequest(client,'workflow',role,undefined,{requestId:project.id});if(alive.current&&seq.current===n)setWorkflow(r)}catch(e){if(alive.current&&seq.current===n){setWorkflow(null);setError(e.message)}}finally{if(alive.current&&seq.current===n)setBusy(false)}}
 useEffect(()=>{alive.current=true;refresh();return()=>{alive.current=false;++seq.current}},[client,role,project.id])
 const update=()=>{refresh();onUpdated?.()}
 const thread=threadOf(project)
 const context={client,role,requestId:project.id,dossierEnabled:workflow?.dossierAccess!==undefined,stageMessagesAvailable:workflow?.stageMessagesAvailable===true,stageEvidenceAvailable:workflow?.stageEvidenceAvailable===true,providerLabel:workflow?.providerLabel||project.peerRole,onClaim:workflow?.claimsAvailable?stage=>{setClaimStage(stage);setScreen('claims')}:undefined}
 if(screen==='chat')return <Thread client={client} role={role} thread={thread} onBack={onBack}/>
 return <Overlay title={titles[screen]||'Proyecto'} onBack={onBack}>
 {!['agreement','coordination','contract','notary','contractDocument','progress','stages','payments','claims','inspection','review','dossier'].includes(screen)&&<div className="card"><b>{project.title}</b>{!['progress','contractDocument'].includes(screen)&&<p className="mut">{workflow?.next?.title||'Consultando estado del proyecto'}</p>}</div>}
 {error&&<div role="alert"><p>{error}</p><button className="btn out" onClick={refresh}>Reintentar</button></div>}
 {!workflow?(busy?<p role="status" className="mut">Cargando documentación…</p>:null):
 screen==='coordination'?<ProjectCoordinationView client={client} role={role} requestId={project.id} project={project.title}/>:
 screen==='agreement'?<RealProjectAgreement context={context} project={project.title} standalone onAdvance={update} footer={<AgreementNext workflow={workflow} onNavigate={setScreen} documents={Object.entries(titles).map(([key,title])=>[key,title,key==='contract'||key==='contractDocument'?!!workflow.agreement?.confirmed?.client&&!!workflow.agreement?.confirmed?.provider:key==='stages'||key==='progress'?workflow.stagesAvailable:key==='dossier'?workflow.dossierAccess!==undefined:key==='claims'?workflow.claimsAvailable&&workflow.stagesAvailable:key==='review'||key==='payments'||key==='inspection'||key==='coordination'])}/>}/>:
 screen==='contractDocument'&&workflow.agreement?.confirmed?.client&&workflow.agreement?.confirmed?.provider?<><ProjectConsultationIntro title="Contrato escrito" description="Consulta el documento y el estado de las firmas registradas." Icon={FileText} project={project.title}/><RealContractDemo context={context} agreement={workflow.agreement} standalone documentOnly/></>:
 (screen==='contract'||screen==='notary')&&workflow.agreement?.confirmed?.client&&workflow.agreement?.confirmed?.provider?<><ProjectConsultationIntro title="Contrato escrito" description="Revisa y completa la formalización de tu proyecto." Icon={FileText} project={project.title}/><RealContractDemo context={context} agreement={workflow.agreement} standalone notaryOnly={screen==='notary'} onAdvance={update} onActivated={()=>{setScreen('stages');update()}}/></>:
 screen==='progress'&&workflow.stagesAvailable&&workflow.contract?.feeVersion===3?<><ProjectConsultationIntro title="Etapas y avances" description="Registra y consulta los avances de tu proyecto." Icon={ClipboardList} project={project.title}/><RealStageDemo context={context} contract={workflow.contract} onAdvance={update} onComplete={()=>{if(role==='Cliente')setScreen('review')}}/></>:
 screen==='progress'?<ProgressView context={context} project={project} workflow={workflow}/>:
 screen==='stages'&&workflow.stagesAvailable&&workflow.contract?<><ProjectConsultationIntro title="Etapas y avances" description="Registra y consulta el desarrollo de los trabajos." Icon={ClipboardList} project={project.title}/><RealStageDemo context={context} contract={workflow.contract} onAdvance={update} onComplete={()=>{if(role==='Cliente')setScreen('review')}}/></>:
 screen==='payments'?<PaymentsConsultation context={context} project={project} workflow={workflow}/>:
 screen==='inspection'?<InspectionConsultation context={context} project={project} workflow={workflow}/>:
 screen==='claims'?<ClaimsConsultation project={project} available={workflow.claimsAvailable&&workflow.stagesAvailable}><StageClaimsPanel client={client} role={role} thread={thread} initialStage={claimStage} onBack={onBack}/></ClaimsConsultation>:
 screen==='review'?<ClosingConsultation context={context} project={project} workflow={workflow}>{workflow.complete&&workflow.contract&&<RealProjectReview context={context} contract={workflow.contract} providerName={project.person} stageCount={workflow.agreement?.data?.stages?.length} onSaved={update} onLater={onBack}/>}</ClosingConsultation>:
 screen==='dossier'?<><ProjectConsultationIntro title="Expediente integral de respaldo" description="Consulta los antecedentes y las opciones de acceso a tu expediente." Icon={FolderOpen} project={project.title}/><ProjectDossierPanel client={client} role={role} requestId={project.id} access={workflow.dossierAccess}/></>:
 <p className="mut">Esta sección todavía no está disponible para el estado actual del proyecto.</p>}
 </Overlay>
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
 {publicationScreen.mode==='create'||publicationScreen.mode==='edit'&&currentPublication?<PublicProjectForm key={publicationScreen.mode+':'+(currentPublication?.id||'new')} client={client} role={role} project={publicationScreen.mode==='edit'?currentPublication:null} busy={publications.busy} onBack={()=>setPublicationScreen(null)} onSubmit={async values=>{const ok=publicationScreen.mode==='edit'?await publications.edit(currentPublication.id,values):await publications.create(values);if(ok)setPublicationScreen(null)}}/>:currentPublication?<><ProjectSummary client={client} role={role} project={projectCard(currentPublication).project}/>{currentPublication.published&&<button type="button" className="sw-project-navy" onClick={()=>setPublicationScreen({id:currentPublication.id,mode:'edit'})}>Modificar mi proyecto</button>}<button type="button" className="sw-project-navy" onClick={()=>setPublicationScreen(null)}>Volver</button></>:<p>Proyecto no disponible.</p>}
 </section></Overlay>}
 {document&&<ProjectDocument key={document.project.id+':'+document.target} client={client} role={role} project={document.project} target={document.target} onUpdated={refresh} onBack={()=>{setDocument(null);refresh()}}/>}
 </div>
}
