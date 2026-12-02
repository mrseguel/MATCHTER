import test from 'node:test'
import assert from 'node:assert/strict'
import {createMessagesService} from './messagesService.js'
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',c='33333333-3333-4333-8333-333333333333',rid='44444444-4444-4444-8444-444444444444',mid='55555555-5555-4555-8555-555555555555'
test('receipt acknowledgments are restricted to accepted Match and incoming messages; outgoing state is confirmed by database',async()=>{
 const writes=[];let readAt=null,deliveredAt=null
 const db={query:async(sql,p)=>{
  if(sql.startsWith('SELECT p.id,p.role'))return {rows:[{id:p[1],role:'Cliente'}]}
  if(sql.startsWith('SELECT id FROM matchter.swipe_requests'))return {rows:p[0]===rid&&[a,b].includes(p[1])?[{id:rid}]:[]}
  if(sql.startsWith('INSERT INTO matchter.swipe_message_receipts')){writes.push({sql,p});assert.match(sql,/m.sender_profile_id<>\$2/);assert.match(sql,/r.status='accepted'/);if(p[1]===b&&p[2].includes(mid)){deliveredAt||='2026-12-02T10:00:00Z';if(p[3].includes(mid))readAt||='2026-12-02T10:00:01Z'}return {rows:[]}}
  if(sql.startsWith('SELECT e.message_id'))return {rows:[]}
  if(sql.startsWith('SELECT f.message_id'))return {rows:deliveredAt?[{id:mid,deliveredAt,readAt}]:[]}
  if(sql.startsWith('SELECT m.id'))return {rows:[{id:mid,body:'Hola',me:p[1]===a,createdAt:'2026-12-02T10:00:00Z'}]}
  throw Error('Unexpected SQL '+sql)
 }}
 const service=createMessagesService({db,verifyIdentity:async h=>({issuer:'test',subject:h})})
 const body={role:'Cliente',requestId:rid,delivered:[mid],read:[]}
 const history=()=>service.history(a,{role:'Cliente',requestId:rid,receipts:'1'})
 assert.equal((await history()).messages[0].receipt,'sent')
 await assert.rejects(()=>service.receipts(c,body),e=>e.status===404)
 await assert.rejects(()=>service.receipts(b,{...body,read:['bad']}),e=>e.status===400)
 assert.equal(writes.length,0)
 await service.receipts(a,body);assert.equal((await history()).messages[0].receipt,'sent')
 await service.receipts(b,body);assert.equal((await history()).messages[0].receipt,'delivered')
 await service.receipts(b,{...body,delivered:[],read:[mid]});assert.equal((await history()).messages[0].receipt,'read')
 await service.receipts(b,body);assert.equal((await history()).messages[0].receipt,'read')
})
