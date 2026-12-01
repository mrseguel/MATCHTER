import {createHmac,timingSafeEqual} from 'node:crypto'
import {lookupExisting,qaEnabled} from './mercadoPagoQaRedirect.js'
import {persistVerifiedQaPayment,ledgerConfigured} from './mercadoPagoQaLedger.js'
import {readSecondBinding,lookupSecondPayment,persistSecondPayment} from './mercadoPagoQaSecondOrder.js'
const ID='ORDTST01M8N6B2PAACBR1K5ST32V8M0Q'
const APP='7824558297497014'
const SELLER='3886213261'
const SECRET='MERCADOPAGOTESTWEBHOOKSECRET'
const response=(http,status)=>({http,status})
export function diagnoseOrderNotice({query,headers,body,secret,now=Date.now(),expectedId=ID}){
 if(typeof secret!=='string'||secret.length<16||secret.length>512||/\s/.test(secret))return 'secret_config'
 const id=query?.['data.id'], type=query?.type
 const signature=headers?.['x-signature'], requestId=headers?.['x-request-id']
 if(typeof id!=='string'||id.toUpperCase()!==expectedId)return 'query_order_id'
 if(type!==undefined&&type!=='order')return 'query_event_type'
 if(typeof signature!=='string'||signature.length>256)return 'signature_missing_or_invalid'
 if(typeof requestId!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(requestId))return 'request_id_missing_or_invalid'
 const parts=Object.create(null)
 for(const segment of signature.split(',')){
  const m=/^\s*(ts|v1)=([A-Za-z0-9]+)\s*$/.exec(segment)
  if(!m||Object.hasOwn(parts,m[1]))return 'signature_format'
  parts[m[1]]=m[2]
 }
 if(!/^\d{10}(?:\d{3})?$/.test(parts.ts||'')||!/^[a-f0-9]{64}$/i.test(parts.v1||''))return 'signature_fields'
 const ms=Number(parts.ts)*(parts.ts.length===10?1000:1)
 if(!Number.isSafeInteger(ms)||!Number.isSafeInteger(now)||Math.abs(ms-now)>300000)return 'timestamp_window'
 const expected=createHmac('sha256',secret).update('id:'+id.toLowerCase()+';request-id:'+requestId+';ts:'+parts.ts+';').digest()
 if(!timingSafeEqual(expected,Buffer.from(parts.v1,'hex')))return 'signature_mismatch'
 // Body fields are filters, not authenticated payment facts. The order ID is signed.
 if(body?.type!=='order')return 'body_event_type'
 if(body.live_mode!==false)return 'body_test_mode'
 if(typeof body.data?.id!=='string'||body.data.id.toUpperCase()!==expectedId)return 'body_order_id'
 if(String(body.application_id)!==APP)return 'body_application'
 if(String(body.user_id)!==SELLER)return 'body_seller'
 if(typeof body.action!=='string'||!/^order\.[a-z_]{1,40}$/.test(body.action))return 'body_action'
 return 'verified'
}
export function verifyOrderNotice(input){return diagnoseOrderNotice(input)==='verified'}
export async function receiveOrderNotice({env=process.env,query,headers,body,now=Date.now(),lookup=lookupExisting,persist=persistVerifiedQaPayment,resolveSecond=readSecondBinding,lookupSecond=lookupSecondPayment,persistSecond=persistSecondPayment}={}){
 if(!qaEnabled(env))return response(404,'disabled')
 const secret=env[SECRET]
 if(typeof secret!=='string'||secret.length<16||secret.length>512||/\s/.test(secret))return response(503,'webhook_secret_not_configured')
 const rawId=query?.['data.id'],signedId=typeof rawId==='string'?rawId.toUpperCase():''
 // Authenticate the signed identifier before any lookup, even for an unknown order.
 if(!/^ORDTST[A-Z0-9]{10,50}$/.test(signedId))return {...response(401,'invalid_notification'),reason:'query_order_id'}
 const reason=diagnoseOrderNotice({query,headers,body,secret,now,expectedId:signedId})
 if(reason!=='verified')return {...response(401,'invalid_notification'),reason}
 // A valid signature does not authorize arbitrary orders. The second must be pre-bound in Neon.
 let binding=null,result
 try{
 if(signedId!==ID){binding=await resolveSecond(env);if(!binding||binding.orderId!==signedId)return {...response(401,'invalid_notification'),reason:'unbound_order_id'}}
 result=binding?await lookupSecond(env,binding):await lookup(env)
 }catch{return response(503,'provider_lookup_failed')}
 if(result?.status==='test_payment_confirmed'&&result.sandboxOrderVerified===true&&result.orderId===signedId&&result.amountCLP===4990){
 try{
 const stored=binding?await persistSecond(result,env):await persist(result,env)
 if(typeof stored?.inserted!=='boolean')return response(503,'ledger_unverified')
 return response(200,stored.inserted?'test_payment_recorded':'test_payment_already_recorded')
 }catch{return response(503,'qa_ledger_write_failed')}
 }
 if(result?.sandboxOrderVerified===true&&result.orderId===signedId&&result.amountCLP===4990&&['test_order_ready','not_open'].includes(result.status))return response(200,'test_order_not_confirmed')
 return response(503,'provider_lookup_unverified')
}
export function registerMercadoPagoOrderWebhook(app,jsonParser){
 const path='/api/qa/mercadopago/webhook'
 app.get(path,(_req,res)=>{
  res.set('Cache-Control','no-store')
  if(!qaEnabled())return res.status(404).end()
  const secret=process.env[SECRET]
  return res.json({status:'qa_webhook_receiver',secretConfigured:typeof secret==='string'&&secret.length>=16&&secret.length<=512&&!/\s/.test(secret),ledgerConfigured:ledgerConfigured(),sandboxOnly:true})
 })
 app.post(path,jsonParser,async(req,res)=>{
  res.set('Cache-Control','no-store')
  const result=await receiveOrderNotice({query:req.query,headers:req.headers,body:req.body})
  // No raw notification, URL, credentials, card or buyer data in logs.
  console.info('MP_ORDER_WEBHOOK_QA '+JSON.stringify(result))
  return res.status(result.http).json({status:result.status,sandboxOnly:true})
 },(_err,_req,res,_next)=>res.status(400).json({status:'invalid_json',sandboxOnly:true}))
}
