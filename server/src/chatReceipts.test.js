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

test('privacy settings are profile scoped and editing is insert-only, own text, bounded to five minutes',async()=>{
 const privacy=new Map(),edits=new Map()
 const db={query:async(sql,p)=>{
  if(sql.startsWith('SELECT p.id,p.role'))return {rows:[{id:p[1],role:'Cliente'}]}
  if(sql.startsWith('SELECT id FROM matchter.swipe_requests'))return {rows:p[0]===rid&&[a,b].includes(p[1])?[{id:rid}]:[]}
  if(sql.startsWith('SELECT read_enabled'))return {rows:privacy.has(p[0])?[{enabled:privacy.get(p[0])}]:[]}
  if(sql.startsWith('INSERT INTO matchter.swipe_chat_privacy')){privacy.set(p[0],p[1]);return {rows:[]}}
  if(sql.startsWith('INSERT INTO matchter.swipe_message_edits')){
   assert.match(sql,/m.sender_profile_id=\$2/);assert.match(sql,/interval '5 minutes'/);assert.match(sql,/ON CONFLICT\(message_id\) DO NOTHING/);assert.match(sql,/m.body NOT LIKE 'MATCHTER_MEDIA_V1:%'/)
   if(p[1]!==a||p[2]!==mid||edits.has(p[2]))return {rows:[]}
   const row={id:p[2],body:p[3],editedAt:'2026-12-02T10:00:01Z'};edits.set(p[2],row);return {rows:[row]}
  }
  if(sql.startsWith('SELECT e.message_id'))return {rows:[...edits.values()]}
  if(sql.startsWith('SELECT f.message_id')){assert.match(sql,/COALESCE\(own.read_enabled,true\) AND COALESCE\(peer.read_enabled,true\)/);return {rows:[{id:mid,deliveredAt:'2026-12-02T10:00:00Z',readAt:privacy.get(a)===false||privacy.get(b)===false?null:'2026-12-02T10:00:01Z'}]}}
  if(sql.startsWith('SELECT m.id'))return {rows:[{id:mid,body:'Original',me:p[1]===a,createdAt:'2026-12-02T10:00:00Z'}]}
  throw Error('Unexpected SQL '+sql)
 }}
 const service=createMessagesService({db,verifyIdentity:async h=>({issuer:'test',subject:h})})
 const q={role:'Cliente',requestId:rid,receipts:'1'}
 assert.equal((await service.chatPrivacy(a,q)).enabled,true)
 assert.equal((await service.changeChatPrivacy(b,{role:'Cliente',enabled:false})).enabled,false)
 assert.equal((await service.history(a,q)).messages[0].receipt,'delivered')
 await assert.rejects(()=>service.changeChatPrivacy(a,{role:'Cliente',enabled:'false'}),e=>e.status===400)
 const cmd={role:'Cliente',requestId:rid,messageId:mid,body:'Corregido'}
 await assert.rejects(()=>service.editMessage(c,cmd),e=>e.status===404)
 await assert.rejects(()=>service.editMessage(b,cmd),e=>e.status===409)
 assert.equal((await service.editMessage(a,cmd)).edit.body,'Corregido')
 await assert.rejects(()=>service.editMessage(a,{...cmd,body:'Otra edición'}),e=>e.status===409)
 const m=(await service.history(a,q)).messages[0]
 assert.equal(m.originalBody,'Original');assert.equal(m.body,'Corregido')
})


test('chat reports require an accepted Match, valid reason and a message belonging to that Match',async()=>{
 const db={query:async(sql,p)=>{
  if(sql.startsWith('SELECT p.id,p.role'))return {rows:[{id:p[1],role:'Cliente'}]}
  if(sql.startsWith('SELECT id FROM matchter.swipe_requests'))return {rows:p[0]===rid&&[a,b].includes(p[1])?[{id:rid}]:[]}
  if(sql.startsWith('INSERT INTO matchter.swipe_chat_reports')){assert.match(sql,/m.request_id=r.id/);assert.ok(sql.includes('m.sender_profile_id<>$2'));assert.ok(sql.includes('requested_action'));assert.equal(p[5],'warning');return {rows:p[2]===null||(p[2]===mid&&p[1]===b)?[{id:mid,createdAt:'2026-12-02T10:00:00Z'}]:[]}}
  throw Error('Unexpected SQL '+sql)
 }}
 const s=createMessagesService({db,verifyIdentity:async h=>({issuer:'test',subject:h})})
 const q={role:'Cliente',requestId:rid,reason:'harassment',details:'Conducta reiterada',requestedAction:'warning'}
 assert.ok((await s.reportChat(a,q)).report.id)
 assert.ok((await s.reportChat(b,{...q,messageId:mid})).report.id)
 await assert.rejects(()=>s.reportChat(c,q),e=>e.status===404)
 await assert.rejects(()=>s.reportChat(a,{...q,reason:'invalid'}),e=>e.status===400)
 await assert.rejects(()=>s.reportChat(a,{...q,messageId:c}),e=>e.status===404)
 await assert.rejects(()=>s.reportChat(a,{...q,messageId:mid}),e=>e.status===404)
 await assert.rejects(()=>s.reportChat(a,{...q,requestedAction:'invalid'}),e=>e.status===400)
 await assert.rejects(()=>s.reportChat(a,{...q,requestedAction:undefined}),e=>e.status===400)
 await assert.rejects(()=>s.reportChat(a,{...q,requestedAction:'other',details:''}),e=>e.status===400)
})
