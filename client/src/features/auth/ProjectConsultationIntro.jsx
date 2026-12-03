import React from 'react'
import './agreementApproved.css'
export function ProjectConsultationIntro({title,description,Icon,project}){
 return <section className="mt-ag-hero"><div><small className="mt-ag-eyebrow">INFORMACIÓN DEL PROYECTO</small><h2>{title}</h2><p>{description}</p>{project&&<small className="mt-consult-project">{project}</small>}</div>{Icon&&<Icon size={32} strokeWidth={1.7}/>}</section>
}
