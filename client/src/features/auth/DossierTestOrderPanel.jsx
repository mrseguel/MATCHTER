import React,{useEffect,useRef,useState} from 'react'
import {PaymentMethodChoice,paymentOptions} from './PaymentMethodChoice.jsx'
import {dossierSelection,matchesReservedDossier} from './dossierDownloadPolicy.js'
import {messagesRequest} from './messagesApi.js'
export function DossierTestOrderPanel({client,role,requestId,offers,chosen,selected,onIncluded,onClose,onSelected}){
 const [orders,setOrders]=useState([]),[loaded,setLoaded]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const inFlight=useRef(false),alive=useRef(false)
 async function load(){try{const data=await messagesRequest(client,'dossier/test-orders',role,undefined,{requestId});if(!Array.isArray(data.orders))throw Error('No se pudieron comprobar las órdenes.');if(alive.current){setOrders(data.orders);setLoaded(true)}}catch(e){if(alive.current)setError(e.message)}}
 useEffect(()=>{alive.current=true;load();return()=>{alive.current=false}},[client,role,requestId])
 const existing=orders.find(o=>o.scopeId===chosen.scopeId),current=!existing||matchesReservedDossier(existing,offers,selected)
 async function selectMethod(provider){
  if(inFlight.current||!loaded||!current||chosen.download||!dossierSelection(offers,selected)||!paymentOptions.some(p=>p.id===provider))return
  inFlight.current=true;setBusy(true);setError('')
  try{
   const args={requestId,selection:selected==='full'?'full':Number(selected),expectedPrice:chosen.amountCLP,agreementVersion:offers.agreementVersion,contractRevision:offers.contractRevision}
   let o=existing
   if(!o){const data=await messagesRequest(client,'dossier/test-orders',role,args);if(!alive.current)return;if(data.alreadyIncluded){onIncluded?.();return}o=data.order;if(!matchesReservedDossier(o,offers,selected))throw Error('Orden de prueba no válida');setOrders(old=>[...old,o])}
   const data=await messagesRequest(client,'dossier/test-orders/method',role,{...args,orderId:o.id,provider})
   if(!alive.current)return
   if(data.alreadyIncluded){onIncluded?.();return}
   if(data.checkoutCreated!==false||data.paymentStatus!=='not_started'||data.order?.id!==o.id||data.order?.selectedProvider!==provider||!matchesReservedDossier(data.order,offers,selected))throw Error('Respuesta de orden no válida')
   setOrders(old=>old.map(v=>v.id===o.id?data.order:v));onSelected?.(paymentOptions.find(p=>p.id===provider).provider)
  }catch(e){if(alive.current)setError(e.message)}finally{inFlight.current=false;if(alive.current)setBusy(false)}
 }
 async function cancel(){if(inFlight.current||!existing)return;inFlight.current=true;setBusy(true);setError('');try{await messagesRequest(client,'dossier/test-orders/cancel',role,{requestId,orderId:existing.id});await load()}catch(e){if(alive.current)setError(e.message)}finally{inFlight.current=false;if(alive.current)setBusy(false)}}
 const provisional=chosen.edition==='provisional'?(chosen.stageStatus==='not_started'?'Etapa pendiente de inicio: incluye los antecedentes pactados.':'Expediente provisional: incluye los antecedentes disponibles a la fecha.')+(selected==='full'?' Descárgalo cuando quieras, actualizado a la fecha de cada descarga, y obtén las versiones definitivas sin costo adicional.':' Descárgalo cuando quieras, actualizado a la fecha de cada descarga. Obtén el expediente definitivo al finalizar la etapa, sin costo adicional.'):''
 return <PaymentMethodChoice modal title="Pagar expediente" summary={selected==='full'?'Expediente integral de respaldo':'Expediente de una etapa'} subtitle={selected==='full'?'Proyecto de '+offers.stageCount+(offers.stageCount===1?' etapa':' etapas'):'Etapa '+chosen.stageNo+' · '+chosen.title} amount={chosen.amountCLP} initialMethod={existing?.selectedProvider||''} busy={busy} blocked={!loaded||!current} confirmLabel="Continuar al pago de prueba" notice="Modo de prueba: solo se guardará tu selección. Sin cobro." warning={provisional} error={error||(!current?'La orden cambió. Cancela la reserva para actualizarla.':'')} onConfirm={selectMethod} onCancel={onClose} extra={!loaded&&!busy?<button type="button" className="mdx-link" onClick={load}>Actualizar orden</button>:existing?<button type="button" className="mdx-link" disabled={busy} onClick={cancel}>Cancelar orden de prueba</button>:null}/>
}
