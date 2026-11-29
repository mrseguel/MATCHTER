import test from 'node:test'
import assert from 'node:assert/strict'
import {validateStageEvidenceCommand,sameStageEvidence} from './stageEvidencePolicy.js'
const stage={stageNo:1,agreementVersion:2,contractRevision:3,digest:'a'.repeat(64)},evidenceId='aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',attachment={filename:'avance.png',mediaType:'image/png',base64:'fixture'},b={stage,evidenceId,description:' avance ',attachment};
test('explicit evidence scope and trimmed description',()=>{const c=validateStageEvidenceCommand(b);assert.equal(c.description,'avance');assert.equal(c.stage.stageNo,1)})
test('reject missing stage, extra actor, invalid file metadata and oversize description',()=>{for(const v of [{...b,stage:undefined},{...b,uploaderId:'forged'},{...b,attachment:{...attachment,bytes:1}},{...b,description:'x'.repeat(501)}])assert.throws(()=>validateStageEvidenceCommand(v))})
test('retry is scoped to author, revision, original hash and description',()=>{const c=validateStageEvidenceCommand(b),file={...attachment,sha256:'b'.repeat(64)},row={...stage,...file,uploaderId:'client',description:'avance'};assert.equal(sameStageEvidence(row,c,file,'client'),true);for(const v of [{...row,stageNo:2},{...row,contractRevision:4},{...row,sha256:'c'.repeat(64)},{...row,uploaderId:'provider'},{...row,description:'changed'}])assert.equal(sameStageEvidence(v,c,file,'client'),false)})
