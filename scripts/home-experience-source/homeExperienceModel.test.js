import test from 'node:test';import assert from 'node:assert/strict';
import {HOME_OPTIONS,WELCOME_OPTIONS,resolveHome,profileTabs} from './homeExperienceModel.js';
test('approved eight preferences',()=>assert.deepEqual(HOME_OPTIONS.map(x=>x[0]),['swipe','play','works','projects','social','professional','account','last']));
test('welcome destinations',()=>assert.deepEqual(WELCOME_OPTIONS.map(x=>x[3]),['swipe','swipe','works','play','social']));
test('safe fallback',()=>{assert.equal(resolveHome('play',null,['swipe','account']),'swipe');assert.equal(resolveHome('last','projects',['swipe','projects']),'projects');assert.equal(resolveHome('last','https://evil.example',['swipe']),'swipe');assert.equal(resolveHome('social',null,[]),null)});
test('visitor cannot select private account',()=>{assert.deepEqual(profileTabs({owner:false,professional:true}),['social','professional']);assert.deepEqual(profileTabs({owner:true,professional:true}),['social','professional','account']);assert.deepEqual(profileTabs({owner:true,professional:false}),['social','account'])});
