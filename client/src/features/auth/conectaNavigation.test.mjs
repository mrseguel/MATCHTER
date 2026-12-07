import test from 'node:test';
import assert from 'node:assert/strict';
import {boundedIndex,nextCardIndex,indexFromScroll,tutorialKey} from './conectaNavigation.mjs';
const cards=[{id:'a'},{id:'b'},{id:'c'}];
test('scroll advances and reverses across every card without changing the list',()=>{
 assert.equal(indexFromScroll(200,100,3),2);
 assert.equal(indexFromScroll(100,100,3),1);
 assert.equal(indexFromScroll(0,100,3),0);
 assert.deepEqual(cards.map(c=>c.id),['a','b','c']);
});
test('explicit action advances relative to the selected card, even after revisiting',()=>{
 assert.equal(nextCardIndex(cards,'a',2),1);
 assert.equal(nextCardIndex(cards,'b',0),2);
 assert.equal(nextCardIndex(cards,'c',2),2);
});
test('empty, first, last, invalid and changed-size boundaries',()=>{
 assert.equal(boundedIndex(-1,3),0);
 assert.equal(boundedIndex(100,3),2);
 assert.equal(boundedIndex(1,0),0);
 assert.equal(boundedIndex(NaN,3),0);
 assert.equal(indexFromScroll(123,0,3),0);
 assert.equal(nextCardIndex([],'a',1),0);
});
test('tutorial storage keys are scoped to accounts',()=>{
 assert.notEqual(tutorialKey('a'),tutorialKey('b'));
 assert.equal(tutorialKey(null),null);
});
