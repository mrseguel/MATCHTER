import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {parseDossierFileId,listDossierOriginals,readDossierOriginal} from './projectDossierOriginals.js'
const id='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',project='project1'
const opts={claimsEnabled:true,claimEvidenceEnabled:true,inspectionsEnabled:true,inspectionFilesEnabled:true}
const bytes=Buffer.from('fixture'),row={id,filename:'recibo.pdf',size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),createdAt:'2026-11-28T12:00:00Z',stageNo:1,agreementVersion:2,contractRevision:1,bytes}
test('file identifier allows only known sources and a UUID',()=>{
 assert.deepEqual(parseDossierFileId('claim-'+id),{kind:'claim',id})
 for(const x of [id,'unknown-'+id,'claim-../'+id,'claim-'+id+'x',null])assert.equal(parseDossierFileId(x),null)
})
test('listing is project-scoped and only selected inspections are included',async()=>{
 const calls=[];const q={async query(sql,args){calls.push(sql);assert.deepEqual(args,[project]);assert.ok(sql.includes('c.request_id=$1'));const {bytes,...meta}=row;return {rows:[meta]}}}
 const r=await listDossierOriginals(q,project,opts)
 assert.equal(r.files.length,2);assert.equal(r.files[0].projectId,project);assert.equal(r.files[0].bytes,undefined);assert.equal(r.files[1].id,'inspection-'+id);assert.ok(calls[1].includes('a.cancelled_at IS NULL'))
})
test('original is checked against source and project, with integrity validation',async()=>{
 const q={async query(sql,args){assert.ok(sql.includes('c.request_id=$1 AND f.id=$2'));assert.deepEqual(args,[project,id]);return {rows:[row]}}}
 const f=await readDossierOriginal(q,project,'claim-'+id,opts);assert.equal(f.base64,bytes.toString('base64'))
 assert.equal(await readDossierOriginal(q,project,'claim-'+id,{}),null)
 await assert.rejects(readDossierOriginal({async query(){return {rows:[{...row,sha256:'a'.repeat(64)}]}}},project,'claim-'+id,opts),/integridad/)
})

test('payment receipt requires linked attach event and exact stage scope',async()=>{const scope={stageNo:1,agreementVersion:2,contractRevision:1};const opts={directStagePaymentsEnabled:true,stageScope:scope};const q={async query(sql,args){assert.ok(sql.includes('EXISTS'));assert.ok(sql.includes('f.request_id=$1'));assert.deepEqual(args,[project,id,2,1,1]);return {rows:[row]}}};const f=await readDossierOriginal(q,project,'payment-'+id,opts);assert.equal(f.id,'payment-'+id);assert.equal(await readDossierOriginal(q,project,'payment-'+id,{}),null);assert.equal(await readDossierOriginal({async query(){return {rows:[{...row,stageNo:2}]}}},project,'payment-'+id,opts),null)})
