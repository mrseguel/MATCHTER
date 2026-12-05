import test from 'node:test';
import assert from 'node:assert/strict';
import {qaReputationView,qaReputationScope,attachQaReputations} from './qaReputation.js';
const client='11111111-1111-1111-1111-111111111111',provider='22222222-2222-2222-2222-222222222222',other='33333333-3333-3333-3333-333333333333';
const rows=[{targetId:provider,reviewerId:client,score:4,comment:'private'},{targetId:provider,reviewerId:client,score:4,comment:'second'}];
const env={MATCHTER_REPUTATION_QA_ENABLED:'true',MATCHTER_REPUTATION_QA_PROFILES:[client,provider,other].join(',')};
test('two effective scores give 4.0 and do not expose private comments to other testers',()=>{
 const a=qaReputationView(rows,client,provider),b=qaReputationView(rows,other,provider);
 assert.equal(a.count,2);assert.equal(a.average,4);assert.equal(a.reviews[0].comment,'private');assert.equal(b.reviews[0].comment,undefined);
});
test('disabled flag and profiles outside allowlist never get demo data',async()=>{
 const db={query:async()=>{throw Error('unexpected query')}};
 assert.deepEqual(qaReputationScope({}),[]);
 const cards=[{id:provider}];
 assert.deepEqual(await attachQaReputations(db,{id:client},cards,{}),cards);
 assert.deepEqual(await attachQaReputations(db,{id:'outside'},cards,env),cards);
});
test('QA data uses a distinct field, never publicReputation',async()=>{
 const cards=await attachQaReputations({query:async()=>({rows})},{id:client},[{id:provider}],env);
 assert.equal(cards[0].qaReputation.qa,true);assert.equal(cards[0].publicReputation,undefined);
});
