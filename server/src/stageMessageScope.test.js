import test from 'node:test'
import assert from 'node:assert/strict'
import {validateStageMessageScope,sameStageMessageScope,stageMessageMatchesContract} from './stageMessageScope.js'
const scope={stageNo:2,agreementVersion:1,contractRevision:3,digest:'a'.repeat(64)},agreement={version:1,data:{stages:[[],[]]}},contract={revision:3,digest:scope.digest};
test('general messages have no scope',()=>{assert.equal(validateStageMessageScope(undefined),null);assert.equal(sameStageMessageScope({},null),true)})
test('exact explicit stage accepted',()=>{assert.deepEqual(validateStageMessageScope(scope),scope);assert.equal(stageMessageMatchesContract(scope,agreement,contract),true)})
test('reject invalid stage metadata',()=>{for(const v of [null,{}, {...scope,stageNo:51},{...scope,digest:'x'},{...scope,actorId:'x'}])assert.throws(()=>validateStageMessageScope(v))})
test('reject stale or nonexistent contract stage',()=>{for(const v of [{...scope,stageNo:3},{...scope,contractRevision:4},{...scope,agreementVersion:2},{...scope,digest:'b'.repeat(64)}])assert.equal(stageMessageMatchesContract(v,agreement,contract),false)})
test('retry cannot change scope',()=>{assert.equal(sameStageMessageScope(scope,scope),true);assert.equal(sameStageMessageScope(scope,null),false);assert.equal(sameStageMessageScope(scope,{...scope,stageNo:1}),false)})
