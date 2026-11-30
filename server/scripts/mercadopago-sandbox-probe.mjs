import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Read-only connectivity, not evidence of sandbox mode or custody.
// https://www.mercadopago.cl/developers/es/reference/online-payments/checkout-pro-preferences/payment-methods/get
const URL='https://api.mercadopago.com/v1/payment_methods'
const result=(status,extra={})=>({status,operation:'GET /v1/payment_methods',realPayment:false,sandboxVerified:false,...extra})
export async function probeMercadoPago({token,fetchImpl=globalThis.fetch,timeoutMs=8000}={}){
 if(typeof token!=='string'||token.length<8||token.length>512||/[^\x21-\x7e]/.test(token))return result('missing_or_invalid_token')
 if(typeof fetchImpl!=='function'||!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>15000)return result('invalid_transport')
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs)
 try{
  const r=await fetchImpl(URL,{method:'GET',headers:{Accept:'application/json',Authorization:'Bearer '+token},redirect:'error',cache:'no-store',signal:controller.signal})
  if(r?.redirected)return result('unexpected_redirect')
  if(r?.status===401||r?.status===403)return result('credential_rejected')
  if(r?.status!==200)return result('provider_unavailable')
  if(!/^application\/json(?:\s*;|$)/i.test(r.headers?.get('content-type')||''))return result('invalid_response')
  const reader=r.body?.getReader();if(!reader)return result('invalid_response')
  const decoder=new TextDecoder('utf-8',{fatal:true});let size=0,raw=''
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>512*1024){controller.abort();return result('invalid_response')}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}finally{reader.releaseLock()}
  let methods;try{methods=JSON.parse(raw)}catch{return result('invalid_response')}
  if(!Array.isArray(methods)||!methods.length||methods.length>500||methods.some(m=>!m||typeof m.id!=='string'||!m.id||typeof m.payment_type_id!=='string'||typeof m.status!=='string'))return result('invalid_response')
  const active=methods.filter(m=>m.status==='active')
  return result('authenticated_mode_unconfirmed',{authenticated:true,methodCount:methods.length,creditCard:active.some(m=>m.payment_type_id==='credit_card'),debitCard:active.some(m=>m.payment_type_id==='debit_card')})
 }catch{return result('network_or_response_error')}finally{clearTimeout(timer)}
}
export async function selfTest(){
 const token='fixture-token-not-real',json=x=>new Response(JSON.stringify(x),{headers:{'Content-Type':'application/json'}}),method={id:'fixture',payment_type_id:'credit_card',status:'active'}
 const ok=await probeMercadoPago({token,fetchImpl:async(u,o)=>{assert.equal(u,URL);assert.equal(o.method,'GET');assert.equal(o.headers.Authorization,'Bearer '+token);assert.equal(o.redirect,'error');assert.equal(o.body,undefined);return json([method])}})
 assert.deepEqual(ok,result('authenticated_mode_unconfirmed',{authenticated:true,methodCount:1,creditCard:true,debitCard:false}))
 for(const [response,status] of [[new Response('',{status:401}),'credential_rejected'],[new Response('',{status:403}),'credential_rejected'],[new Response('',{status:500}),'provider_unavailable'],[json([]),'invalid_response'],[json([{}]),'invalid_response'],[new Response('bad',{headers:{'Content-Type':'application/json'}}),'invalid_response'],[new Response('x'.repeat(524289),{headers:{'Content-Type':'application/json'}}),'invalid_response']])assert.equal((await probeMercadoPago({token,fetchImpl:async()=>response})).status,status)
 assert.equal((await probeMercadoPago({token:'',fetchImpl:async()=>{throw Error('must not call')}})).status,'missing_or_invalid_token')
 assert.equal((await probeMercadoPago({token,fetchImpl:async()=>{throw Error(token)}})).status,'network_or_response_error')
 assert.equal((await probeMercadoPago({token,fetchImpl:async()=>({redirected:true,status:200})})).status,'unexpected_redirect')
 console.log('MERCADOPAGO_PROBE_SELF_TEST_OK 11')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{
  if(process.argv[2]==='--self-test')await selfTest()
  else if(process.argv[2]==='--check'&&process.env.VERCEL_ENV==='preview'&&process.env.MATCHTER_MP_QA_CONFIRMED==='yes'){
   const outcome=await probeMercadoPago({token:process.env.MERCADOPAGO_TEST_ACCESS_TOKEN ?? process.env.MERCADOPAGOTESTACCESSTOKEN})
   console.log('MERCADOPAGO_PROBE_RESULT '+JSON.stringify(outcome))
   if(outcome.status!=='authenticated_mode_unconfirmed')process.exitCode=1
  }else{console.error('MERCADOPAGO_PROBE_REFUSED: explicit preview test-account check required');process.exitCode=1}
 }catch{console.error('MERCADOPAGO_PROBE_FAILED');process.exitCode=1}
}
