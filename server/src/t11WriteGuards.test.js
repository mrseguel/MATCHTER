import test from 'node:test'
import {lockT11Pair,guardT11Write,withT11GuardedWrite} from './t11WriteGuards.js'
const a={"id":"profile-a","role":"Cliente"},b={"id":"profile-b","role":"Empresa"};
function mock({blocked=false,paused=false,missing=false,changed=false,broken=false}={}){
 const log=[];let reads=0;
 const m={senderId:'profile-a',recipientId:'profile-b',senderAccount:'account-z',recipientAccount:'account-a',senderRole:'Cliente',recipientRole:'Empresa'};
 const query=async(sql,args=[])=>{log.push({sql,args});if(sql.startsWith('SELECT r.id')){reads++;return {rows:missing?[]:[changed&&reads>1?{...m,recipientAccount:'different'}:m]}}if(sql.includes('AS blocked'))return {rows:broken?[]:[{blocked}]};if(sql.includes('AS paused'))return {rows:[{paused}]};return {rows:[]}};
 return {log,query,connect:async()=>({query,release:()=>log.push({sql:'RELEASE'})})};
}
const check=(condition,message)=>{if(!condition)throw Error(message)};
const rejects=async(fn,status)=>{try{await fn()}catch(e){check(e.status===status,'Wrong status: '+e.status);return}throw Error('Expected rejection')};
test("disabled flag preserves legacy writes without new queries",async()=>{const db=mock({blocked:true,paused:true});const x=await withT11GuardedWrite(db,a,'r',false,{communication:true,tracking:true},async q=>{check(q===db,'changed legacy db');return 1});check(x===1&&!db.log.length,'legacy changed')})
test("account pair canonical for both participants",async()=>{const x=mock(),y=mock();await lockT11Pair(x,a,'r');await lockT11Pair(y,b,'r');const key=db=>db.log.find(x=>x.sql.includes('pg_advisory')).args[0];check(key(x)===key(y)&&key(x)==='t11:account-a:account-z','inconsistent lock')})
test("same transaction checks block before sending",async()=>{const db=mock({blocked:true});let writes=0;await rejects(()=>withT11GuardedWrite(db,a,'r',true,{communication:true},async()=>writes++),409);check(!writes&&db.log.some(x=>x.sql==='ROLLBACK')&&!db.log.some(x=>x.sql==='COMMIT'),'blocked write committed')})
test("blocks in either direction using account ids",async()=>{const db=mock({blocked:true});await rejects(()=>guardT11Write(db,b,'r',true,{communication:true}),409);const q=db.log.find(x=>x.sql.includes('AS blocked'));check(q.args.join(',')==='account-a,account-z'&&q.sql.includes('blocker_account_id=$2 AND blocked_account_id=$1'),'profile/direction leak')})
test("controversy rejects tracking even without block",async()=>{const db=mock({paused:true});await rejects(()=>guardT11Write(db,a,'r',true,{tracking:true}),409);check(db.log.some(x=>x.sql.includes("disposition='closed_by_controversy'")),'closed case can resume')})
test("block alone does not pause unrelated project tracking",async()=>{const db=mock({blocked:true});await guardT11Write(db,a,'r',true,{tracking:true});check(!db.log.some(x=>x.sql.includes('AS blocked')),'unrelated tracking blocked')})
test("profile claim without block allows ordinary chat",async()=>{const db=mock({paused:true});await guardT11Write(db,a,'r',true,{communication:true});check(!db.log.some(x=>x.sql.includes('AS paused')),'ordinary chat paused')})
test("nonparticipant and changed participant rejected",async()=>{await rejects(()=>lockT11Pair(mock({missing:true}),a,'r'),404);await rejects(()=>lockT11Pair(mock({changed:true}),a,'r'),409)})
test("invalid role rejected",async()=>{await rejects(()=>lockT11Pair(mock(),{...a,role:'Empresa'},'r'),403)})
test("missing block result fails closed",async()=>{await rejects(()=>guardT11Write(mock({broken:true}),a,'r',true,{communication:true}),503)})
test("normal write commits after checks and releases",async()=>{const db=mock();const x=await withT11GuardedWrite(db,a,'r',true,{communication:true,tracking:true},async q=>{await q.query('WRITE');return 'saved'});check(x==='saved'&&db.log.at(-2).sql==='COMMIT'&&db.log.at(-1).sql==='RELEASE'&&db.log.findIndex(x=>x.sql==='WRITE')>db.log.findIndex(x=>x.sql.includes('AS paused')),'transaction order')})
