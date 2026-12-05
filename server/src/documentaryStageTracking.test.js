import test from 'node:test';
import assert from 'node:assert/strict';
import {directStageState,nextDirectStageEvent} from './directStageTracking.js';
import {documentaryContinuity} from './documentaryContinuity.js';
const agreement={data:{stages:[['Uno','2027-01-01',40000,50],['Dos','2027-01-02',40000,50]]}};
const notice={id:'notice-1',requestedBy:'provider',recipient:'client',requiresResponse:true,notifiedAt:'2026-12-04T12:00:00Z'};
const now='2026-12-07T12:00:00Z';
const first=[{stageNo:1,action:'start',at:'2026-12-04T10:00:00Z'},{stageNo:1,action:'deliver',at:notice.notifiedAt}];
const closed=(side='provider')=>[{stageNo:1,noticeId:notice.id,activeSide:side,closedAt:now}];
test('documentary closure unlocks next stage without fabricating acceptance',()=>{
 assert.equal(documentaryContinuity({notice,now}).canContinueDocumenting,true);
 const s=directStageState(agreement,first,closed());
 assert.equal(s.documentaryCurrentStage,2);assert.equal(s.currentStage,1);assert.equal(s.complete,false);
 assert.equal(s.stages[0].acceptedAt,null);assert.equal(s.stages[0].status,'documentary_closed');
 assert.equal(nextDirectStageEvent({agreement,events:first,documentaryClosures:closed(),side:'provider',action:'start',stageNo:2}).action,'start');
 assert.throws(()=>nextDirectStageEvent({agreement,events:first,side:'provider',action:'start',stageNo:2}),{status:409});
});
test('late actual acceptance remains possible; no fake acceptance or duplicate acceptance',()=>{
 const accepted=nextDirectStageEvent({agreement,events:first,documentaryClosures:closed(),side:'client',action:'accept',stageNo:1});
 const events=[...first,accepted];
 assert.equal(directStageState(agreement,events,closed()).stages[0].status,'accepted');
 assert.equal(nextDirectStageEvent({agreement,events,documentaryClosures:closed(),side:'client',action:'accept',stageNo:1}),null);
});
test('reciprocal client closure does not imply provider delivered',()=>{
 const events=[first[0]],s=directStageState(agreement,events,closed('client'));
 assert.equal(s.documentaryCurrentStage,2);assert.equal(s.stages[0].deliveredAt,null);assert.equal(s.stages[0].acceptedAt,null);
 assert.equal(nextDirectStageEvent({agreement,events,documentaryClosures:closed('client'),side:'client',action:'start',stageNo:2}).side,'client');
 assert.throws(()=>nextDirectStageEvent({agreement,events,documentaryClosures:closed('client'),side:'client',action:'accept',stageNo:1}),{status:409});
 assert.equal(nextDirectStageEvent({agreement,events,documentaryClosures:closed('client'),side:'provider',action:'deliver',stageNo:1}).action,'deliver');
});
test('last documentary closure is not final contractual reception',()=>{
 const events=[...first,{stageNo:2,action:'start',at:now}],closures=[...closed(),{stageNo:2,noticeId:'notice-2',activeSide:'client',closedAt:'2026-12-10T12:00:00Z'}];
 const s=directStageState(agreement,events,closures);
 assert.equal(s.documentaryComplete,true);assert.equal(s.complete,false);assert.equal(s.currentStage,1);
});
