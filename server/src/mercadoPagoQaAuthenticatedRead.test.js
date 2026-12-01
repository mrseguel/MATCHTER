import assert from 'node:assert/strict'
import {generateKeyPair,SignJWT} from 'jose'
import {createIdentityVerifier} from './identityAccounts.js'
import {createMpQaAuthenticatedReadService} from './mercadoPagoQaAuthenticatedRead.js'
export async function verifyMpQaAuthenticatedReads(projection,env){
 const issuer='https://payment-qa.invalid',audience='matchter-mp-qa'
 const {publicKey,privateKey}=await generateKeyPair('EdDSA')
 const wrong=await generateKeyPair('EdDSA')
 const verifier=createIdentityVerifier({issuer,audience,jwksUrl:issuer+'/.well-known/jwks.json',algorithms:['EdDSA']},async()=>publicKey)
 // Ephemeral signed JWTs only; no real login provider or persistent private keys.
 const token=async(subject,{key=privateKey,iss=issuer,aud=audience,expired=false,emailVerified=true}={})=>'Bearer '+await new SignJWT({emailVerified}).setProtectedHeader({alg:'EdDSA'}).setIssuer(iss).setAudience(aud).setSubject(subject).setIssuedAt(expired?Math.floor(Date.now()/1000)-120:undefined).setExpirationTime(expired?Math.floor(Date.now()/1000)-60:'5m').sign(key)
 const svc=createMpQaAuthenticatedReadService({env,verifyIdentity:verifier,readProjection:async()=>projection})
 const client=await token('mp-qa-v1-client'),provider=await token('mp-qa-v1-provider')
 const c=await svc.read(client,'wallet',{role:'Cliente'}),p=await svc.read(provider,'wallet',{role:'Profesional'})
 assert.equal(c.movements.length,1);assert.equal(c.movements[0].status,'recorded_demo')
 const providerPaid=projection.state.provider_fee_status==='verified_test'
 assert.equal(p.movements.length,1);assert.equal(p.movements[0].status,providerPaid?'recorded_demo':'pending_demo')
 const m=c.movements[0],r=await svc.read(client,'receipt',{role:'Cliente',movementId:m.id})
 assert.equal(r.movement.amountCLP,4990);assert.equal(r.realPayment,false)
 if(providerPaid){const own=await svc.read(provider,'receipt',{role:'Profesional',movementId:m.id});assert.notEqual(own.reference,r.reference);assert.equal(own.role,'Profesional')}else await assert.rejects(svc.read(provider,'receipt',{role:'Profesional',movementId:m.id}),e=>e.status===404)
 await assert.rejects(svc.read(provider,'receipt',{role:'Cliente',movementId:m.id}),e=>e.status===403)
 await assert.rejects(svc.read(client,'wallet',{role:'Profesional'}),e=>e.status===403)
 const scope={role:'Cliente',requestId:m.requestId,agreementVersion:1,contractRevision:1,digest:'a'.repeat(64)}
 const w=await svc.read(client,'workflow',scope)
 assert.equal(w.events.filter(e=>e.id==='workflow:c:1:1:service-fee').length,1);assert.equal(w.stagesAvailable,false)
 await assert.rejects(svc.read(client,'workflow',{...scope,contractRevision:2}),e=>e.status===403)
 await assert.rejects(svc.read(client,'workflow',{...scope,digest:'b'.repeat(64)}),e=>e.status===403)
 await assert.rejects(svc.read(client,'workflow',{...scope,requestId:'00000000-0000-4000-8000-000000000000'}),e=>e.status===403)
 await assert.rejects(svc.read(await token('outsider'),'wallet',{role:'Cliente'}),e=>e.status===403)
 for(const header of ['',await token('mp-qa-v1-client',{key:wrong.privateKey}),await token('mp-qa-v1-client',{expired:true}),await token('mp-qa-v1-client',{iss:'https://other.invalid'}),await token('mp-qa-v1-client',{aud:'other'}),await token('mp-qa-v1-client',{emailVerified:false})])await assert.rejects(svc.read(header,'wallet',{role:'Cliente'}),e=>[401,403].includes(e.status))
 assert.throws(()=>createMpQaAuthenticatedReadService({env:{...env,VERCEL_ENV:'production'},verifyIdentity:verifier}))
 return {signedSessions:2,receiptOwnership:true,contractRevisionBound:true,invalidCredentialsRejected:true,stagesAvailable:false}
}
