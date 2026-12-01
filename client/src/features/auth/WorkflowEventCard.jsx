import React from 'react'
// Identical markup to the approved workflow card; shared by real chat and the isolated QA preview.
export function WorkflowEventCard({m}){
 const e=m.event
 return <article className="wf-chat-request-card wf-workflow-event"><div className="wf-chat-request-heading"><span aria-hidden="true">✓</span><b>{e.title}</b></div><div className="wf-chat-request-note">{e.detail}</div><small className="wf-chat-request-status">Registro automático · demo · {new Date(m.createdAt).toLocaleString('es-CL',{timeZone:'America/Santiago'})}</small></article>
}
