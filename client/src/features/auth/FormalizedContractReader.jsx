import React from 'react'
import {ShieldCheck,CheckCircle2,Info} from 'lucide-react'
import {ContractDocument} from '../contracts/ContractFormal.jsx'
import {serviceConditions} from './contractConsultationModel.mjs'
import './formalizedContractReader.css'
export function FormalizedContractReader({contract,agreement,job,providerLabel,error}){
 const terms=contract.terms;
 return <section className="card ct-form mt-contract-approved mt-formalized-reader" aria-label="Consulta del contrato formalizado">
 <div className="mt-contract-reading-hero"><ShieldCheck size={34} strokeWidth={1.7}/><div><h3>Respaldo del acuerdo</h3><small>Documento contractual de tu proyecto</small></div></div>
 <p className="mt-formalized-beta">Beta de prueba · Acuerdo versión {agreement.version}. No constituye firma legal, autorización notarial ni orden de pago.</p>
 <div className="ct-success"><CheckCircle2 size={19}/> Ambas firmas de prueba registradas</div>
 {contract.terms.serviceFee&&contract.serviceFeePaidAt&&<aside className="mt-formalized-conditions"><Info size={19} strokeWidth={1.7}/><div><b>Condiciones del servicio MATCHTER</b><p>{serviceConditions}</p></div></aside>}
 <ContractDocument job={job} client={{name:terms.client}} provider={{name:terms.provider}} stages={agreement.data.stages}/>
 <div className="mt-formalized-signatures">{['client','provider'].map(k=><div className="ct-status" key={k}><CheckCircle2 size={19} color="#16934a"/><span>{k==='client'?'Cliente':(providerLabel||'Contraparte')}</span><b>Confirmado · demo</b></div>)}<small>Referencia de integridad: {contract.digest.slice(0,16)}… · no se habilitan pagos reales.</small></div>
 {error&&<p role="alert">{error}</p>}
 </section>
}
