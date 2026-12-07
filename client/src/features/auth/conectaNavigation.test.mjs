import test from 'node:test';
import assert from 'node:assert/strict';
import {boundedIndex,nextCardIndex,indexFromScroll,tutorialKey,CONECTA_TRANSITION_MS,deckPose,dragTarget,easeDeck,settleDuration} from './conectaNavigation.mjs';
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

test('approved depth pose restores the exact original dimensions at rest',()=>{
 assert.equal(CONECTA_TRANSITION_MS,320);
 assert.deepEqual(deckPose(0,500),{visible:true,transform:'none',opacity:1,brightness:1});
 const outgoing=deckPose(-.5,500),incoming=deckPose(.5,500);
 assert.match(outgoing.transform,/translate3d\(0,-115px,-235px\) rotateX\(8deg\)/);
 assert.match(incoming.transform,/translate3d\(0,250px,-22.5px\)/);
 assert.equal(deckPose(-1,500).opacity,0);
 assert.equal(deckPose(-1,500).visible,false);
 assert.equal(deckPose(1,500).visible,false);
 assert.equal(deckPose(1,500).opacity,0);
 assert.equal(deckPose(2,500).visible,false);
 assert.equal(deckPose(-.5,500,true).transform,'translateY(-250px)');
 assert.equal(easeDeck(0),0);assert.equal(easeDeck(.5),.875);assert.equal(easeDeck(1),1);
 assert.equal(settleDuration(1),320);assert.equal(settleDuration(.5),160);assert.equal(settleDuration(.1),75);
 assert.ok(easeDeck(.01)>.01);assert.ok(Math.abs(deckPose(-.78,500).opacity-deckPose(-.780001,500).opacity)<.001);
});
test('one gesture navigates one card, reversibly, without crossing boundaries',()=>{
 assert.equal(dragTarget(0,120,500,3),1);
 assert.equal(dragTarget(1,-120,500,3),0);
 assert.equal(dragTarget(1,20,500,3),1);
 assert.equal(dragTarget(1,34,500,3),2);
 assert.equal(dragTarget(2,400,500,3),2);
 assert.equal(dragTarget(0,-400,500,3),0);
});
