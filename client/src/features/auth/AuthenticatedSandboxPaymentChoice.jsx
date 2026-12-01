import React,{useState,useRef} from 'react'
import {PaymentMethodChoice} from './PaymentMethodChoice.jsx'
const validUrl=(provider,value)=>{
 if(typeof value!=='string')return false
 try{
 const u=new URL(value)
 if(u.username||u.password||u.hash||u.port||u.protocol!=='https:')return false
 if(provider==='khipu')return u.hostname==='khipu.com'&&/^\/payment\/info\/[a-z0-9]{12}$/i.test(u.pathname)&&!u.search
 return provider==='mercadopago'&&u.origin==='https://www.mercadopago.cl'&&u.pathname==='/checkout/v1/redirect'&&u.searchParams.getAll('order_id').length===1&&/^ORDTST[A-Z0-9]{10,50}$/.test(u.searchParams.get('order_id')||'')&&[...u.searchParams.keys()].every(k=>['order_id','pref_id','sandbox'].includes(k))
 }catch{return false}
}
// Reuse the approved selector. Available only in a reserved QA browser origin.
export function AuthenticatedSandboxPaymentChoice({mode,client,context,amount,submissionId,onCheckout,onCancel}){
 const [message,setMessage]=useState(''),[locked,setLocked]=useState(false),sent=useRef(false)
 const active=mode==='isolated_test'&&typeof window!=='undefined'&&window.location.protocol==='https:'&&window.location.hostname.endsWith('.invalid')
 async function confirm(provider){
 if(!active||sent.current)return
 sent.current=true;setLocked(true);setMessage('')
 try{
 const token=await client.getJWTToken()
 if(typeof token!=='string'||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(token))throw Error('No se pudo comprobar tu sesión')
 const {requestId,role,agreementVersion,contractRevision,digest}=context
 const res=await fetch('/api/qa-checkout/start',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({role,requestId,agreementVersion,contractRevision,digest,provider,submissionId})})
 const r=await res.json()
 if(!res.ok)throw Error(r?.message||'Consulta el estado del intento')
 const a=r.attempt
 if(r.realPayment!==false||r.environment!=='sandbox'||a?.provider!==provider||a.requestId!==requestId||a.agreementVersion!==agreementVersion||a.contractRevision!==contractRevision||a.digest!==digest||a.amountCLP!==amount||a.realPayment!==false)throw Error('Respuesta de prueba no válida')
 if(!r.checkoutUrl){setMessage('Ya existe un intento. Consulta su estado antes de volver a pagar.');return}
 if(r.attemptId!==a.id||a.state!=='checkout_created'||!validUrl(provider,r.checkoutUrl))throw Error('No se pudo verificar el enlace de pago')
 onCheckout(r)
 }catch(e){setMessage(e.message||'Consulta el estado del intento antes de volver a pagar.')}
 }
 if(!active)return null
 return <><PaymentMethodChoice amount={amount} connectedSandboxLab enabledMethods={['khipu','mercadopago']} busy={locked} onConfirm={confirm} onCancel={onCancel}/>{message&&<p role="status">{message}</p>}</>
}
