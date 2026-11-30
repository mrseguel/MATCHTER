import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
// One explicitly authorized test attempt. Stable idempotency across rebuilds.
// No payment execution, card data, contract updates, or database access.
const KEY='7b1cd743-d77d-4e10-8bb0-33ed8ec818d5'
const REF='matchter-qa-contract-4990-20261129-01'
const BRANCH='feat/mercadopago-connectivity-qa'
const AMOUNT='4990'
const base='https://api.mercadopago.com/v1/orders'
const outcome=(status,extra={})=>({status,amountCLP:4990,realPayment:false,...extra})
const exactAmount=(v,a)=>typeof v==='string'&&new RegExp('^'+a+'(?:\\.0{1,2})?$').test(v)
const testId=v=>typeof v==='string'&&/^ORDTST[A-Z0-9]{10,50}$/.test(v)
function checkedOrder(o) {
 if(!o||!testId(o.id)||o.type!=='online'||o.processing_mode!=='manual'||o.currency!=='CLP'||o.country_code!=='CHL'||o.external_reference!==REF||!exactAmount(o.total_amount,AMOUNT))return false
 if(o.live_mode===true)return false
 return true
}
function checkedUrl(o) {
 try {
 const u=new URL(o.checkout_url)
 return u.origin==='https://www.mercadopago.cl'&&u.pathname==='/checkout/v1/redirect'&&u.searchParams.getAll('order_id').length===1&&u.searchParams.get('order_id')===o.id&&!u.username&&!u.password&&!u.hash&&[...u.searchParams.keys()].every(k=>k==='order_id')
 }catch{return false}
}
export async function createTestOrder({env={},fetchImpl=globalThis.fetch}={}) {
 if(env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!==BRANCH||env.MATCHTER_MP_QA_CONFIRMED!=='yes')return outcome('refused_environment')
 const token=env.MERCADOPAGO_TEST_ACCESS_TOKEN??env.MERCADOPAGOTESTACCESSTOKEN
 if(typeof token!=='string'||token.length<8||token.length>512||/[^\x21-\x7e]/.test(token))return outcome('missing_test_credential')
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000)
 try{
 const r=await fetchImpl(base,{method:'POST',redirect:'error',cache:'no-store',signal:controller.signal,headers:{Authorization:'Bearer '+token,Accept:'application/json','Content-Type':'application/json','X-Idempotency-Key':KEY},body:JSON.stringify({type:'online',processing_mode:'manual',total_amount:AMOUNT,external_reference:REF,expiration_time:'P1D',items:[{title:'MATCHTER - tarifa contractual PRUEBA SIN DINERO REAL',unit_price:AMOUNT,quantity:1}]})})
 if(r.redirected||![200,201].includes(r.status))return outcome('order_not_confirmed',{httpStatus:r.status})
 if(!/^application\/json(?:\s*;|$)/i.test(r.headers.get('content-type')||''))return outcome('invalid_response')
 const reader=r.body?.getReader();if(!reader)return outcome('invalid_response')
 const decoder=new TextDecoder('utf-8',{fatal:true});let raw='',size=0
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>262144){controller.abort();return outcome('invalid_response')}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}finally{reader.releaseLock()}
 let o;try{o=JSON.parse(raw)}catch{return outcome('invalid_response')}
 if(!checkedOrder(o))return outcome('test_order_not_verified')
 if(o.status!=='created'||!exactAmount(o.total_paid_amount,'0')||!checkedUrl(o))return outcome('test_order_not_payable')
 return outcome('test_order_created',{orderId:o.id,checkoutUrl:o.checkout_url,sandboxOrderVerified:true,paid:false})
 }catch{return outcome('network_or_response_error')}finally{clearTimeout(timer)}
}
export async function selfTest(){
 const env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:BRANCH,MATCHTER_MP_QA_CONFIRMED:'yes',MERCADOPAGOTESTACCESSTOKEN:'fixture-test-token'}
 const id='ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9'
 const fixture={id,type:'online',processing_mode:'manual',currency:'CLP',country_code:'CHL',external_reference:REF,total_amount:'4990.00',total_paid_amount:'0.00',status:'created',checkout_url:'https://www.mercadopago.cl/checkout/v1/redirect?order_id='+id}
 const json=(x,status=201)=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json'}})
 const ok=await createTestOrder({env,fetchImpl:async(u,o)=>{assert.equal(u,base);assert.equal(o.method,'POST');assert.equal(o.headers['X-Idempotency-Key'],KEY);assert.equal(o.headers.Authorization,'Bearer fixture-test-token');const b=JSON.parse(o.body);assert.equal(b.processing_mode,'manual');assert.equal(b.total_amount,AMOUNT);assert.equal(b.items[0].unit_price,AMOUNT);assert.equal(b.external_reference,REF);assert.equal(b.transactions,undefined);return json(fixture)}})
 assert.equal(ok.status,'test_order_created');assert.equal(ok.paid,false)
 for(const change of [{id:'ORD01KS5AJ6HTK2HRQ3XJ3C2JCKP9'},{currency:'USD'},{country_code:'ARG'},{external_reference:'wrong'},{total_amount:'1'},{live_mode:true},{status:'processed'},{total_paid_amount:'4990'},{checkout_url:'https://example.com/checkout'},{checkout_url:fixture.checkout_url+'&token=secret'},{checkout_url:fixture.checkout_url.replace(id,'ORDTSTOTHER123456789')}]) {
 const r=await createTestOrder({env,fetchImpl:async()=>json({...fixture,...change})});assert.notEqual(r.status,'test_order_created');assert.equal(r.checkoutUrl,undefined)
 }
 for(const e of [{...env,VERCEL_ENV:'production'},{...env,VERCEL_GIT_COMMIT_REF:'main'},{...env,MATCHTER_MP_QA_CONFIRMED:'no'},{...env,MERCADOPAGOTESTACCESSTOKEN:''}])assert.notEqual((await createTestOrder({env:e,fetchImpl:async()=>assert.fail('must not call')})).status,'test_order_created')
 assert.equal((await createTestOrder({env,fetchImpl:async()=>json({},401)})).status,'order_not_confirmed')
 console.log('MP_ORDERS_QA_SELF_TEST_OK')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{
 if(process.argv[2]==='--self-test')await selfTest()
 else if(process.argv[2]==='--create-test-order'){
 const r=await createTestOrder({env:process.env});console.log('MP_ORDERS_QA_RESULT '+JSON.stringify(r));if(r.status!=='test_order_created')process.exitCode=1
 }else process.exitCode=1
 }catch{console.error('MP_ORDERS_QA_FAILED');process.exitCode=1}
}
