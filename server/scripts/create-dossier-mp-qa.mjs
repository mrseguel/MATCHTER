// One explicitly authorized test attempt. Stable idempotency across rebuilds.
// No payment execution, card data, contract updates, or database access.
const KEY='ecfe3114-a430-4320-86ce-8b28e1906db2'
const REF='ecfe3114-a430-4320-86ce-8b28e1906db2'
const BRANCH='feat/qa01-dossier-photo-export'
const AMOUNT='7990'
const base='https://api.mercadopago.com/v1/orders'
const outcome=(status,extra={})=>({status,amountCLP:7990,realPayment:false,...extra})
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
 return u.origin==='https://www.mercadopago.cl'&&u.pathname==='/checkout/v1/redirect'&&u.searchParams.getAll('order_id').length===1&&u.searchParams.get('order_id')===o.id&&!u.username&&!u.password&&!u.hash&&[...u.searchParams.keys()].every(k=>k==='order_id'||k==='sandbox')&&u.searchParams.getAll('sandbox').length<=1&&(!u.searchParams.has('sandbox')||u.searchParams.get('sandbox')==='true')
 }catch{return false}
}
export async function createTestOrder({env={},fetchImpl=globalThis.fetch}={}) {
 if(env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!==BRANCH||env.MATCHTER_DOSSIER_ORDER_QA_CONFIRMED!=='yes')return outcome('refused_environment')
 const token=env.MERCADOPAGO_TEST_ACCESS_TOKEN??env.MERCADOPAGOTESTACCESSTOKEN
 if(typeof token!=='string'||token.length<8||token.length>512||/[^\x21-\x7e]/.test(token))return outcome('missing_test_credential')
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000)
 try{
 const r=await fetchImpl(base,{method:'POST',redirect:'error',cache:'no-store',signal:controller.signal,headers:{Authorization:'Bearer '+token,Accept:'application/json','Content-Type':'application/json','X-Idempotency-Key':KEY},body:JSON.stringify({type:'online',processing_mode:'manual',total_amount:AMOUNT,external_reference:REF,expiration_time:'P1D',items:[{title:'MATCHTER - expediente integral de tres etapas PRUEBA SIN DINERO REAL',unit_price:AMOUNT,quantity:1}]})})
 if(r.redirected||![200,201].includes(r.status))return outcome('order_not_confirmed',{httpStatus:r.status})
 if(!/^application\/json(?:\s*;|$)/i.test(r.headers.get('content-type')||''))return outcome('invalid_response')
 const reader=r.body?.getReader();if(!reader)return outcome('invalid_response')
 const decoder=new TextDecoder('utf-8',{fatal:true});let raw='',size=0
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>262144){controller.abort();return outcome('invalid_response')}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}finally{reader.releaseLock()}
 let o;try{o=JSON.parse(raw)}catch{return outcome('invalid_response')}
 if(!checkedOrder(o))return outcome('test_order_not_verified')
 const payments=o.transactions?.payments;
 if(o.status!=='created'||(o.status_detail!=null&&o.status_detail!=='created')||(o.total_paid_amount!==undefined&&!exactAmount(o.total_paid_amount,'0'))||(payments!==undefined&&(!Array.isArray(payments)||payments.length!==0)))return outcome('test_order_not_payable',{orderId:o.id,created:o.status==='created',zeroOrAbsent:o.total_paid_amount===undefined||exactAmount(o.total_paid_amount,'0'),noTransactions:payments===undefined||Array.isArray(payments)&&payments.length===0});
 const created=Date.parse(o.created_date);if(!Number.isFinite(created)||Date.now()<created-300000||Date.now()>=created+86400000||(o.expiration_time!==undefined&&o.expiration_time!=='P1D'))return outcome('test_order_expiry_not_verified',{orderId:o.id});
 if(!checkedUrl(o)||o.checkout_url.includes(token)||decodeURIComponent(o.checkout_url).includes(token))return outcome('test_order_redirect_not_verified',{orderId:o.id,hasRedirect:typeof o.checkout_url==='string'});
 return outcome('test_order_created',{orderId:o.id,checkoutUrl:o.checkout_url,sandboxOrderVerified:true,paid:false})
 }catch{return outcome('network_or_response_error')}finally{clearTimeout(timer)}
}

// Explicitly enabled only for the API preview build of this reviewed branch.
if(process.env.MATCHTER_DOSSIER_ORDER_QA_CONFIRMED==='yes'){
 const r=await createTestOrder({env:process.env});
 // Never print provider credentials or raw responses. Only the validated test order and URL.
 console.log('MATCHTER_DOSSIER_QA_RESULT '+JSON.stringify(r));
 if(r.status!=='test_order_created')process.exitCode=1;
}
