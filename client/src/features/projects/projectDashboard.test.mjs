import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projectDashboard} from './projectDashboard.mjs';
const c=[{id:'1',state:'En ejecución',date:'2026-11-01'},{id:'2',state:'Finalizado',final:true,date:'2026-11-02'},{id:'3',state:'Pendiente'}],p=[{id:'1',published:true,createdAt:'2026-12-01'},{id:'4',published:false}];
test('all four counters',()=>assert.deepEqual(projectDashboard(c,p).stats.map(x=>x.n),[5,2,1,1]));
test('separate namespaces',()=>assert.equal(new Set(projectDashboard(c,p).list.map(x=>x.key)).size,5));
test('swipe only',()=>assert.deepEqual(projectDashboard(c,p,'Swipe').list.map(x=>x.kind),['swipe','swipe']));
test('execution only',()=>assert.equal(projectDashboard(c,p,'En ejecución').list[0].key,'contract:1'));
test('final only',()=>assert.equal(projectDashboard(c,p,'Finalizado').list[0].key,'contract:2'));
test('provider lacks swipe category',()=>assert.equal(projectDashboard(c,null,'Swipe').list.length,3));
test('newest publication first',()=>assert.equal(projectDashboard(c,p).list[0].key,'swipe:1'));

test('a completed contract replaces only its linked Swipe publication even if names match',()=>{const contracts=[{id:'r1',publicProjectId:'p1',title:'Obra',final:true,state:'Finalizado'}],pubs=[{id:'p1',published:true,details:{projectTitle:'Obra'}},{id:'p2',published:true,details:{projectTitle:'Obra'}}];const all=projectDashboard(contracts,pubs);assert.equal(all.stats[0].n,2);assert.equal(all.stats[1].n,1);assert.deepEqual(projectDashboard(contracts,pubs,'Swipe').list.map(x=>x.project.id),['p2']);assert.deepEqual(projectDashboard(contracts,pubs,'Finalizado').list.map(x=>x.project.id),['r1'])});
