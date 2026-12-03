import test from 'node:test'
import {activateUrgentWithDependencies,submitInitialWithDependencies} from './t11UrgentProtection.js'
const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const actor={"id":"00000000-0000-4000-8000-000000000003","role":"Cliente"},peer={"id":"00000000-0000-4000-8000-000000000004","role":"Empresa"},body={"requestId":"00000000-0000-4000-8000-000000000001","operationId":"00000000-0000-4000-8000-000000000002"},caseId="00000000-0000-4000-8000-000000000005",declaration={"requestId":"00000000-0000-4000-8000-000000000001","caseId":"00000000-0000-4000-8000-000000000005","reason":"quality","facts":"Versión de prueba","desiredSolution":"Evaluar trabajos ejecutados","attested":true};
const lockPair=async(q,a)=>({ownAccount:uid(a.id===actor.id?6:7),peerAccount:uid(a.id===actor.id?7:6),peerProfileId:a.id===actor.id?peer.id:actor.id});
const active=async()=>({stagesAvailable:true,complete:false});
function mock({existing=false,retry=false,pause=null,submitted=[],prior=null,phase='responses',failNotice=false,count=1,wrongCase=false}={}){
 const log=[];return {log,connect:async()=>({query:async(sql,args=[])=>{
 log.push({sql,args});
 if(sql.startsWith('SELECT c.id,c.status'))return {rows:retry?[{id:caseId,status:phase}]:[]};
 if(sql.startsWith('SELECT id,status')&&sql.includes('closed_at'))return {rows:existing?[{id:caseId,status:phase}]:[]};
 if(sql.startsWith('SELECT case_id'))return {rows:pause?[pause]:[]};
 if(sql.startsWith('INSERT INTO matchter.t11_claim_cases'))return {rows:[{id:caseId,status:'responses'}]};
 if(sql.startsWith('SELECT profile_id'))return {rows:submitted.map(profileId=>({profileId}))};
 if(sql.startsWith('SELECT id,status')&&sql.includes('FOR UPDATE'))return {rows:wrongCase?[]:[{id:caseId,status:phase}]};
 if(sql.startsWith('SELECT reason,facts'))return {rows:prior?[prior]:[]};
 if(sql.startsWith('SELECT count(*)'))return {rows:[{submitted:count}]};
 if(failNotice&&sql.startsWith('INSERT INTO matchter.t11_case_notices'))throw Error('notice failed');
 return {rows:[]};
 },release:()=>log.push({sql:'RELEASE'})})};
}
const check=(ok,m)=>{if(!ok)throw Error(m)};
const rejects=async(fn,status)=>{try{await fn()}catch(e){if(status!==undefined)check(e.status===status,'wrong status '+e.status);return}throw Error('expected rejection')};
const writes=(db,table)=>db.log.filter(x=>x.sql.startsWith('INSERT INTO matchter.'+table));
const urgent=(db,extra={})=>activateUrgentWithDependencies({db,actor,body,readWorkflow:active,lockPair,...extra});
const submit=(db,extra={})=>submitInitialWithDependencies({db,actor,body:declaration,lockPair,...extra});
test("urgent opening without form creates case, pause, block and both notices",async()=>{const db=mock(),r=await urgent(db);check(r.communicationRestricted&&r.trackingPaused&&r.noticesQueued&&r.initialStatements.ownPending&&r.initialStatements.peerPending,'invalid result');check(writes(db,'t11_claim_cases').length===1&&writes(db,'t11_project_pauses').length===1&&writes(db,'t11_account_blocks').length===1&&!writes(db,'t11_claim_declarations').length,'incorrect writes');check(writes(db,'t11_case_notices')[0].args.includes(actor.id)&&writes(db,'t11_case_notices')[0].args.includes(peer.id),'not both notified');check(db.log.at(-2).sql==='COMMIT','no commit')})
test("existing case reused, prior declarations preserved",async()=>{const db=mock({existing:true,pause:{caseId},submitted:[peer.id],phase:'evidence'});const r=await urgent(db);check(r.existingCase&&r.status==='evidence'&&!r.initialStatements.peerPending&&r.initialStatements.ownPending&&!writes(db,'t11_claim_cases').length,'existing case reset')})
test("same operation is idempotent without asserting current block state",async()=>{const db=mock({retry:true,phase:'closed'});const r=await urgent(db);check(r.replayed&&r.refreshRequired&&!r.communicationRestricted&&!writes(db,'t11_account_blocks').length,'retry reactivated')})
test("nonactive project does not create a controversy",async()=>{const db=mock();await rejects(()=>urgent(db,{readWorkflow:async()=>({stagesAvailable:false,complete:false})}),409);check(!writes(db,'t11_claim_cases').length,'invalid case')})
test("notice queue failure rolls back urgent transaction",async()=>{const db=mock({failNotice:true});await rejects(()=>urgent(db));check(db.log.some(x=>x.sql==='ROLLBACK')&&!db.log.some(x=>x.sql==='COMMIT'),'partial protection committed')})
test("urgent input cannot forge other account or charge",async()=>{await rejects(()=>urgent(mock(),{body:{...body,peerAccount:uid(7),payment:true}}),400)})
test("counterparty can provide first version independently",async()=>{const db=mock(),r=await submit(db,{actor:peer});check(r.status==='responses'&&!r.bothSubmitted&&writes(db,'t11_claim_declarations')[0].args[1]===peer.id,'first declaration rejected')})
test("second declaration advances only to evidence",async()=>{const db=mock({count:2}),r=await submit(db);check(r.bothSubmitted&&r.status==='evidence'&&db.log.some(x=>x.sql.startsWith('UPDATE matchter.t11_claim_cases')),'bad transition')})
test("identical declaration retry cannot duplicate",async()=>{const db=mock({prior:declaration}),r=await submit(db);check(r.replayed&&!writes(db,'t11_claim_declarations').length,'duplicate declaration')})
test("changed original rejected",async()=>{await rejects(()=>submit(mock({prior:declaration}),{body:{...declaration,facts:'Alteración'}}),409)})
test("wrong project case rejected",async()=>{await rejects(()=>submit(mock({wrongCase:true})),404)})
test("no premature findings or economic settlement",async()=>{const db=mock({count:2});await submit(db);check(db.log.every(x=>!/(UPDATE|INSERT INTO) matchter\.(project_contract|project_stage|project_direct_stage|wallet)/.test(x.sql)),'economic mutation')})
