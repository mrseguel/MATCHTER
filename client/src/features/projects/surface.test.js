import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceInput,surfaceLabel,surfaceValue} from './surface.js';
test('publication surface has a single m² unit, including old numeric values',()=>{
 assert.equal(surfaceLabel('45'),'45 m²');
 assert.equal(surfaceLabel('45 m²'),'45 m²');
 assert.equal(surfaceLabel('45,5 m2'),'45,5 m²');
 assert.equal(surfaceInput('45,5 m²'),'45.5');
 assert.equal(surfaceValue('45.5'),'45.5 m²');
 assert.equal(surfaceValue(''),'');
 assert.equal(surfaceValue('-2'),'');
 assert.equal(surfaceValue('0'),'');
 assert.equal(surfaceLabel('Por definir'),'Por definir');
 assert.equal(surfaceLabel('1 ha'),'1 ha');
});
