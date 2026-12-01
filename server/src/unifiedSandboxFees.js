// Shared read-only financial evidence model. No provider calls, custody or real money.
const SIDES=['client','provider']
const PROVIDERS=['khipu','mercadopago']
const validString=(s,max=128)=>typeof s==='string'&&s.length>0&&s.length<=max&&/^[A-Za-z0-9_.:-]+$/.test(s)
const validAmount=n=>Number.isSafeInteger(n)&&n>0
const validDate=d=>typeof d==='string'&&Number.isFinite(Date.parse(d))
const key=(e)=>JSON.stringify([e.provider,e.environment,e.merchantId,e.resourceId])
const fail=()=>{throw Error('Invalid isolated financial evidence')}
export function makeSandboxFeeScope({contractId,agreementVersion,contractRevision,digest,amountCLP,owners}={}){
 if(!validString(contractId)||!Number.isSafeInteger(agreementVersion)||agreementVersion<1||!Number.isSafeInteger(contractRevision)||contractRevision<1||typeof digest!=='string'||!/^[a-f0-9]{64}$/.test(digest)||!validAmount(amountCLP)||!owners||!SIDES.every(s=>validString(owners[s]))||owners.client===owners.provider)fail()
 return Object.freeze({contractId,agreementVersion,contractRevision,digest,amountCLP,owners:Object.freeze({client:owners.client,provider:owners.provider})})
}
export function evaluateSandboxFees(scope,observations,{mode}={}){
 if(mode!=='isolated_test'||!Array.isArray(observations)||observations.length>64)fail()
 scope=makeSandboxFeeScope(scope)
 const relevant=observations.map(e=>{
 if(!e||!SIDES.includes(e.side)||!PROVIDERS.includes(e.provider)||!validString(e.merchantId)||!validString(e.resourceId)||!validString(e.reference)||!['pending','declined','verified_test','review'].includes(e.status)||e.environment!=='sandbox'||e.realPayment!==false||e.currency!=='CLP'||e.contractId!==scope.contractId||e.ownerId!==scope.owners[e.side]||e.agreementVersion!==scope.agreementVersion||e.contractRevision!==scope.contractRevision||e.digest!==scope.digest||!validAmount(e.amountCLP)||typeof e.bound!=='boolean'||typeof e.notified!=='boolean')fail()
 if(e.provider==='khipu'&&!/^[a-z0-9]{12}$/i.test(e.resourceId)||e.provider==='mercadopago'&&!/^ORDTST[A-Z0-9]{10,50}$/.test(e.resourceId))fail()
 return e
 })
 const collisions=new Set()
 const resources=new Map()
 for(const e of relevant){const k=key(e),previous=resources.get(k);if(previous&&(previous.side!==e.side||previous.reference!==e.reference)){collisions.add(previous.side);collisions.add(e.side)}else resources.set(k,e)}
 const result={}
 for(const side of SIDES){
 const rows=relevant.filter(e=>e.side===side)
 const pending={status:'pending',paidAt:null,provider:null}
 if(collisions.has(side)||rows.some(e=>e.status==='review'||e.amountCLP!==scope.amountCLP)){result[side]={...pending,status:'review'};continue}
 const unique=new Map();let conflict=false
 for(const e of rows){
 const k=key(e),prior=unique.get(k)
 if(prior&&JSON.stringify([prior.reference,prior.status,prior.bound,prior.notified,prior.observedAt])!==JSON.stringify([e.reference,e.status,e.bound,e.notified,e.observedAt]))conflict=true
 else unique.set(k,e)
 }
 // One active obligation, regardless of selected provider. Never count two competing attempts.
 if(conflict||unique.size>1){result[side]={...pending,status:'review'};continue}
 const e=unique.values().next().value
 if(e?.status==='verified_test'&&e.bound===true&&e.notified===true&&validDate(e.observedAt)){
 result[side]={status:'verified_test',paidAt:new Date(e.observedAt).toISOString(),provider:e.provider}
 }else result[side]=pending
 }
 const both=result.client.status==='verified_test'&&result.provider.status==='verified_test'
 return {client:result.client,provider:result.provider,bothFeesVerified:both,realPayment:false,financialCustody:false,stageProgressChanged:false,contractFormalizedByPayment:false}
}
