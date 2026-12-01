// Explicit one-shot sandbox order creation. Default build is read-only.
import assert from 'node:assert/strict'
import {qaEnabled,lookupExisting} from '../src/mercadoPagoQaRedirect.js'
const REF='matchter-qa-contract-4990-20261201-02'
const KEY='9ab31617-38c6-46e8-9437-9c52c5965d72'
const FLAG='once-provider-20261201'
const ORDER=/^ORDTST[A-Z0-9]{10,50}$/
const start=Date.parse('2026-12-01T00:00:00Z'),end=Date.parse('2026-12-02T03:00:00Z')
export async function createSecondTestOrder({env=process.env,now=Date.now(),binding,baseline,fetchImpl=fetch,lookup=lookupExisting}={}){
 if(!qaEnabled(env)||env.MATCHTER_MP_QA_CREATE_SECOND!==FLAG||now<start||now>=end||binding!==null||baseline?.status!=='test_payment_confirmed'||baseline.sandboxOrderVerified!==true||baseline.orderId!=='ORDTST01M8N6B2PAACBR1K5ST32V8M0Q'||baseline.amountCLP!==4990)return {status:'not_authorized'}
 const token=env.MERCADOPAGO_TEST_ACCESS_TOKEN??env.MERCADOPAGOTESTACCESSTOKEN
 if(typeof token!=='string'||token.length<8||token.length>512||/[^\x21-\x7e]/.test(token))return {status:'missing_test_credential'}
 try{
 const response=await fetchImpl('https://api.mercadopago.com/v1/orders',{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+token,Accept:'application/json','Content-Type':'application/json','X-Idempotency-Key':KEY},body:JSON.stringify({type:'online',processing_mode:'manual',total_amount:'4990',external_reference:REF,expiration_time:'P1D',items:[{title:'MATCHTER - tarifa prestador PRUEBA SIN DINERO REAL',unit_price:'4990',quantity:1}]})})
 if(response.redirected||![200,201].includes(response.status)||!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||''))return {status:'create_not_confirmed',httpStatus:response.status}
 const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let size=0,raw=''
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>262144)throw Error('response too large');raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 const order=JSON.parse(raw)
 // POST may omit some order fields. Require a genuine, distinct sandbox ID;
 // reject contradictions, then validate all required financial facts via authenticated GET.
 const issues=[]
 if(typeof order.id!=='string'||!ORDER.test(order.id)||order.id===baseline.orderId)issues.push('sandbox_id')
 if(order.external_reference!==undefined&&order.external_reference!==REF)issues.push('external_reference')
 if(order.live_mode===true)issues.push('live_mode')
 if(order.currency!==undefined&&order.currency!=='CLP')issues.push('currency')
 if(order.country_code!==undefined&&order.country_code!=='CHL')issues.push('country')
 if(order.type!==undefined&&order.type!=='online')issues.push('type')
 if(order.processing_mode!==undefined&&order.processing_mode!=='manual')issues.push('processing_mode')
 if(order.total_amount!==undefined&&!/^4990(?:\.0{1,2})?$/.test(order.total_amount))issues.push('amount')
 if(order.status!==undefined&&order.status!=='created')issues.push('status')
 if(order.total_paid_amount!==undefined&&order.total_paid_amount!==null&&!/^0(?:\.0{1,2})?$/.test(order.total_paid_amount))issues.push('paid_amount')
 if(issues.length)return {status:'creation_unverified',issues,sandboxIdPresent:typeof order.id==='string'&&ORDER.test(order.id),statusCreated:order.status==='created'}

 const result=await lookup(env,{orderId:order.id,externalReference:REF,amountCLP:4990})
 if(result.status!=='test_order_ready'||result.sandboxOrderVerified!==true||result.orderId!==order.id||result.amountCLP!==4990||result.paid!==false)return {status:'created_lookup_unverified',orderId:order.id,lookupStatus:result.status}
 const url=new URL(result.checkoutUrl)
 if(url.origin!=='https://www.mercadopago.cl'||url.pathname!=='/checkout/v1/redirect'||url.searchParams.getAll('order_id').length!==1||url.searchParams.get('order_id')!==order.id||url.username||url.password||url.hash||[...url.searchParams.keys()].some(k=>!['order_id','pref_id','sandbox'].includes(k))||result.checkoutUrl.includes(token)||decodeURIComponent(result.checkoutUrl).includes(token))return {status:'checkout_unverified',orderId:order.id}
 return {status:'second_test_order_ready',orderId:order.id,externalReference:REF,amountCLP:4990,checkoutUrl:result.checkoutUrl,sandboxOrderVerified:true,realPayment:false}
 }catch{return {status:'create_or_lookup_failed'}}
}
export async function secondCreationSelfTest(){
 const env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'feat/mercadopago-connectivity-qa',MATCHTER_MP_QA_CREATE_SECOND:FLAG,MERCADOPAGOTESTACCESSTOKEN:'fixture-test-token'}
 const baseline={status:'test_payment_confirmed',sandboxOrderVerified:true,orderId:'ORDTST01M8N6B2PAACBR1K5ST32V8M0Q',amountCLP:4990}
 const id='ORDTSTFIXTURESECOND1234567890',checkoutUrl='https://www.mercadopago.cl/checkout/v1/redirect?order_id='+id
 const order={id,external_reference:REF,live_mode:false,currency:'CLP',country_code:'CHL',type:'online',processing_mode:'manual',total_amount:'4990',total_paid_amount:'0',status:'created'}
 let calls=0
 const input={env,now:start+1000,binding:null,baseline,fetchImpl:async(u,o)=>{calls++;assert.equal(u,'https://api.mercadopago.com/v1/orders');assert.equal(o.method,'POST');assert.equal(o.headers['X-Idempotency-Key'],KEY);assert.equal(JSON.parse(o.body).external_reference,REF);assert.equal(JSON.parse(o.body).transactions,undefined);return new Response(JSON.stringify(order),{status:201,headers:{'content-type':'application/json'}})},lookup:async(e,b)=>{assert.equal(b.orderId,id);assert.equal(b.externalReference,REF);return {status:'test_order_ready',sandboxOrderVerified:true,orderId:id,amountCLP:4990,paid:false,checkoutUrl}}}
 assert.equal((await createSecondTestOrder(input)).status,'second_test_order_ready')
 for(const patch of [{env:{...env,VERCEL_ENV:'production'}},{env:{...env,MATCHTER_MP_QA_CREATE_SECOND:'disabled'}},{now:end},{binding:{orderId:id}},{baseline:{status:'failed'}}])assert.equal((await createSecondTestOrder({...input,...patch})).status,'not_authorized')
 assert.equal(calls,1)
 console.log('MP_QA_SECOND_CREATION_SELF_TEST_OK')
}
