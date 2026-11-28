import React from 'react'
import {ShieldCheck,Wallet,ClipboardList,FileCheck,MessageCircle,ChevronRight} from 'lucide-react'
import {benefits} from './providerBenefitsPolicy.js'
import './providerBenefits.css'
const icons=[Wallet,ClipboardList,FileCheck,MessageCircle]
export function ProviderContractIntro({onContinue}){
 return <section className="mt-provider-benefits" aria-labelledby="mt-provider-benefits-title">
 <div className="mt-pb-shield"><ShieldCheck size={29} strokeWidth={1.8}/></div>
 <span className="mt-pb-kicker">TRABAJA CON RESPALDO</span>
 <h2 id="mt-provider-benefits-title">Tu trabajo también merece estar protegido.</h2>
 <p className="mt-pb-lead">Formalizar un contrato no solo protege al cliente. También te da herramientas para defender el valor de tu trabajo y cobrar lo que acordaron.</p>
 <div className="mt-pb-list">{benefits.map(([title,description],i)=>{const Icon=icons[i];return <div className="mt-pb-item" key={title}><span className="mt-pb-icon"><Icon size={21} strokeWidth={1.8}/></span><div><h3>{title}</h3><p>{description}</p></div></div>})}</div>
 <div className="mt-pb-plan"><b>Respaldo para ambas partes</b><p><strong>Básico:</strong> contrato, seguimiento y reclamo formal. Los pagos son directos; los servicios adicionales pueden tener costo.</p><p><strong>Premium:</strong> su beneficio principal es el pago protegido con resguardo de fondos, además de mediación y expediente. La protección de fondos y la cobertura definitiva aún no están disponibles en esta beta.</p></div>
 <button type="button" className="btn mt-pb-next" onClick={onContinue}>Continuar al contrato <ChevronRight size={18}/></button>
 <p className="mt-pb-note">Podrás revisar las condiciones antes de firmar. Continuar no implica aceptación del contrato ni autoriza pagos.</p>
 </section>
}
