import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {JSDOM,VirtualConsole} from 'jsdom'
const source=`
import React from 'react'
import {createRoot} from 'react-dom/client'
import {AuthenticatedSandboxPaymentChoice} from './client/src/features/auth/AuthenticatedSandboxPaymentChoice.jsx'
const root=createRoot(document.getElementById('root'))
window.mountQA=({token,context,amount,submissionId})=>root.render(<AuthenticatedSandboxPaymentChoice mode="isolated_test" client={{getJWTToken:async()=>token}} context={context} amount={amount} submissionId={submissionId} onCheckout={r=>{window.qaCheckout=r}} onCancel={()=>{}}/>)
window.unmountQA=()=>root.unmount()
`
export async function verifyOrdersSelector({actor,context,amount,submissionId,provider,base,http}){
 const compiled=await build({stdin:{contents:source,resolveDir:process.cwd(),loader:'jsx'},bundle:true,write:false,platform:'browser',format:'iife',define:{'process.env.NODE_ENV':'"production"'}})
 const errors=[],vc=new VirtualConsole()
 vc.on('jsdomError',e=>errors.push(e.message));vc.on('error',(...e)=>errors.push(e.join(' ')))
 const dom=new JSDOM('<div id="root"></div>',{url:'https://qa.invalid/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc})
 const w=dom.window,root=w.document.querySelector('#root')
 let posts=0
 w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder
 w.fetch=async(path,opts)=>{
 assert.equal(path,'/api/qa-checkout/start');assert.equal(opts.method,'POST')
 const request=JSON.parse(opts.body);assert.equal(request.provider,provider);assert.equal(request.submissionId,submissionId);assert.equal('amountCLP' in request,false);assert.equal('ownerId' in request,false)
 posts++;const r=await http(base+'/start',{...opts,headers:{...opts.headers,host:'qa.invalid',origin:'https://qa.invalid'}})
 return {ok:r.status===200,status:r.status,json:r.json}
 }
 const until=async(predicate,label)=>{for(let n=0;n<200;n++){if(errors.length)throw Error(errors.join('; '));if(predicate())return;await new Promise(r=>setTimeout(r,25))}throw Error('Selector QA: '+label+' '+root.textContent.slice(0,600))}
 try{
 w.eval(compiled.outputFiles[0].text);w.mountQA({token:actor.token,context,amount,submissionId})
 const radios=()=>root.querySelectorAll('input[type=radio]')
 await until(()=>radios().length===2,'render')
 radios()[provider==='khipu'?0:1].click()
 const confirm=()=>[...root.querySelectorAll('button')].find(b=>b.textContent.trim()==='Continuar al pago de prueba')
 await until(()=>confirm()&&!confirm().disabled,'selection')
 confirm().click();confirm().click()
 await until(()=>w.qaCheckout,'authenticated redirect')
 assert.equal(posts,1);assert.equal(w.qaCheckout.provider,provider)
 assert.equal(w.qaCheckout.realPayment,false);assert.deepEqual(errors,[])
 return JSON.parse(JSON.stringify(w.qaCheckout))
 }finally{w.unmountQA();w.close()}
}
