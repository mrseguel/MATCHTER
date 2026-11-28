import test from 'node:test'
import assert from 'node:assert/strict'
import {directPaymentCards,protectedReleaseCards} from './stagePaymentCards.js'
const agreement={version:1,data:{stages:[['Fundaciones','2027-01-01',1500000,30],['Estructura','2027-02-01',3500000,70]]}}
const contract={agreementVersion:1,revision:2,digest:'a'.repeat(64),terms:{paymentMode:'direct'}}
const at='2027-01-02T12:00:00Z'
const report={id:'report001',action:'report',stageNo:1,side:'client',at,amount:1500000,method:'transfer'}
const attach={id:'attach001',action:'attach',stageNo:1,side:'client',at,attachmentId:'private01',filename:'recibo.pdf',mediaType:'application/pdf'}
test('direct report appears once with receipt, without financial verification; confirmation updates the same card',()=>{
 assert.equal(directPaymentCards({agreement,contract,events:[attach]}).length,0)
 const [a]=directPaymentCards({agreement,contract,events:[report,attach]})
 assert.equal(a.event.status,'reported');assert.equal(a.event.bankVerified,false);assert.equal(a.event.attachments.length,1)
 const [b]=directPaymentCards({agreement,contract,events:[report,attach,{action:'confirm',stageNo:1,reportId:report.id,at:'2027-01-02T13:00:00Z'}]})
 assert.equal(a.id,b.id);assert.equal(b.event.status,'confirmed');assert.equal(b.event.bankVerified,false)
})
test('protected cards require live reconciled release, receipt and matching contract and stage; retries do not duplicate',()=>{
 const c={...contract,terms:{paymentMode:'protected'}}
 const r={environment:'live',status:'released',reconciled:true,reference:'provider-1',agreementVersion:1,contractRevision:2,digest:c.digest,currency:'CLP',stageNo:1,amount:1500000,acceptedAt:at,releasedAt:'2027-01-02T13:00:00Z',receipt:{attachmentId:'private02',filename:'banco.pdf',mediaType:'application/pdf'}}
 const cards=rs=>protectedReleaseCards({agreement,contract:c,reconciledReleases:rs})
 assert.equal(cards([r,r]).length,1);assert.equal(cards([r])[0].event.bankVerified,true)
 for(const bad of [{environment:'sandbox'},{status:'pending'},{reconciled:false},{receipt:null},{amount:1},{contractRevision:3},{acceptedAt:null}])assert.equal(cards([{...r,...bad}]).length,0)
 assert.equal(protectedReleaseCards({agreement,contract,reconciledReleases:[r]}).length,0)
})
