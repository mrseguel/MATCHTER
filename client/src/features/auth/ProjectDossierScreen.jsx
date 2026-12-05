import React from 'react'
import {FolderOpen,ChevronRight} from 'lucide-react'
import {Overlay} from '../../approved/visual.js'
import {ProjectConsultationIntro} from './ProjectConsultationIntro.jsx'
import {ProjectDossierPanel} from './ProjectDossierPanel.jsx'
export function DossierEntryCard({onOpen}){return <article className="mp-dossier"><div className="mp-row"><FolderOpen size={27}/><div><b>Expediente integral de respaldo</b><small>La historia documental de tu proyecto.</small></div></div><button type="button" className="mp-primary" onClick={onOpen}>Consultar expediente <ChevronRight size={17}/></button></article>}
export function ProjectDossierScreen({client,role,requestId,project,selection='full',agreementVersion,contractRevision,onBack}){
 return <Overlay title="Expediente integral de respaldo" onBack={onBack}><div className="mt-project-function" data-project-function="dossier"><ProjectConsultationIntro title="Expediente integral de respaldo" description="Consulta los antecedentes y las opciones de acceso a tu expediente." Icon={FolderOpen} project={project}/><ProjectDossierPanel key={JSON.stringify([role,requestId,selection,agreementVersion,contractRevision])} client={client} role={role} requestId={requestId} initialSelection={selection} agreementVersion={agreementVersion} contractRevision={contractRevision}/></div></Overlay>
}
