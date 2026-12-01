import React,{useMemo,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {RealWallet} from '../features/auth/RealWallet.jsx'
import {WorkflowEventCard} from '../features/auth/WorkflowEventCard.jsx'
import {clientFor,actorRole,workflowEvents,data} from './mpPreviewData.js'
import '../styles.css'
import '../features/auth/wallet.css'
import './mpApprovedCard.css'
import './mpPreview.css'
function App(){
 const [side,setSide]=useState('client'),[section,setSection]=useState('wallet')
 const client=useMemo(()=>clientFor(side),[side])
 return <main className="mpqa-shell"><header className="mpqa-heading"><strong>Matchter</strong><h1>Vista previa de pagos</h1><p>QA aislado · Datos ficticios verificados en Neon. Copia de lectura; no es una sesión real ni permite pagar.</p><small>Registro: {new Date(data.providerVerifiedAt).toLocaleString('es-CL',{timeZone:'America/Santiago'})}</small></header><nav aria-label="Perfil ficticio" className="mpqa-tabs"><button aria-pressed={side==='client'} onClick={()=>setSide('client')}>Cliente</button><button aria-pressed={side==='provider'} onClick={()=>setSide('provider')}>Prestador</button></nav><nav aria-label="Sección de prueba" className="mpqa-tabs"><button aria-pressed={section==='wallet'} onClick={()=>setSection('wallet')}>Wallet</button><button aria-pressed={section==='chat'} onClick={()=>setSection('chat')}>Chat</button><button aria-pressed={section==='contract'} onClick={()=>setSection('contract')}>Contrato</button></nav>{section==='wallet'?<RealWallet key={side} client={client} role={actorRole[side]} onBack={()=>setSection('contract')} onOpenContract={()=>setSection('contract')}/>:section==='chat'?<section aria-label="Tarjeta original del chat"><h2>Confirmación automática</h2><p className="mpqa-muted">Componente original del chat, sin simular el envío de mensajes.</p>{workflowEvents.map(m=><WorkflowEventCard key={m.id} m={m}/>)}</section>:<section className="mw-wallet"><h2>Estado del contrato ficticio</h2><div className="mw-panel mpqa-state"><div>Tarifa del cliente <b>Verificada · prueba</b></div><div>Tarifa del prestador <b>Verificada · prueba</b></div><div>Etapas de obra <b>Bloqueadas</b></div><p className="mpqa-muted">Ambas tarifas están verificadas. El contrato y las etapas de obra siguen sin modificaciones en este entorno aislado.</p></div></section>}</main>
}
createRoot(document.getElementById('root')).render(<App/>)
