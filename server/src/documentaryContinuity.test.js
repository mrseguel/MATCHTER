import test from 'node:test';
import assert from 'node:assert/strict';
import {documentaryContinuity} from './documentaryContinuity.js';
const notice={id:'notice-1',requestedBy:'client',recipient:'provider',requiresResponse:true,notifiedAt:'2026-12-04T12:00:00Z'};
const evaluate=(overrides={})=>documentaryContinuity({notice,now:'2026-12-07T12:00:00Z',...overrides});
test('72 hours from a concrete notification, not login inactivity',()=>{
 assert.equal(evaluate({now:'2026-12-07T11:59:59.999Z'}).canContinueDocumenting,false);
 assert.equal(evaluate().canContinueDocumenting,true);
 assert.equal(evaluate({notice:{...notice,requiresResponse:false}}).canContinueDocumenting,false);
});
test('reciprocal, no inferred acceptance or release',()=>{
 for(const n of [notice,{...notice,requestedBy:'provider',recipient:'client'}]){
  const r=evaluate({notice:n});
  assert.equal(r.activeSide,n.requestedBy);
  assert.equal(r.contractuallyAccepted,false);
  assert.equal(r.canReleaseFunds,false);
 }
});
test('response, objection and controversy do not permit bypass',()=>{
 for(const action of ['confirm','object','update','respond']){
  const r=evaluate({response:{noticeId:notice.id,side:'provider',action,recordedAt:'2026-12-05T12:00:00Z'}});
  assert.equal(r.canContinueDocumenting,false);
 }
 assert.equal(evaluate({disputed:true}).canContinueDocumenting,false);
 assert.equal(evaluate({response:{noticeId:'other',side:'provider',action:'confirm',recordedAt:'2026-12-05T12:00:00Z'}}).canContinueDocumenting,false);
});
test('late response is recorded without creating implied contractual acceptance',()=>{
 const r=evaluate({now:'2026-12-08T12:00:00Z',response:{noticeId:notice.id,side:'provider',action:'object',recordedAt:'2026-12-08T11:00:00Z'}});
 assert.equal(r.status,'objected');assert.equal(r.contractuallyAccepted,false);
});
