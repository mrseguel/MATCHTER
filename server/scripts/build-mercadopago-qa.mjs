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
const ID='ORDTST01M8N6B2PAACBR1K5ST32V8M0Q'
const ORIGIN='https://www.mercadopago.cl'
const PATH='/checkout/v1/redirect'
export function assess(o,now=Date.now()){
 const result=(status,extra={})=>({status,orderId:ID,amountCLP:4990,...extra})
 if(!o||o.id!==ID||!isTest(o.id)||o.external_reference!==REF||o.currency!=='CLP'||o.country_code!=='CHL'||o.type!=='online'||o.processing_mode!=='manual'||!amount(o.total_amount,'4990')||o.live_mode===true)return result('identity_not_verified')
 const payments=o.transactions?.payments
 if(o.status==='processed'&&o.status_detail==='accredited'&&amount(o.total_paid_amount,'4990')&&Array.isArray(payments)&&payments.length===1&&payments[0].status==='processed'&&payments[0].status_detail==='accredited'&&amount(payments[0].paid_amount,'4990'))return result('test_payment_confirmed',{sandboxOrderVerified:true})
 if(o.status!=='created'||(o.status_detail!==undefined&&o.status_detail!==null&&o.status_detail!=='created'))return result('not_open',{sandboxOrderVerified:true,providerStatus:['created','processed','processing','action_required','failed','canceled','refunded','expired'].includes(o.status)?o.status:'other',providerDetailPresent:o.status_detail!=null,providerDetail:['created','accredited','canceled','expired','in_process','waiting_capture','pending_review_manual','partially_refunded','refunded'].includes(o.status_detail)?o.status_detail:'other_or_missing'})
 if(o.total_paid_amount!==undefined&&!amount(o.total_paid_amount,'0'))return result('unexpected_paid_amount')
 if(payments!==undefined&&(!Array.isArray(payments)||payments.length!==0))return result('unexpected_transactions')
 if(o.expiration_time!==undefined&&o.expiration_time!=='P1D')return result('expiry_not_verified')
 const created=Date.parse(o.created_date)
 if(!Number.isFinite(created)||now<created-300000||now>=created+86400000)return result('expired_or_invalid_time',{createdDatePresent:Number.isFinite(created)})
 let u;try{u=new URL(o.checkout_url)}catch{return result('checkout_missing')}
 if(u.origin!==ORIGIN||u.pathname!==PATH||u.username||u.password||u.hash||u.searchParams.getAll('order_id').length!==1||u.searchParams.get('order_id')!==ID)return result('checkout_not_bound')
 // Official Checkout Pro Orders redirect example uses only order_id.
 // Never copy opaque or undocumented query values to logs or the user.
 const canonical=new URL(PATH,ORIGIN);canonical.searchParams.set('order_id',ID)
 return result('test_order_ready',{sandboxOrderVerified:true,paid:false,checkoutUrl:canonical.href,expiryChecked:Number.isFinite(created),extraParameterCount:[...u.searchParams.keys()].filter(k=>k!=='order_id').length})
}
function localTest(){
 const o={id:ID,external_reference:REF,currency:'CLP',country_code:'CHL',type:'online',processing_mode:'manual',total_amount:'4990',status:'created',status_detail:'created',checkout_url:ORIGIN+PATH+'?order_id='+ID+'&opaque=example',expiration_time:'P1D',created_date:'2026-11-30T02:00:00Z'}
 const now=Date.parse('2026-11-30T02:10:00Z')
 const a=assess(o,now)
 if(assess({...o,status_detail:undefined},now).status!=='test_order_ready')throw Error('optional detail fixture failed')
 if(a.status!=='test_order_ready'||a.checkoutUrl!==ORIGIN+PATH+'?order_id='+ID)throw Error('fixture failed')
 for(const bad of [{id:'ORD123'},{live_mode:true},{total_amount:'1'},{total_paid_amount:'4990'},{transactions:{payments:[{}]}},{status:'processed'},{status_detail:'accredited'},{checkout_url:'https://example.com/?order_id='+ID},{checkout_url:o.checkout_url+'&order_id='+ID},{created_date:'2026-11-28T00:00:00Z'}])if(assess({...o,...bad},now).checkoutUrl)throw Error('unsafe fixture')
 console.log('MP_QA_REDIRECT_SELF_TEST_OK')
}
try{
 await probeTest();await ordersTest();localTest()
 if(process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='feat/mercadopago-connectivity-qa'){
 const token=process.env.MERCADOPAGO_TEST_ACCESS_TOKEN??process.env.MERCADOPAGOTESTACCESSTOKEN
 if(typeof token!=='string'||token.length<8||token.length>512||/[^\x21-\x7e]/.test(token))throw Error('missing credential')
 const r=await get(base+'/'+ID,token)
 const outcome=r.data?assess(r.data):{status:'lookup_failed',httpStatus:r.httpStatus}
 console.log('MP_QA_LOOKUP '+JSON.stringify(outcome))
 if(!['test_order_ready','test_payment_confirmed'].includes(outcome.status))process.exitCode=1
 }
}catch{console.error('MP_QA_LOOKUP_FAILED');process.exitCode=1}
