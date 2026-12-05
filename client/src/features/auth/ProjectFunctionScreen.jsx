import React,{useState} from 'react'
import {ClipboardList,FileText,FolderOpen,CheckCircle2,ChevronRight} from 'lucide-react'
import {Overlay} from '../../approved/visual.js'
import {RealProjectAgreement,AgreementNext} from './RealProjectAgreement.jsx'
import {RealContractDemo} from './RealContractDemo.jsx'
import {RealStageDemo} from './RealStageDemo.jsx'
import {RealProjectReview} from './RealProjectReview.jsx'
import {ProjectDossierScreen} from './ProjectDossierScreen.jsx'
import {StageClaimsPanel} from './StageClaimsPanel.jsx'
import {PaymentsConsultation,InspectionConsultation,ClosingConsultation,ClaimsConsultation} from './ProjectConsultationViews.jsx'
import {ProjectCoordinationView} from './ProjectCoordinationView.jsx'
import {ProjectConsultationIntro} from './ProjectConsultationIntro.jsx'
import {DocumentLinkIcon} from './DocumentLinkIcon.jsx'
import {projectScreen,projectScreenTitles,projectScreenKey,projectDocuments,projectContext} from './projectScreenModel.mjs'

function StageNavigation({thread,workflow,documents,onNavigate}){
 const next=workflow.next,target=projectScreen(next?.target);
 return <div className="card wf-chat"><b>{thread.project}</b>{workflow.complete?<div className="ct-success"><CheckCircle2 size={17}/> Proyecto finalizado</div>:<p className="mut">Siguiente paso: {next?.title||'Comprobando estado…'}</p>}
 {target&&target!=='stages'&&!next.waiting&&<button className="btn mt-next-primary" onClick={()=>onNavigate(target)}>{next.title} →</button>}
 <details><summary>Revisar documentación y avances</summary><div className="wf-documents">{documents.filter(([key,,enabled])=>enabled&&key!=='stages').map(([key,title])=><button key={key} className="btn out mt-doc-link" type="button" onClick={()=>onNavigate(key)}><DocumentLinkIcon target={key}/><span>{title}</span><ChevronRight size={15}/></button>)}</div></details></div>
}
// All callers pass only identity, server state, and return/refresh callbacks.
// No origin-specific layout or text.
export function ProjectFunctionScreen({client,role,thread,target,workflow,error,claimStage,onClaim,onNavigate,onRefresh,onBack}){
 const [dossierEntry,setDossierEntry]=useState(null)
 const screen=projectScreen(target),docs=projectDocuments(workflow,role),project={id:thread.id,title:thread.project,person:thread.peerName,peerRole:thread.peerRole},context=projectContext({client,role,thread,workflow,onClaim});
 const navigate=key=>onNavigate(projectScreen(key)),complete=()=>{if(role==='Cliente')navigate('review')};
 const title=screen==='review'&&!workflow?.complete?'Recepción y cierre':projectScreenTitles[screen]||'Proyecto';
 const entry=screen==='stages'&&dossierEntry?.requestId===thread.id&&dossierEntry?.role===role?dossierEntry:null;
 if((screen==='dossier'&&workflow?.dossierAccess!==undefined)||entry){
 const revision=entry||{agreementVersion:workflow?.contract?.agreementVersion,contractRevision:workflow?.contract?.revision};
 return <ProjectDossierScreen client={client} role={role} requestId={thread.id} project={thread.project} selection={entry?.selection||'full'} agreementVersion={revision.agreementVersion} contractRevision={revision.contractRevision} onBack={entry?()=>{setDossierEntry(null);onRefresh()}:onBack}/>;
 }
 return <Overlay title={title} onBack={onBack}><div className="mt-project-function" data-project-function={screen} key={projectScreenKey(thread,role,screen)}>
 {error&&<div role="alert"><p>{error}</p><button type="button" className="mt-secondary-action" onClick={onRefresh}>Reintentar</button></div>}
 {!workflow?(!error&&<p role="status" className="mut">Cargando documentación…</p>):
 screen==='coordination'?<ProjectCoordinationView client={client} role={role} requestId={thread.id} project={thread.project}/>:
 screen==='agreement'?<RealProjectAgreement context={context} project={thread.project} standalone onAdvance={onRefresh} footer={<AgreementNext workflow={workflow} onNavigate={navigate} documents={docs}/>}/>:
 (screen==='contract'||screen==='notary')&&workflow.agreement?.confirmed?.client&&workflow.agreement?.confirmed?.provider?<><ProjectConsultationIntro title={title} description="Consulta la documentación contractual de tu proyecto." Icon={FileText} project={thread.project}/><RealContractDemo context={context} agreement={workflow.agreement} standalone notaryOnly={screen==='notary'} onAdvance={onRefresh} onActivated={()=>{navigate('stages');onRefresh()}}/></>:
 screen==='stages'&&workflow.stagesAvailable&&workflow.contract?<><StageNavigation thread={thread} workflow={workflow} documents={docs} onNavigate={navigate}/><RealStageDemo context={context} contract={workflow.contract} onAdvance={onRefresh} onComplete={complete} projectTitle={thread.project} onOpenDossier={entry=>setDossierEntry({...entry,requestId:thread.id,role})}/></>:
 screen==='payments'?<PaymentsConsultation context={context} project={project} workflow={workflow}/>:
 screen==='inspection'?<InspectionConsultation context={context} project={project} workflow={workflow}/>:
 screen==='claims'?<ClaimsConsultation project={project} available={workflow.claimsAvailable&&workflow.stagesAvailable}><StageClaimsPanel key={thread.id+':'+(claimStage||'')} client={client} role={role} thread={thread} initialStage={claimStage} onBack={()=>navigate('stages')}/></ClaimsConsultation>:
 screen==='review'?workflow.complete&&workflow.contract?<RealProjectReview context={context} contract={workflow.contract} providerName={role==='Cliente'?thread.peerName:undefined} stageCount={workflow.agreement?.data?.stages?.length} onSaved={onRefresh} onLater={onBack}/>:<ClosingConsultation context={context} project={project} workflow={workflow}/>:
 <p className="mut">Esta sección todavía no está disponible para el estado actual del proyecto.</p>}
 </div></Overlay>
}
