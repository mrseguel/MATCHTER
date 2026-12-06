import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSwipeService} from './swipeService.js'
const owner='11111111-1111-4111-8111-111111111111',recipient='22222222-2222-4222-8222-222222222222',other='33333333-3333-4333-8333-333333333333',req='44444444-4444-4444-8444-444444444444',project='55555555-5555-4555-8555-555555555555',wrong='66666666-6666-4666-8666-666666666666'
function fixture(role='Profesional'){
 const actors={client:{id:owner,accountId:'A',role:'Cliente'},provider:{id:recipient,accountId:'B',role},other:{id:other,accountId:'C',role}};let status='pending',changed=false,published=true,initiator=owner;
 const db={query:async(sql,p)=>{
  if(sql.startsWith('SELECT p.id,p.account_id'))return {rows:[actors[p[1]]].filter(Boolean)}
  if(sql.includes('LEFT JOIN LATERAL')&&sql.includes('incomingRequestId')){
   assert.match(sql,/r.sender_profile_id=p.owner_profile_id AND r.recipient_profile_id=\$1/);assert.match(sql,/COALESCE\(r.initiated_by_profile_id,r.sender_profile_id\)=p.owner_profile_id/);assert.match(sql,/r.status='pending'/);assert.match(sql,/r.details->>'publicProjectId'=p.id::text/);
   return {rows:published?[{id:project,incomingRequestId:p[0]===recipient&&status==='pending'&&initiator===owner?req:null,incomingRequestChanged:changed}]:[]};
  }
  if(sql.startsWith('UPDATE matchter.swipe_requests')){
   if(p.length===6){assert.match(sql,/r.status='pending'/);assert.match(sql,/p.published=true/);assert.match(sql,/r.details->>'publicProjectId'=p.id::text/);assert.match(sql,/r.details - 'publicProjectId' - 'category'/);assert.match(sql,/r.recipient_profile_id=\$2/);assert.equal(p[5],role)}
   const allowed=status==='pending'&&p[0]===req&&p[1]===recipient&&initiator===owner&&(p.length===3||p[3]===project&&published&&!changed)
   if(!allowed)return {rows:[]};status=p[2];return {rows:[{id:req,status}]}
  }
  if(sql.includes('ORDER BY (r.id=$2) DESC')){assert.match(sql,/WHERE \(r.sender_profile_id=\$1 OR r.recipient_profile_id=\$1\)/);assert.equal(p[1],req);return {rows:p[0]===recipient?[{id:req,status}]:[]}}
  throw Error('Unexpected query: '+sql)
 }}
 const service=createSwipeService({db,verifyIdentity:async h=>({issuer:'test',subject:h})});
 return {service,change:()=>{changed=true},close:()=>{published=false},outgoing:()=>{initiator=recipient}};
}
for(const role of ['Maestro o contratista','Profesional','Empresa'])test(role+' sees only their pending invitation and accepts same request once',async()=>{
 const {service:s}=fixture(role);
 assert.equal((await s.projectCards('provider',{role})).projects[0].incomingRequestId,req);
 assert.equal((await s.projectCards('other',{role})).projects[0].incomingRequestId,null);
 await assert.rejects(s.respond('other',{role,requestId:req,decision:'accepted',projectId:project}),e=>e.status===409);
 await assert.rejects(s.respond('provider',{role,requestId:req,decision:'accepted',projectId:wrong}),e=>e.status===409);
 const r=await s.respond('provider',{role,requestId:req,decision:'accepted',projectId:project});assert.equal(r.match.requestId,req);
 await assert.rejects(s.respond('provider',{role,requestId:req,decision:'accepted',projectId:project}),e=>e.status===409);
 assert.equal((await s.projectCards('provider',{role})).projects[0].incomingRequestId,null);
 assert.equal((await s.requests('provider',role,req)).requests[0].status,'accepted');
 assert.equal((await s.requests('other',role,req)).requests.length,0);
});
test('changed publication cannot be silently accepted from Swipe; original request stays available',async()=>{
 const {service:s,change}=fixture();change();assert.equal((await s.projectCards('provider',{role:'Profesional'})).projects[0].incomingRequestChanged,true);
 await assert.rejects(s.respond('provider',{role:'Profesional',requestId:req,decision:'accepted',projectId:project}),e=>e.status===409);
 assert.equal((await s.requests('provider','Profesional',req)).requests[0].status,'pending');
 assert.equal((await s.respond('provider',{role:'Profesional',requestId:req,decision:'accepted'})).match.requestId,req);
});
test('closed project is not discoverable and stale direct acceptance cannot create a match',async()=>{
 const {service:s,close}=fixture();close();assert.equal((await s.projectCards('provider',{role:'Profesional'})).projects.length,0);
 await assert.rejects(s.respond('provider',{role:'Profesional',requestId:req,decision:'accepted',projectId:project}),e=>e.status===409);
 assert.equal((await s.requests('provider','Profesional',req)).requests[0].status,'pending');
});
test('outgoing interest never masquerades as an incoming request; direct rejection is not a swipe action',async()=>{
 const {service:s,outgoing}=fixture();outgoing();assert.equal((await s.projectCards('provider',{role:'Profesional'})).projects[0].incomingRequestId,null);
 await assert.rejects(s.respond('provider',{role:'Profesional',requestId:req,decision:'accepted',projectId:project}),e=>e.status===409);
 await assert.rejects(s.respond('provider',{role:'Profesional',requestId:req,decision:'rejected',projectId:project}),e=>e.status===400);
});
