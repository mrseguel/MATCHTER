import test from 'node:test'
import assert from 'node:assert/strict'
import {DEMO_NOTARY_FEE,contractSnapshot,validateContractAction,readContractDemo,changeContractDemo} from './projectContractDemo.js'
const client={id:'c',role:'Cliente'},provider={id:'p',role:'Empresa'},other={id:'x',role:'Cliente'},id='match'
const agreement={version:2,data:{title:'Terraza',scope:'Construcción de terraza según especificaciones',start:'2027-02-01',end:'2027-02-20',stages:[['A','2027-02-02',100],['B','2027-02-10',200],['C','2027-02-20',300]]},clientConfirmedAt:'now',providerConfirmedAt:'now'}
const choose=(mode='simple',expectedRevision=0,payer='provider')=>({action:'choose',agreementVersion:2,expectedRevision,mode,...(mode==='notary'?{payer}:{})})
const acceptNotary=c=>({action:'acceptNotary',agreementVersion:2,expectedRevision:c.revision,digest:c.digest})
const confirm=c=>({action:'confirm',agreementVersion:2,expectedRevision:c.revision,digest:c.digest,accepted:true,identityDemo:true,identityChecks:{front:true,back:true,selfie:true}})
function fake(){
 const rows=[],a=structuredClone(agreement),interest=new Set()
 async function query(sql,p=[]){
  if(['BEGIN','COMMIT','ROLLBACK'].includes(sql))return {rows:[]}
  if(sql.startsWith('SELECT id,sender_profile_id'))return {rows:p[0]===id&&['c','p'].includes(p[1])?[{id,senderId:'c',recipientId:'p',providerRole:'Empresa'}]:[]}
  if(sql.startsWith('SELECT version,data'))return {rows:[a]}
  if(sql.startsWith('SELECT request_id FROM matchter.project_premium_interest_demos'))return {rows:interest.has(p.join(':'))?[{request_id:p[0]}]:[]}
  if(sql.startsWith('INSERT INTO matchter.project_premium_interest_demos')){interest.add(p.join(':'));return {rows:[]}}
  if(sql.startsWith('SELECT revision,agreement_version'))return {rows:rows.length?[structuredClone(rows.at(-1))]:[]}
  if(sql.startsWith('INSERT INTO matchter.project_contract_demos')){const r={agreementVersion:p[1],revision:p[2],mode:p[3],terms:JSON.parse(p[4]),digest:p[5],createdAt:'now',clientSignedAt:null,providerSignedAt:null,notaryAcceptedAt:null,notaryDemoPaidAt:null,notaryDemoFee:null,notaryDemoAuthorizedAt:null};rows.push(r);return {rows:[structuredClone(r)]}}
  if(sql.startsWith('UPDATE matchter.project_contract_demos')){const r=rows.at(-1);if(sql.includes('SET service_fee_demo_paid_at')){r.serviceFeePaidAt=p[3]||'confirmed'}else if(sql.includes('SET provider_fee_demo_mode')){r.providerFeeMode=p[3];r.providerFeePaidAt=p[3]==='upfront'?'confirmed':null}else if(sql.includes('SET notary_demo_paid_at')){r.notaryDemoPaidAt='confirmed';r.notaryDemoFee=p[3]}else r[sql.includes('SET notary_demo_authorized_at')?'notaryDemoAuthorizedAt':sql.includes('SET notary_accepted_at')?'notaryAcceptedAt':sql.includes('SET client_signed_at')?'clientSignedAt':'providerSignedAt']='confirmed';return {rows:[structuredClone(r)]}}
  throw Error(sql)
 }
 return {rows,a,query,async connect(){return {query,release(){}}}}
}
test('draft uses exact approved dates, milestones and amount and hashes its version and mode',()=>{
 const a=contractSnapshot(id,agreement,'simple',1)
 assert.match(a.terms.clauses[3][1],/01-02-2027.*20-02-2027/)
 assert.match(a.terms.clauses[2][1],/\$600 CLP/)
 assert.throws(()=>contractSnapshot(id,agreement,'none',1),{status:400})
 assert.equal(a.digest,contractSnapshot(id,agreement,'simple',1).digest)
 assert.notEqual(a.digest,contractSnapshot(id,agreement,'notary',1,{payer:'client',proposedBy:'client'}).digest)
 assert.notEqual(a.digest,contractSnapshot(id,agreement,'simple',2).digest)
})
test('strict test-only actions require explicit acceptance and digest',()=>{
 assert.doesNotThrow(()=>validateContractAction(choose()))
 assert.throws(()=>validateContractAction({...choose('notary'),payer:undefined}),{status:400})
 assert.throws(()=>validateContractAction({...choose('notary'),payer:'both'}),{status:400})
 assert.throws(()=>validateContractAction({...choose(),payer:'client'}),{status:400})
 const good=confirm({revision:1,digest:'a'.repeat(64)})
 assert.doesNotThrow(()=>validateContractAction(good))
 for(const b of [{...good,accepted:false},{...good,identityDemo:false},{...good,identityChecks:{front:true,back:true,selfie:false}},{...good,identityChecks:undefined},{...good,actorId:'p'},{...good,digest:'bad'},{...choose(),mode:'real'},{...choose(),mode:'none'}])assert.throws(()=>validateContractAction(b),{status:400})
})
test('only accepted participants can choose and confirm the same immutable demo contract',async()=>{
 const db=fake()
 assert.equal((await readContractDemo(db,client,id)).contract,null)
 await assert.rejects(readContractDemo(db,other,id),{status:404})
 db.a.providerConfirmedAt=null
 await assert.rejects(changeContractDemo(db,client,id,choose()),{status:409})
 db.a.providerConfirmedAt='now'
 await assert.rejects(changeContractDemo(db,client,id,choose('none')),{status:400})
 assert.equal(db.rows.length,0)
 const first=(await changeContractDemo(db,client,id,choose())).contract
 const second=(await changeContractDemo(db,provider,id,choose('notary',1))).contract
 assert.equal(second.revision,2)
 await assert.rejects(changeContractDemo(db,client,id,confirm(first)),{status:409})
 await assert.rejects(changeContractDemo(db,other,id,confirm(second)),{status:404})
 await assert.rejects(changeContractDemo(db,client,id,{...confirm(second),digest:'f'.repeat(64)}),{status:409})
 await assert.rejects(changeContractDemo(db,provider,id,acceptNotary(second)),{status:403})
 await assert.rejects(changeContractDemo(db,client,id,confirm(second)),{status:409})
 await assert.rejects(changeContractDemo(db,client,id,{...acceptNotary(second),digest:'e'.repeat(64)}),{status:409})
 const accepted=(await changeContractDemo(db,client,id,acceptNotary(second))).contract
 assert.ok(accepted.notaryAcceptedAt)
 assert.equal(accepted.terms.notaryArrangement.payer,'provider')
 const signed=(await changeContractDemo(db,client,id,confirm(second))).contract
 assert.ok(signed.confirmed.client);assert.equal(signed.confirmed.provider,null)
 await assert.rejects(changeContractDemo(db,provider,id,choose('simple',2)),{status:409})
 const both=(await changeContractDemo(db,provider,id,confirm(second))).contract
 assert.ok(both.confirmed.client&&both.confirmed.provider)
 assert.deepEqual((await readContractDemo(db,client,id)).contract,both)
 assert.deepEqual((await changeContractDemo(db,provider,id,confirm(second))).contract,both)
 assert.equal(db.rows.length,2)
})

test('changing payer resets approval; declining notary permits free written contract',async()=>{
 const db=fake()
 const a=(await changeContractDemo(db,client,id,choose('notary',0,'client'))).contract
 await changeContractDemo(db,provider,id,acceptNotary(a))
 const b=(await changeContractDemo(db,provider,id,choose('notary',1,'provider'))).contract
 assert.equal(b.notaryAcceptedAt,null)
 assert.equal(b.terms.notaryArrangement.proposedBy,'provider')
 await assert.rejects(changeContractDemo(db,client,id,acceptNotary(a)),{status:409})
 const simple=(await changeContractDemo(db,client,id,choose('simple',2))).contract
 assert.equal(simple.mode,'simple');assert.equal(simple.terms.notaryArrangement,undefined)
 assert.ok((await changeContractDemo(db,client,id,confirm(simple))).contract.confirmed.client)
})

test('notary simulation requires both signatures, agreed payer, exact demo amount and paid status',async()=>{
 const db=fake()
 const c=(await changeContractDemo(db,client,id,choose('notary',0,'provider'))).contract
 const pay={...acceptNotary(c),action:'payNotaryDemo',accepted:true,demoAmount:DEMO_NOTARY_FEE}
 const auth={...acceptNotary(c),action:'authorizeNotaryDemo',accepted:true}
 await assert.rejects(changeContractDemo(db,provider,id,pay),{status:409})
 await changeContractDemo(db,provider,id,acceptNotary(c))
 await changeContractDemo(db,client,id,confirm(c))
 await assert.rejects(changeContractDemo(db,provider,id,pay),{status:409})
 await changeContractDemo(db,provider,id,confirm(c))
 await assert.rejects(changeContractDemo(db,client,id,pay),{status:409})
 await assert.rejects(changeContractDemo(db,provider,id,{...pay,demoAmount:1}),{status:400})
 await assert.rejects(changeContractDemo(db,client,id,auth),{status:409})
 const servicePay={...acceptNotary(c),action:'payServiceFeeDemo',accepted:true,demoAmount:9990}
 await assert.rejects(changeContractDemo(db,provider,id,pay),{status:409})
 await assert.rejects(changeContractDemo(db,provider,id,servicePay),{status:403})
 await assert.rejects(changeContractDemo(db,client,id,{...servicePay,demoAmount:2990}),{status:409})
 const feePaid=(await changeContractDemo(db,client,id,servicePay)).contract
 assert.ok(feePaid.serviceFeePaidAt)
 assert.deepEqual(await changeContractDemo(db,client,id,servicePay),{agreementVersion:2,contract:feePaid})
 await assert.rejects(changeContractDemo(db,provider,id,pay),{status:409})
 const providerPay={...servicePay,action:'payProviderFeeDemo'}
 await assert.rejects(changeContractDemo(db,client,id,providerPay),{status:403})
 await assert.rejects(changeContractDemo(db,provider,id,{...providerPay,demoAmount:1}),{status:409})
 await assert.rejects(changeContractDemo(db,provider,id,{...acceptNotary(c),action:'deferProviderFeeDemo',accepted:true}),{status:409})
 const ownPaid=(await changeContractDemo(db,provider,id,providerPay)).contract
 assert.equal(ownPaid.providerFeeMode,'upfront');assert.ok(ownPaid.providerFeePaidAt)
 assert.deepEqual((await changeContractDemo(db,provider,id,providerPay)).contract,ownPaid)
 const paid=(await changeContractDemo(db,provider,id,pay)).contract
 assert.equal(paid.notaryDemo.paidAmount,DEMO_NOTARY_FEE)
 assert.ok(paid.notaryDemo.paidAt);assert.equal(paid.notaryDemo.authorizedAt,null)
 assert.deepEqual((await changeContractDemo(db,provider,id,pay)).contract,paid)
 const complete=(await changeContractDemo(db,client,id,auth)).contract
 assert.ok(complete.notaryDemo.authorizedAt)
 assert.deepEqual((await changeContractDemo(db,provider,id,auth)).contract,complete)
 assert.deepEqual((await readContractDemo(db,provider,id)).contract,complete)
})

test('unsigned unilateral draft upgrades only by explicit new revision and cannot be signed stale',async()=>{
 const db=fake(),old=contractSnapshot(id,agreement,'simple',1,undefined,{version:1,amount:9990})
 db.rows.push({agreementVersion:2,revision:1,mode:'simple',...old,clientSignedAt:null,providerSignedAt:null})
 const preview=await readContractDemo(db,client,id)
 assert.equal(preview.feeUpgradeRequired,true);assert.equal(preview.serviceFee.version,2)
 await assert.rejects(changeContractDemo(db,client,id,confirm(preview.contract)),{status:409})
 const newDoc=(await changeContractDemo(db,client,id,choose('simple',1))).contract
 assert.equal(newDoc.revision,2);assert.equal(newDoc.terms.serviceFee.version,2)
 assert.equal(db.rows[0].terms.serviceFee.version,1)
})
test('provider authorizes deferred deduction once after both signatures, never the client',async()=>{
 const db=fake();db.a.data.stages=[['Trabajo','2027-02-20',100000]]
 const c=(await changeContractDemo(db,client,id,choose())).contract
 const defer={...acceptNotary(c),action:'deferProviderFeeDemo',accepted:true}
 await assert.rejects(changeContractDemo(db,provider,id,defer),{status:409})
 await changeContractDemo(db,client,id,confirm(c));await changeContractDemo(db,provider,id,confirm(c))
 await assert.rejects(changeContractDemo(db,client,id,defer),{status:403})
 const saved=(await changeContractDemo(db,provider,id,defer)).contract
 assert.equal(saved.providerFeeMode,'deferred');assert.equal(saved.providerFeePaidAt,null)
 assert.deepEqual((await changeContractDemo(db,provider,id,defer)).contract,saved)
 await assert.rejects(changeContractDemo(db,provider,id,{...defer,action:'payProviderFeeDemo',demoAmount:9990}),{status:409})
})

const v3={modalityV3Enabled:true},basic={action:'selectBasicDemo',agreementVersion:2,expectedRevision:0};
test('v3 Basic is client-selected, payment precedes both signatures, receipt is carried through notary revision',async()=>{
 const db=fake(),a=await readContractDemo(db,client,id,v3);assert.equal(a.serviceFee.amount,4990);assert.equal(a.contract,null);assert.equal(a.modalityV3,true);
 await assert.rejects(changeContractDemo(db,provider,id,basic,v3),{status:403});
 await assert.rejects(changeContractDemo(db,client,id,choose(),v3),{status:409});
 await assert.rejects(changeContractDemo(db,other,id,basic,v3),{status:404});
 const interest={...basic,action:'registerPremiumInterest'};assert.equal((await changeContractDemo(db,client,id,interest,v3)).premiumInterestRecorded,true);assert.equal(db.rows.length,0);
 await assert.rejects(changeContractDemo(db,provider,id,interest,v3),{status:403});
 const selected=(await changeContractDemo(db,client,id,basic,v3)).contract;assert.equal(selected.terms.clauses,undefined);assert.equal(selected.terms.serviceFee.version,3);assert.equal((await readContractDemo(db,provider,id,v3)).contract.terms.clauses,undefined);
 await assert.rejects(changeContractDemo(db,client,id,confirm(selected),v3),{status:409});
 await assert.rejects(changeContractDemo(db,provider,id,confirm(selected),v3),{status:409});
 const pay={...acceptNotary(selected),action:'payServiceFeeDemo',accepted:true,demoAmount:4990};
 await assert.rejects(changeContractDemo(db,provider,id,pay,v3),{status:403});
 await assert.rejects(changeContractDemo(db,client,id,{...pay,demoAmount:1},v3),{status:409});
 const paid=(await changeContractDemo(db,client,id,pay,v3)).contract;assert.ok(paid.serviceFeePaidAt);assert.ok(paid.terms.clauses);assert.equal(paid.confirmed.client,null);
 assert.deepEqual((await changeContractDemo(db,client,id,pay,v3)).contract,paid);
 const notary=(await changeContractDemo(db,client,id,choose('notary',1,'client'),v3)).contract;assert.equal(notary.serviceFeePaidAt,paid.serviceFeePaidAt);assert.equal(notary.terms.serviceFee.amount,4990);assert.equal(notary.terms.serviceFee.providerFee,0);
 await changeContractDemo(db,provider,id,acceptNotary(notary),v3);
 await changeContractDemo(db,client,id,confirm(notary),v3);
 const signed=(await changeContractDemo(db,provider,id,confirm(notary),v3)).contract;assert.ok(signed.confirmed.client&&signed.confirmed.provider);assert.equal(signed.serviceFeePaidAt,paid.serviceFeePaidAt);
 await assert.rejects(changeContractDemo(db,provider,id,{...acceptNotary(signed),action:'payProviderFeeDemo',accepted:true,demoAmount:4990},v3),{status:409});
});
test('feature flag disabled preserves historical path and rejects new Basic action',async()=>{const db=fake();await assert.rejects(changeContractDemo(db,client,id,basic),{status:403});const legacy=(await changeContractDemo(db,client,id,choose())).contract;assert.equal(legacy.terms.serviceFee.version,2);assert.equal((await readContractDemo(db,client,id,v3)).serviceFee.version,2);});
