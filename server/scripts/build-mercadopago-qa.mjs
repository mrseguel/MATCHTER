import {selfTest as probeTest} from './mercadopago-sandbox-probe.mjs'
import {selfTest as ordersTest} from './mercadopago-orders-qa.mjs'
const REF='matchter-qa-contract-4990-20261129-01'
const base='https://api.mercadopago.com/v1/orders'
const isTest=v=>typeof v==='string'&&/^ORDTST[A-Z0-9]{10,50}$/.test(v)
const amount=(v,a)=>typeof v==='string'&&new RegExp('^'+a+'(?:\\.0{1,2})?$').test(v)
async function get(url,token){
 const r=await fetch(url,{method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)})
 if(r.status!==200||r.redirected||!/^application\/json(?:\s*;|$)/i.test(r.headers.get('content-type')||''))return {httpStatus:r.status}
 const reader=r.body.getReader();let raw='',size=0;const d=new TextDecoder('utf-8',{fatal:true})
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>262144)throw Error('response too large');raw+=d.decode(value,{stream:true})}raw+=d.decode()}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 return {data:JSON.parse(raw)}
}
try{
 await probeTest();await ordersTest()
 if(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='feat/mercadopago-connectivity-qa'){
 const token=process.env.MERCADOPAGO_TEST_ACCESS_TOKEN??process.env.MERCADOPAGOTESTACCESSTOKEN
 if(typeof token!=='string'||token.length<8||token.length>512||/[^\x21-\x7e]/.test(token))throw Error('missing credential')
 const q=new URL(base);q.searchParams.set('begin_date','2026-11-29T00:00:00Z');q.searchParams.set('end_date','2026-12-01T00:00:00Z');q.searchParams.set('external_reference',REF);q.searchParams.set('limit','10')
 const s=await get(q,token)
 const candidates=s.data?.data
 if(!Array.isArray(candidates)||candidates.length!==1||candidates[0].external_reference!==REF||!isTest(candidates[0].id)){console.log('MP_QA_LOOKUP '+JSON.stringify({status:'not_uniquely_verified',httpStatus:s.httpStatus??200,matchCount:Array.isArray(candidates)?candidates.length:null}));throw Error('lookup failed')}
 const id=candidates[0].id
 const r=await get(base+'/'+id,token),o=r.data
 if(!o||o.id!==id||o.external_reference!==REF||o.currency!=='CLP'||o.country_code!=='CHL'||o.type!=='online'||o.processing_mode!=='manual'||!amount(o.total_amount,'4990')||o.live_mode===true){console.log('MP_QA_LOOKUP '+JSON.stringify({status:'identity_not_verified',httpStatus:r.httpStatus??200}));throw Error('identity failed')}
 let u;try{u=new URL(o.checkout_url)}catch{}
 const safeOrigin=u?.origin==='https://www.mercadopago.cl'&&u.pathname==='/checkout/v1/redirect'&&!u.username&&!u.password&&!u.hash
 const bound=safeOrigin&&u.searchParams.getAll('order_id').length===1&&u.searchParams.get('order_id')===id
 const onlyId=bound&&[...u.searchParams.keys()].every(k=>k==='order_id')
 const created=o.status==='created',unpaid=amount(o.total_paid_amount,'0')
 const approved=o.status==='processed'&&o.status_detail==='accredited'&&amount(o.total_paid_amount,'4990')&&Array.isArray(o.transactions?.payments)&&o.transactions.payments.filter(p=>p.status==='processed'&&p.status_detail==='accredited'&&amount(p.paid_amount,'4990')).length===1
 console.log('MP_QA_LOOKUP '+JSON.stringify({status:created&&unpaid&&onlyId?'test_order_ready':approved?'test_payment_confirmed':'test_order_verified_checkout_blocked',orderId:id,sandboxOrderVerified:true,amountCLP:4990,realPayment:false,created,unpaid,approved,checkoutPresent:!!u,checkoutBound:!!bound,checkoutOnlyOrderId:!!onlyId,paidAmountPresent:o.total_paid_amount!==undefined,...(created&&unpaid&&onlyId?{checkoutUrl:u.href}:{})}))
 }
}catch{console.error('MP_QA_LOOKUP_FAILED');process.exitCode=1}
