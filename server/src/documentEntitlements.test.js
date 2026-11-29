import test from 'node:test'
import assert from 'node:assert/strict'
import {caseExportAccess,readDocumentGrants} from './documentEntitlements.js'
const caseRecord={id:'claim1',requestId:'project1',senderId:'client1',recipientId:'provider1'}
const grant={projectId:'project1',profileId:'client1',kind:'premium',scopeId:'project1',status:'active'}
const db=(rows=[])=>({async query(sql,params){assert.ok(sql.includes('DISTINCT ON (kind,scope_id,source_key)'));assert.ok(sql.includes('entitlement_id DESC'));assert.deepEqual(params,['project1','client1']);return {rows}}})
const read=(q,profileId='client1')=>caseExportAccess(q,{actor:{profileId},caseRecord})
test('only verified persisted individual grants unlock case export',async()=>{
 assert.equal((await read(db([grant]))).download,true)
 assert.equal((await read(db())).download,false)
 assert.equal((await read(db([{...grant,status:'revoked'}]))).download,false)
 assert.equal((await read(db([{...grant,kind:'mediation',scopeId:'claim1'}]))).download,false)
 assert.equal((await read(db([{...grant,kind:'dossier'}]))).download,true)
 assert.equal((await read(db([{...grant,profileId:'provider1'}]))).download,false)
})
test('missing schema or role permission fails closed without preventing case consultation',async()=>{
 for(const code of ['42P01','42501'])assert.equal((await read({async query(){throw Object.assign(Error('unavailable'),{code})}})).download,false)
 await assert.rejects(read({async query(){throw Error('connection failed')}}),/connection failed/)
})
test('nonparticipant is denied without accessing grant table; independently authorized mediator export remains available',async()=>{
 const q={async query(){throw Error('unexpected query')}}
 assert.equal((await read(q,'outsider')).download,false)
 assert.equal((await caseExportAccess(q,{actor:{mediator:true},caseRecord})).download,true)
})
test('read adapter preserves the latest persisted status and parameters',async()=>{
 assert.deepEqual(await readDocumentGrants(db([{...grant,status:'revoked'}]),'project1','client1'),[{...grant,status:'revoked',verified:true}])
})

test('refund of one purchase does not cancel another verified source',async()=>{const dossier={...grant,kind:'dossier'};assert.equal((await read(db([{...dossier,status:'revoked'},dossier]))).download,true);assert.equal((await read(db([{...dossier,status:'revoked'},{...grant,status:'active'}]))).download,true);assert.equal((await read(db([{...dossier,status:'revoked'}]))).download,false)})
