import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {JSDOM,VirtualConsole} from 'jsdom'
const bundle=await build({entryPoints:['src/qa/mpPreview.jsx'],bundle:true,write:false,platform:'browser',format:'iife',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'}})
const errors=[],vc=new VirtualConsole()
vc.on('jsdomError',e=>errors.push(e.message));vc.on('error',(...x)=>errors.push(x.join(' ')))
const dom=new JSDOM('<div id="root"></div>',{url:'https://mp-qa.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc})
const w=dom.window,root=w.document.getElementById('root'),downloads=[]
w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder
w.fetch=async()=>{throw Error('Unexpected network request in isolated QA UI')}
w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}})
let blob
w.URL.createObjectURL=b=>{blob=b;return 'blob:https://mp-qa.invalid/test'}
w.URL.revokeObjectURL=()=>{}
w.HTMLAnchorElement.prototype.click=function(){downloads.push({name:this.download,blob})}
const until=async(fn,label)=>{for(let i=0;i<160;i++){if(errors.length)throw Error(errors.join(' | '));if(fn())return;await new Promise(r=>setTimeout(r,25))}throw Error('UI QA: '+label+' '+root.textContent.slice(0,1000))}
const has=t=>root.textContent.includes(t)
const click=async label=>{const find=()=>[...root.querySelectorAll('button')].find(b=>b.textContent.trim()===label&&!b.disabled);await until(find,label);find().click()}
try{
 w.eval(bundle.outputFiles[0].text)
 await until(()=>has('Mi Wallet')&&has('Pago de prueba registrado'),'client wallet')
 assert.equal(root.querySelectorAll('article.mw-movement').length,1)
 root.querySelector('article.mw-movement button').click()
 await until(()=>has('Detalle del movimiento'),'movement detail')
 await click('Descargar comprobante de prueba')
 await until(()=>downloads.length===1,'browser download')
 assert.match(downloads[0].name,/^matchter-DEMO-[A-F0-9]{24}\.pdf$/)
 assert.equal(downloads[0].blob.type,'application/pdf')
 const bytes=await new Promise((resolve,reject)=>{const reader=new w.FileReader();reader.onload=()=>resolve(Buffer.from(reader.result));reader.onerror=reject;reader.readAsArrayBuffer(downloads[0].blob)})
 const raw=bytes.toString('latin1')
 assert.ok(raw.startsWith('%PDF-')&&raw.includes('%%EOF')&&raw.includes('4.990')&&raw.includes('NO ACREDITA UN PAGO REAL'))
 await click('Prestador')
 await until(()=>has('Mi Wallet')&&has('Pago de prueba registrado')&&root.querySelector('article.mw-movement'),'provider recorded')
 root.querySelector('article.mw-movement button').click()
 await until(()=>has('Detalle del movimiento'),'provider detail')
 await click('Descargar comprobante de prueba')
 await until(()=>downloads.length===2,'provider download')
 assert.match(downloads[1].name,/^matchter-DEMO-[A-F0-9]{24}\.pdf$/)
 assert.notEqual(downloads[0].name,downloads[1].name)
 const providerBytes=await new Promise((resolve,reject)=>{const reader=new w.FileReader();reader.onload=()=>resolve(Buffer.from(reader.result));reader.onerror=reject;reader.readAsArrayBuffer(downloads[1].blob)})
 const providerRaw=providerBytes.toString('latin1');assert.ok(providerRaw.includes('Profesional')&&providerRaw.includes('4.990')&&providerRaw.includes('NO ACREDITA UN PAGO REAL'))
 await click('Chat')
 await until(()=>root.querySelectorAll('article.wf-workflow-event').length===2,'shared cards')
 assert.ok(has('Tarifa MATCHTER registrada')&&has('Mercado Pago (prueba)'))
 await click('Contrato');await until(()=>has('Bloqueadas'),'stage gate')
 await click('Cliente');await click('Wallet');await until(()=>has('Pago de prueba registrado'),'client restore')
 assert.equal(downloads.length,2);assert.deepEqual(errors,[])
 console.log('MP_QA_DOM_DOWNLOAD_OK '+JSON.stringify({clientMovement:1,downloadedPDFBytes:bytes.length,providerOwnReceipt:true,distinctReceipts:true,chatFeeCards:2,stagesBlocked:true}))
}finally{w.close()}
