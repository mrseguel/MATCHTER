import test from 'node:test';
import assert from 'node:assert/strict';
import {projectContinuity} from './stageContinuityService.js';
const row={id:'1',stageNo:1,requestedBy:'provider',notifiedAt:'2026-12-04T12:00:00Z',disputed:false};
const stage={stageNo:1,startedAt:'2026-12-04T10:00:00Z',acceptedAt:null};
const now='2026-12-07T12:00:00Z';
test('a persisted notice reaches 72 hours; both sides supported',()=>{
 for(const requestedBy of ['client','provider']){
  const r=projectContinuity([{...row,requestedBy}],[stage],now);
  assert.equal(r.candidates.length,1);assert.equal(r.candidates[0].activeSide,requestedBy);
 }
 assert.equal(projectContinuity([row],[stage],'2026-12-07T11:59:59.999Z').candidates.length,0);
});
test('never close a disputed, answered, accepted, unstarted or already closed stage',()=>{
 for(const r of [{...row,disputed:true},{...row,responseAt:'2026-12-05T12:00:00Z',responseSide:'client',responseAction:'object'},{...row,responseAt:'2026-12-05T12:00:00Z',responseSide:'client',responseAction:'update'}])assert.equal(projectContinuity([r],[stage],now).candidates.length,0);
 for(const s of [{...stage,acceptedAt:now},{...stage,startedAt:null},{...stage,documentaryClosedAt:now}])assert.equal(projectContinuity([row],[s],now).candidates.length,0);
});
test('one documentary candidate per stage even with reciprocal notices',()=>{
 assert.equal(projectContinuity([row,{...row,id:'2',requestedBy:'client'}],[stage],now).candidates.length,1);
});
