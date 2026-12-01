// Checkout Pro Orders v1, isolated QA only. Existing legacy Preference transport stays unchanged.
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const idPattern=/^ORDTST[A-Z0-9]{10,50}$/
const fail=()=>{throw Error('Orden de prueba no verificada')}
const sameAmount=(x,n)=>typeof x==='string'&&/^\d+(?:\.0{1,2})?$/.test(x)&&Number(x)===n
function valid(order){
 if((order?.purpose??'service-fee')!=='service-fee'||order?.provider!=='mercadopago'||order.environment!=='sandbox'||!uuid.test(order.reference||'')||!Number.isSafeInteger(order.amountCLP)||order.amountCLP<1||!/^\d{1,20}$/.test(order.merchantId||''))fail()
}
export function mpOrderCreateSpec(order){
 valid(order)
 return {url:'https://api.mercadopago.com/v1/orders',body:{type:'online',processing_mode:'manual',total_amount:String(order.amountCLP),external_reference:order.reference,expiration_time:'P1D',items:[{title:'MATCHTER - tarifa contractual PRUEBA SIN DINERO REAL',unit_price:String(order.amountCLP),quantity:1}]},idempotencyKey:order.reference}
}
function identity(order,id,body){
 valid(order)
 if(typeof id!=='string'||!idPattern.test(id)||body?.id!==id||body.external_reference!==order.reference||body.live_mode===true||body.currency!=='CLP'||body.country_code!=='CHL'||body.type!=='online'||body.processing_mode!=='manual'||!sameAmount(body.total_amount,order.amountCLP)||body.collector_id!==undefined&&String(body.collector_id)!==order.merchantId||body.seller_id!==undefined&&String(body.seller_id)!==order.merchantId)fail()
}
export function readMpOrderCheckout(order,body,now=Date.now()){
 identity(order,body?.id,body)
 if(body.status!=='created'||body.status_detail!=null&&body.status_detail!=='created'||body.total_paid_amount!=null&&!sameAmount(body.total_paid_amount,0)||body.transactions?.payments!==undefined&&(!Array.isArray(body.transactions.payments)||body.transactions.payments.length!==0)||body.expiration_time!==undefined&&body.expiration_time!=='P1D')fail()
 const created=Date.parse(body.created_date)
 if(!Number.isFinite(created)||!Number.isFinite(now)||now<created-300000||now>=created+86400000)fail()
 let u;try{u=new URL(body.checkout_url)}catch{fail()}
 if(u.origin!=='https://www.mercadopago.cl'||u.pathname!=='/checkout/v1/redirect'||u.username||u.password||u.hash||u.searchParams.getAll('order_id').length!==1||u.searchParams.get('order_id')!==body.id||[...u.searchParams.keys()].some(k=>!['order_id','pref_id','sandbox'].includes(k))||body.checkout_url.length>4096||/[\r\n]/.test(body.checkout_url))fail()
 return {provider:'mercadopago',checkoutId:body.id,checkoutUrl:body.checkout_url,environment:'sandbox'}
}
export function verifyMpOrderPayment(order,checkoutId,body){
 identity(order,checkoutId,body)
 const payments=body.transactions?.payments
 let status='review'
 if(body.status==='processed'&&body.status_detail==='accredited'&&sameAmount(body.total_paid_amount,order.amountCLP)&&Array.isArray(payments)&&payments.length===1&&payments[0].status==='processed'&&payments[0].status_detail==='accredited'&&sameAmount(payments[0].paid_amount,order.amountCLP)&&!body.refunds?.length&&!payments[0].refunds?.length)status='verified_test'
 else if(['created','processing','action_required'].includes(body.status)&&['created','in_process','waiting_capture','pending_review_manual'].includes(body.status_detail??'created'))status='pending'
 else if(['failed','canceled','expired'].includes(body.status))status='declined'
 // Refunded, partially refunded, chargeback, unexpected/multiple transactions => review.
 return {provider:'mercadopago',reference:order.reference,providerPaymentId:checkoutId,amountCLP:order.amountCLP,currency:'CLP',status,environment:'sandbox',realPayment:false}
}
export function sanitizeMpOrder(body){
 const keys=['id','external_reference','currency','country_code','type','processing_mode','live_mode','collector_id','seller_id','total_amount','total_paid_amount','status','status_detail','created_date','expiration_time','checkout_url']
 const safe=Object.fromEntries(keys.filter(k=>body?.[k]!==undefined).map(k=>[k,body[k]]))
 if(body?.transactions?.payments!==undefined)safe.transactions={payments:Array.isArray(body.transactions.payments)?body.transactions.payments.map(p=>({status:p?.status,status_detail:p?.status_detail,paid_amount:p?.paid_amount,...(Array.isArray(p?.refunds)&&p.refunds.length?{refunds:[true]}:{})})):null}
 if(Array.isArray(body?.refunds)&&body.refunds.length)safe.refunds=[true]
 return safe
}
export const isSandboxMpOrderId=v=>typeof v==='string'&&idPattern.test(v)
