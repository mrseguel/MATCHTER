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
export function assess(o,now=Date.now(),binding={orderId:ID,externalReference:REF,amountCLP:4990}){
 const ID=binding.orderId,REF=binding.externalReference
 const result=(status,extra={})=>({status,orderId:ID,amountCLP:4990,...extra})
 if(binding.amountCLP!==4990||!isTest(ID)||![ 'matchter-qa-contract-4990-20261129-01', 'matchter-qa-contract-4990-20261201-02' ].includes(REF))return result('identity_not_verified')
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
 // Preserve the exact provider-issued redirect after validating its destination.
 if(o.checkout_url.length>4096||/[\r\n]/.test(o.checkout_url)||[...u.searchParams.keys()].some(k=>/^(access_token|client_secret|authorization|api_key|private_key)$/i.test(k)))return result('checkout_credential_parameter')
 return result('test_order_ready',{sandboxOrderVerified:true,paid:false,checkoutUrl:o.checkout_url,expiryChecked:true})
}

export function qaEnabled(env=process.env){return env.VERCEL_ENV==='preview'&&env.VERCEL_GIT_COMMIT_REF==='feat/mercadopago-connectivity-qa'}
export async function lookupExisting(env=process.env,binding={orderId:ID,externalReference:REF,amountCLP:4990}){
 if(!qaEnabled(env))return {status:'disabled'}
 const token=env.MERCADOPAGO_TEST_ACCESS_TOKEN??env.MERCADOPAGOTESTACCESSTOKEN
 if(typeof token!=='string'||token.length<8||token.length>512||/[^\x21-\x7e]/.test(token))return {status:'missing_credential'}
 try{
 if(!isTest(binding.orderId)||binding.amountCLP!==4990||![REF,'matchter-qa-contract-4990-20261201-02'].includes(binding.externalReference))return {status:'identity_not_verified'}
 const r=await get(base+'/'+binding.orderId,token)
 const outcome=r.data?assess(r.data,Date.now(),binding):{status:'lookup_failed',httpStatus:r.httpStatus}
 if(outcome.checkoutUrl&&(outcome.checkoutUrl.includes(token)||decodeURIComponent(outcome.checkoutUrl).includes(token)))return {status:'checkout_credential_parameter'}
 return outcome
 }catch{return {status:'lookup_failed'}}
}
export function publicStatus(outcome){const {checkoutUrl,...safe}=outcome;return safe}
export function registerMercadoPagoQa(app){
 app.get('/api/qa/mercadopago/status',async(_req,res)=>{
 res.set('Cache-Control','no-store').set('Referrer-Policy','no-referrer')
 if(!qaEnabled())return res.status(404).end()
 const result=await lookupExisting()
 return res.status(['test_order_ready','test_payment_confirmed'].includes(result.status)?200:409).json(publicStatus(result))
 })
 app.get('/api/qa/mercadopago/checkout',async(_req,res)=>{
 res.set('Cache-Control','no-store').set('Referrer-Policy','no-referrer')
 if(!qaEnabled())return res.status(404).end()
 const result=await lookupExisting()
 if(result.status!=='test_order_ready')return res.status(409).json(publicStatus(result))
 return res.status(303).set('Location',result.checkoutUrl).end()
 })
}
