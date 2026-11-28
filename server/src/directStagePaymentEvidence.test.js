import test from 'node:test'
import assert from 'node:assert/strict'
import {directPaymentState,nextDirectPaymentEvent} from './directStagePaymentEvidence.js'
const agreement={data:{stages:[['Fundaciones','2027-01-01',1500000,30],['Estructura','2027-02-01',3500000,70]]}}
const call=(events,side,action,id,more={})=>nextDirectPaymentEvent({agreement,events,side,action,id,stageNo:1,...more})
test('physical acceptance never implies a payment; evidence alone is not confirmation',()=>{
 const e=call([],'client','attach','attach001',{attachment:{id:'private01',filename:'recibo.pdf',sha256:'a'.repeat(64),mediaType:'application/pdf',bytes:1234}})
 assert.equal(directPaymentState(agreement,[e])[0].status,'pending')
 assert.equal(directPaymentState(agreement,[e])[1].attachments.length,0)
 const r=call([e],'client','report','report001',{method:'transfer'})
 assert.equal(r.amount,1500000)
 assert.equal(directPaymentState(agreement,[e,r])[0].status,'reported')
 const c=call([e,r],'provider','confirm','confirm01',{reportId:r.id})
 assert.equal(directPaymentState(agreement,[e,r,c])[0].status,'confirmed')
 assert.equal(directPaymentState(agreement,[e,r,c])[0].attachments.length,1)
 assert.equal(call([e,r,c],'provider','confirm','confirm01',{reportId:r.id}),null)
})
test('roles, stage isolation, duplicate reports and stale confirmation',()=>{
 assert.throws(()=>call([],'provider','report','report001',{method:'cash'}),{status:403})
 const r=call([],'client','report','report001',{method:'cash'})
 assert.equal(call([r],'client','report','report001',{method:'cash'}),null)
 assert.throws(()=>call([r],'client','report','report002',{method:'cash'}),{status:409})
 assert.throws(()=>call([r],'client','confirm','confirm01',{reportId:r.id}),{status:403})
 assert.throws(()=>call([r],'provider','confirm','confirm01',{reportId:'wrong0001'}),{status:409})
 assert.throws(()=>call([r],'provider','confirm','confirm01',{reportId:r.id,stageNo:2}),{status:409})
 const o=call([r],'provider','observe','observe01',{reportId:r.id,observation:'No recibido'})
 assert.equal(directPaymentState(agreement,[r,o])[0].status,'observed')
 const r2=call([r,o],'client','report','report002',{method:'transfer'})
 assert.throws(()=>call([r,o,r2],'provider','confirm','confirm02',{reportId:r.id}),{status:409})
})
test('both participants can attach; invalid metadata and outside actors rejected',()=>{
 const attachment={id:'private01',filename:'recibo.png',sha256:'b'.repeat(64),mediaType:'image/png',bytes:45}
 const e=call([],'provider','attach','attach001',{attachment})
 assert.equal(call([e],'client','attach','attach002',{attachment}),null)
 assert.throws(()=>call([],'other','attach','attach001',{attachment}),{status:403})
 assert.throws(()=>call([],'client','attach','attach001',{attachment:{...attachment,filename:'../recibo.png'}}),{status:400})
 assert.throws(()=>call([],'client','attach','attach001',{attachment:{...attachment,bytes:11*1024*1024}}),{status:400})
})
