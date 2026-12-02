import test from 'node:test'
import assert from 'node:assert/strict'
import {MEDIA_PREFIX,validateSwipeMedia,mediaMessage,createSwipeMediaService} from './swipeMediaService.js'
import {validateMessage} from './messagesService.js'
const jpeg={filename:'obra.jpg',mediaType:'image/jpeg',base64:Buffer.from([255,216,255,1,2,255,217]).toString('base64')}
const mp4={filename:'obra.mp4',mediaType:'video/mp4',base64:Buffer.concat([Buffer.from([0,0,0,16]),Buffer.from('ftypisom'),Buffer.alloc(8)]).toString('base64')}
const a='00000000-0000-4000-8000-000000000001',b='00000000-0000-4000-8000-000000000002',rid='00000000-0000-4000-8000-000000000003',mid='00000000-0000-4000-8000-000000000004'
test('media validates type, canonical base64, limits and blocks unsafe filenames',()=>{
 assert.equal(validateSwipeMedia(jpeg,true).bytes.length,7)
 assert.equal(validateSwipeMedia(mp4).mediaType,'video/mp4')
 for(const f of [{...jpeg,filename:'../a.jpg'},{...jpeg,mediaType:'image/svg+xml'},{...jpeg,base64:'abc'},{...jpeg,base64:mp4.base64},{...jpeg,base64:'A'.repeat(700000)}])assert.throws(()=>validateSwipeMedia(f),e=>e.status===400)
 assert.throws(()=>validateSwipeMedia(mp4,true),e=>e.status===400)
})
test('chat marker is reserved and presents metadata rather than binary data',()=>{
 const body=MEDIA_PREFIX+JSON.stringify({filename:'obra.jpg',mediaType:'image/jpeg',size:7})
 assert.equal(mediaMessage({id:mid,body}).body,'Fotografía adjunta')
 assert.equal(mediaMessage({id:mid,body}).attachment.filename,'obra.jpg')
 assert.throws(()=>validateMessage({role:'Cliente',requestId:rid,clientMessageId:mid,body}),e=>e.status===400)
})
test('foreign Match and unauthorized photo reads fail before loading media',async()=>{
 const queries=[]
 const db={query:async(sql,params)=>{queries.push(sql);if(sql.startsWith('SELECT p.id,p.role'))return {rows:[{id:a,role:params[1]==='client'?'Cliente':'Profesional'}]};if(sql.startsWith('SELECT id FROM matchter.swipe_requests'))return {rows:[]};throw Error('Unexpected query '+sql)}}
 const s=createSwipeMediaService({db,verifyIdentity:async h=>({issuer:'qa',subject:h})})
 await assert.rejects(()=>s.file('client',{role:'Cliente',requestId:rid,messageId:mid}),e=>e.status===404)
 await assert.rejects(()=>s.photo('provider',{role:'Profesional',profileId:b}),e=>e.status===404)
 await assert.rejects(()=>s.savePhoto('client',{role:'Cliente',file:jpeg,consent:true}),e=>e.status===403)
 assert.ok(!queries.some(q=>q.includes('swipe_chat_media')||q.includes('swipe_main_photos')))
})
test('photo and chat attachment operations enforce explicit consent and transaction idempotency',async()=>{
 let saved,inserted=0,txCount=0
 const q={query:async(sql,params)=>{
 if(/^(BEGIN|COMMIT|ROLLBACK|SELECT pg_advisory)/.test(sql))return {rows:[]}
 if(sql.startsWith('SELECT id FROM matchter.swipe_requests'))return {rows:[{id:rid}]}
 if(sql.startsWith('SELECT m.id,m.body'))return {rows:saved?[saved]:[]}
 if(sql.startsWith('SELECT COALESCE'))return {rows:[{total:0,owned:0}]}
 if(sql.startsWith('INSERT INTO matchter.swipe_messages')){inserted++;return {rows:[{id:mid,body:params[3],me:true,createdAt:'2026-12-02'}]}}
 if(sql.startsWith('INSERT INTO matchter.swipe_chat_media')){saved={id:mid,body:MEDIA_PREFIX+JSON.stringify({filename:jpeg.filename,mediaType:jpeg.mediaType,size:7}),me:true,sha256:params[4]};return {rows:[]}}
 throw Error('Unexpected SQL '+sql)
 },release(){}}
 const db={connect:async()=>{txCount++;return q},query:async()=>({rows:[{id:a,role:'Profesional'}]})}
 const s=createSwipeMediaService({db,verifyIdentity:async()=>({issuer:'qa',subject:'provider'})})
 await assert.rejects(()=>s.savePhoto('provider',{role:'Profesional',file:jpeg}),e=>e.status===400)
 const cmd={role:'Profesional',requestId:rid,clientMessageId:mid,file:jpeg}
 assert.equal((await s.send('provider',cmd)).message.kind,'media')
 assert.equal((await s.send('provider',cmd)).message.id,mid)
 assert.equal(inserted,1);assert.equal(txCount,2)
 await assert.rejects(()=>s.send('provider',{...cmd,file:mp4}),e=>e.status===409)
})

test('documents have bounded sizes and allowed signatures; legacy formats and renamed archives are rejected',()=>{
 const pdf={filename:'plano.pdf',mediaType:'application/pdf',base64:Buffer.from('%PDF-1.7\n%%EOF\n').toString('base64')}
 assert.equal(validateSwipeMedia(pdf).mediaType,'application/pdf')
 assert.throws(()=>validateSwipeMedia({...pdf,filename:'plano.exe'}),e=>e.status===400)
 assert.throws(()=>validateSwipeMedia({...pdf,base64:jpeg.base64}),e=>e.status===400)
 assert.throws(()=>validateSwipeMedia({...pdf,base64:'A'.repeat(2666672)}),e=>e.status===400)
 assert.throws(()=>validateSwipeMedia(pdf,true),e=>e.status===400)
 assert.throws(()=>validateSwipeMedia({...pdf,filename:'plano.docx',mediaType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),e=>e.status===400)
 const doc=mediaMessage({id:mid,body:MEDIA_PREFIX+JSON.stringify({filename:'plano.pdf',mediaType:'application/pdf',size:15,caption:'Te envío el plano'})})
 assert.equal(doc.body,'Archivo adjunto');assert.equal(doc.attachment.caption,'Te envío el plano')
})
