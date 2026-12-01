import assert from 'node:assert/strict'
import {createMpQaPresentation,mpQaFixtureActors} from './mercadoPagoQaPresentation.js'
export function verifyMpQaPresentation(projection,env){
 const p=createMpQaPresentation({projection,env,mode:'isolated_readonly_fixture'}),{client,provider}=mpQaFixtureActors
 const cw=p.wallet(client),pw=p.wallet(provider)
 assert.equal(cw.movements.length,1);assert.equal(pw.movements.length,1)
 const m=cw.movements[0],other=pw.movements[0]
 assert.equal(m.amountCLP,4990);assert.equal(m.status,'recorded_demo');assert.equal(m.method,'mercadopago_sandbox')
 assert.equal(other.status,'pending_demo');assert.equal(other.recordedAt,null)
 assert.equal(cw.realPaymentsEnabled,false);assert.equal(pw.realPaymentsEnabled,false)
 const r=p.receipt(client,m.id)
 assert.match(r.reference,/^DEMO-[A-F0-9]{24}$/)
 assert.equal(r.realPayment,false);assert.equal(r.taxDocument,false);assert.equal(r.movement.id,m.id)
 assert.equal(p.receipt(client,m.id).reference,r.reference)
 assert.throws(()=>p.receipt(provider,m.id));assert.throws(()=>p.wallet({id:'outsider',role:'Cliente'}))
 assert.throws(()=>p.wallet({id:client.id,role:'Profesional'}))
 for(const actor of [client,provider]){
 const w=p.workflow(actor)
 assert.equal(w.stagesAvailable,false);assert.equal(w.complete,false)
 const fee=w.events.filter(e=>e.id==='workflow:c:1:1:service-fee')
 assert.equal(fee.length,1);assert.match(fee[0].event.detail,/Mercado Pago \(prueba\)/)
 assert.equal(w.events.filter(e=>e.id==='workflow:c:1:1:provider-fee').length,0)
 }
 assert.throws(()=>createMpQaPresentation({projection,env:{...env,VERCEL_ENV:'production'},mode:'isolated_readonly_fixture'}))
 assert.throws(()=>createMpQaPresentation({projection,env,mode:'production'}))
 return {walletMovements:1,providerPending:true,receiptFormatVerified:true,privateReceiptProtected:true,workflowFeeEvents:1,stagesAvailable:false}
}
