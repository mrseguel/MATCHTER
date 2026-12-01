import express from 'express'
import {AuthError} from './identityAccounts.js'
// Isolated authenticated checkout route. Never accepts owner, amount, redirect or status.
export function createSandboxCheckoutService({mode,attempts,worker}={}){
 if(mode!=='isolated_test'||!attempts?.reserve||!attempts?.ownerForDispatch||!worker?.dispatch)throw Error('Isolated checkout required')
 return Object.freeze({
  async start(header,body){
   const a=await attempts.reserve(header,body)
   const query={role:body.role,attemptId:a.id}
   if(a.state!=='reserved')return {attempt:await attempts.read(header,query),checkoutUrl:null,environment:'sandbox',realPayment:false}
   const owner=await attempts.ownerForDispatch(header,query)
   const dispatched=await worker.dispatch(a.id,owner)
   if(dispatched?.attemptId!==a.id||dispatched.provider!==a.provider||dispatched.environment!=='sandbox'||dispatched.realPayment!==false||typeof dispatched.checkoutUrl!=='string')throw Error('Unverified checkout')
   return {...dispatched,attempt:await attempts.read(header,query)}
  },
  read:(header,query)=>attempts.read(header,query)
 })
}
export function createSandboxCheckoutRouter({mode,origin,service}={}){
 if(mode!=='isolated_test'||typeof origin!=='string'||new URL(origin).origin!==origin||new URL(origin).protocol!=='https:'||!new URL(origin).hostname.endsWith('.invalid')||!service?.start||!service?.read)throw Error('Isolated checkout router required')
 const router=express.Router(),host=new URL(origin).host
 router.use((req,res,next)=>{res.set('Cache-Control','no-store').set('Referrer-Policy','no-referrer');if(req.get('host')!==host||req.method==='POST'&&req.get('origin')!==origin)return res.status(403).json({message:'Acceso no autorizado'});next()})
 const handle=fn=>async(req,res)=>{try{return res.json(await fn(req))}catch(e){return res.status(e instanceof AuthError?e.status:503).json({message:e instanceof AuthError?e.message:'No se pudo confirmar el intento; consulta su estado antes de volver a pagar.'})}}
 router.post('/start',express.json({limit:'8kb'}),handle(req=>service.start(req.get('authorization'),req.body)))
 router.get('/status',handle(req=>service.read(req.get('authorization'),req.query)))
 router.use((_req,res)=>res.status(404).json({message:'No disponible'}))
 return router
}
