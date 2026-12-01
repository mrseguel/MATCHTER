import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='feat/mercadopago-connectivity-qa')throw Error('Only Mercado Pago QA preview')
const snapshot=JSON.parse(readFileSync('src/qa/mpSnapshot.json','utf8'))
const movementId='b0200000-0000-4000-8000-000000000001:1:1:service_fee'
const refs={}
const {buildWalletReceipt}=await import('../src/features/auth/walletReceiptPdf.js')
for(const side of ['client','provider']){
 const recordedAt=side==='client'?snapshot.verifiedAt:snapshot.providerVerifiedAt
 const reference='DEMO-'+createHash('sha256').update(JSON.stringify(['mp-qa-fixture-'+side,movementId,new Date(recordedAt).toISOString(),snapshot.amountCLP])).digest('hex').slice(0,24).toUpperCase()
 refs[side]=reference
 const m={id:movementId,requestId:movementId.split(':')[0],agreementVersion:1,contractRevision:1,projectTitle:'Proyecto de prueba Mercado Pago',kind:'service_fee',amountCLP:snapshot.amountCLP,status:'recorded_demo',recordedAt}
 const receipt={reference,role:side==='client'?'Cliente':'Profesional',movement:m,currency:'CLP',demo:true,realPayment:false,taxDocument:false,notice:snapshot.notice}
 const pdf=buildWalletReceipt(receipt),raw=Buffer.from(pdf).toString('latin1')
 assert.ok(raw.startsWith('%PDF-')&&raw.includes('%%EOF')&&raw.includes('4.990')&&raw.includes('NO ACREDITA UN PAGO REAL')&&raw.includes(reference))
 assert.throws(()=>buildWalletReceipt({...receipt,realPayment:true}))
 console.log('MP_QA_REAL_PDF_OK '+JSON.stringify({side,bytes:pdf.length,amountCLP:snapshot.amountCLP,simulationWarning:true}))
}
assert.notEqual(refs.client,refs.provider)
writeFileSync('src/qa/mpReceiptReference.json',JSON.stringify(refs))
execFileSync(process.execPath,['scripts/test-mp-qa-dom.mjs'],{stdio:'inherit'})
execFileSync('npm',['exec','--','vite','build','--config','vite.mp-qa.config.js'],{stdio:'inherit'})
copyFileSync('dist/mp-qa.html','dist/index.html')
console.log('MP_QA_UI_BUILD_OK')
