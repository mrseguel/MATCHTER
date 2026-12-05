import test from 'node:test';
import assert from 'node:assert/strict';
import {notificationView,listProjectNotifications,markProjectNotifications,projectNotificationSql} from './projectNotifications.js';
const row={id:'continuity-closed:1',requestId:'r',kind:'continuity-closed',stageNo:2,at:'2026-12-07T12:00:00Z',read:false};
test('Básico notice has no money release or custody language',()=>{
 const n=notificationView(row);assert.equal(n.target,'chat');assert.match(n.body,/Etapa 2/);assert.match(n.body,/No equivale a una recepción conforme/);assert.doesNotMatch(n.body,/fondos|dinero|pago protegido/i);
});
test('recipient and self-message exclusion are part of server query',()=>{
 assert.match(projectNotificationSql,/\$1 IN \(r.sender_profile_id,r.recipient_profile_id\)/);assert.match(projectNotificationSql,/m.sender_profile_id<>\$1/);assert.match(projectNotificationSql,/n.actor_profile_id<>\$1/);
});
test('read receipts can only mark visible notifications for active profile',async()=>{
 const calls=[];const db={query:async(sql,args)=>{calls.push([sql,args]);return {rows:sql.startsWith('INSERT')?[]:[row]}}};
 assert.equal((await listProjectNotifications(db,{id:'a'})).items.length,1);
 await assert.rejects(markProjectNotifications(db,{id:'a'},['foreign']),{status:404});
 assert.equal(calls.some(([s])=>s.startsWith('INSERT')),false);
 await markProjectNotifications(db,{id:'a'},[row.id,row.id]);
 assert.deepEqual(calls.find(([s])=>s.startsWith('INSERT'))[1],['a',[row.id]]);
});

test('stage notices are based on persisted events from the other participant',()=>{assert.match(projectNotificationSql,/e.actor_profile_id<>\$1/);assert.match(projectNotificationSql,/project_stage_progress_entries/);const n=notificationView({...row,kind:'stage-deliver'});assert.equal(n.title,'Entrega notificada');assert.match(n.body,/Etapa 2/);assert.equal(n.target,'chat')});
