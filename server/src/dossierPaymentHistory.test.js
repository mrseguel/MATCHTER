import test from 'node:test'
import assert from 'node:assert/strict'
import {dossierPaymentHistory} from './dossierPaymentHistory.js'
const agreement={version:2,data:{stages:[['A','2026-12-01',500,50],['B','2026-12-02',700,50]]}},revision=3,at='2026-11-29T00:00:00Z',scope={stageNo:1,agreementVersion:2,contractRevision:3};
const row=(action,id,extra={},overrides={})=>({...scope,action,eventKey:id,at,payload:{stageNo:1,action,id,...extra},...overrides})
const report=row('report','report001',{method:'transfer',amount:500}),confirm=row('confirm','confirm001',{reportId:'report001'}),observe=row('observe','observe001',{reportId:'report001',observation:'Monto pendiente'});
const run=(rows,selection=null)=>dossierPaymentHistory({agreement,revision,rows,scope:selection,asOf:'2026-11-30T00:00:00Z'});
test('report remains participant evidence and demo',()=>{const r=run([report]);assert.equal(r.payments[1].status,'reported');assert.equal(r.payments[1].demo,true);assert.equal(r.payments[1].source,'participant')})
test('confirmation is not bank verification',()=>{const r=run([report,confirm]);assert.equal(r.payments[1].status,'confirmed');assert.equal(r.events.length,2)})
test('observation included in chronology',()=>{const r=run([report,observe]);assert.equal(r.payments[1].status,'observed');assert.equal(r.events[1].detail,'Monto pendiente')})
test('reject scope and payload mismatches',()=>{const r=run([report,{...confirm,contractRevision:4},{...confirm,stageNo:2}],scope);assert.equal(r.events.length,1);assert.equal(r.complete,false)})
test('no payment inferred from receipt alone or invalid amount',()=>{assert.equal(run([row('attach','attach001',{filename:'a.pdf'})]).payments[1],undefined);assert.equal(run([row('report','report001',{amount:700,method:'transfer'})]).payments[1],undefined)})
test('historical revision retained in full chronology, not current status',()=>{const r=run([{...report,contractRevision:2}]);assert.equal(r.events.length,1);assert.equal(r.payments[1],undefined)})
