import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='feat/mercadopago-connectivity-qa')throw Error('Only Mercado Pago QA preview')
const snapshot=JSON.parse(readFileSync('src/qa/mpSnapshot.json','utf8'))
const movementId='b0200000-0000-4000-8000-000000000001:1:1:service_fee'
const reference='DEMO-'+createHash('sha256').update(JSON.stringify(['mp-qa-fixture-client',movementId,new Date(snapshot.verifiedAt).toISOString(),snapshot.amountCLP])).digest('hex').slice(0,24).toUpperCase()
writeFileSync('src/qa/mpReceiptReference.json',JSON.stringify({reference}))
// Node uses the actual existing jsPDF renderer, not a stub.
const {buildWalletReceipt}=await import('../src/features/auth/walletReceiptPdf.js')
const m={id:movementId,requestId:movementId.split(':')[0],agreementVersion:1,contractRevision:1,projectTitle:'Proyecto de prueba Mercado Pago',kind:'service_fee',amountCLP:snapshot.amountCLP,status:'recorded_demo',recordedAt:snapshot.verifiedAt}
const receipt={reference,role:'Cliente',movement:m,currency:'CLP',demo:true,realPayment:false,taxDocument:false,notice:snapshot.notice}
const pdf=buildWalletReceipt(receipt),raw=Buffer.from(pdf).toString('latin1')
assert.ok(raw.startsWith('%PDF-'));assert.ok(raw.includes('%%EOF'));assert.ok(raw.includes('4.990'));assert.ok(raw.includes('NO ACREDITA UN PAGO REAL'));assert.ok(raw.includes(reference))
assert.throws(()=>buildWalletReceipt({...receipt,realPayment:true}));assert.throws(()=>buildWalletReceipt({...receipt,movement:{...m,status:'pending_demo'}}))
console.log('MP_QA_REAL_PDF_OK '+JSON.stringify({bytes:pdf.length,amountCLP:snapshot.amountCLP,simulationWarning:true}))
execFileSync('npm',['install','--no-save','--package-lock=false','--no-audit','--no-fund','jsdom@26.1.0'],{stdio:'inherit'})
execFileSync(process.execPath,['scripts/test-mp-qa-dom.mjs'],{stdio:'inherit'})
execFileSync('npm',['exec','--','vite','build','--config','vite.mp-qa.config.js'],{stdio:'inherit'})
copyFileSync('dist/mp-qa.html','dist/index.html')
console.log('MP_QA_UI_BUILD_OK')
