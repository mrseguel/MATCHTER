import React from 'react'
import {FileText,Landmark,ShieldCheck,Info,CheckCircle2} from 'lucide-react'
import {contractModeCopy as copy,legalLinks} from './contractModeCopy.js'
import './contractModeCards.css'
export function ContractModeCards({selected,onSelect,disabled=false}){
 const s=copy.simple,n=copy.notary;
 return <section className="mt-mode-cards" aria-label="Modalidad contractual">
 <h3>¿Cómo desean formalizar su contrato?</h3>
 <article className={'mt-mode-card '+(selected==='simple'?'selected':'')}>
 <h4><FileText size={25}/>{s.title}</h4><p>{s.description}</p><p>{s.purpose}</p>
 <div className="mt-mode-detail"><ShieldCheck className="mt-mode-green" size={21}/><div><b>{s.heading}</b><p>{s.legal}</p><p>{s.evidence}</p><small>Conforme a los requisitos y excepciones legales aplicables. Consulta la <a href={legalLinks.signature} target="_blank" rel="noopener noreferrer">Ley N.º 19.799</a> y el <a href={legalLinks.civil} target="_blank" rel="noopener noreferrer">Código Civil</a>.</small></div></div>
 <div className="mt-mode-cost mt-mode-green"><CheckCircle2 size={17}/>{s.cost}</div>
 <button className="btn mt-mode-select" type="button" disabled={disabled} aria-pressed={selected==='simple'} onClick={()=>onSelect('simple')}>{selected==='simple'?'Contrato simple seleccionado':s.cta}</button>
 </article>
 <article className={'mt-mode-card '+(selected==='notary'?'selected':'')}>
 <h4><Landmark size={25}/>{n.title}</h4><p>{n.description}</p>
 <div className="mt-mode-detail"><Info size={21}/><div><b>{n.heading}</b><p>{n.external}</p></div></div>
 <p className="mt-mode-cost">{n.cost}</p>
 <button className="btn mt-mode-select" type="button" disabled={disabled} aria-pressed={selected==='notary'} onClick={()=>onSelect('notary')}>{selected==='notary'?'Modalidad notarial seleccionada':n.cta}</button>
 </article>
 <p className="mt-mode-caption">Ambas modalidades mantienen el acceso a los mecanismos de respaldo contractual de MATCHTER, según la modalidad contratada.</p>
 <p className="mt-mode-caption">Beta de demostración: las firmas y la autorización son simuladas. No se realizan cobros ni trámites notariales reales.</p>
 </section>
}
