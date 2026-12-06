import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPrivateLegalService,normalizeRut,validateLegalGroup} from './privateLegalData.js'
import {AuthError} from './identityAccounts.js'
const personal={personalRut:'12.345.678-5',phone:'+56 9 1234 5678',address:'Domicilio ficticio',birthDate:'1990-02-28'}
const business={businessRut:'76.123.456-0',tradeName:'Empresa QA',activity:'Construcción',taxAddress:'Domicilio ficticio',representativeName:'Representante QA',representativeRut:'12.345.678-5',businessEmail:'qa@example.invalid',businessPhone:'+56 45 222 3333'}
const pkeys=Object.keys(personal),bkeys=Object.keys(business)
const empty=v=>Object.fromEntries(Object.keys(v).map(k=>[k,'']))
test('RUT canonical format, digits, empty drafts and malformed input',()=>{
 assert.equal(normalizeRut('12.345.678-5'),'12345678-5')
 assert.equal(normalizeRut(' 12.345.6785 '),'12345678-5')
 assert.equal(normalizeRut(''),'')
 for(const v of ['12.345.678-0','0-0','abc','123456789-0',{},'1<script>'])assert.throws(()=>normalizeRut(v),e=>e.status===400)
})
test('dates, phone, email, exact field shape and no verification privilege',()=>{
 assert.equal(validateLegalGroup('personal',personal).personalRut,'12345678-5')
 assert.equal(validateLegalGroup('business',empty(business)).businessRut,'')
 for(const v of [{...personal,birthDate:'2024-02-30'},{...personal,birthDate:'2999-01-01'},{...personal,phone:'call me'},{...personal,verified:true},{...personal,address:'a\nb'},{}])assert.throws(()=>validateLegalGroup('personal',v),e=>e.status===400)
 for(const v of [{...business,businessEmail:'not-email'},{...business,representativeRut:'12345678-0'},{...business,identityVerified:true}])assert.throws(()=>validateLegalGroup('business',v),e=>e.status===400)
})
test('identity is account-scoped, business is profile-scoped and unrelated account cannot read it',async()=>{
 const personalRows=new Map(),businessRows=new Map(),active=new Map([['a','Empresa'],['b','Empresa']]);let releases=0
 const db={async connect(){return {release(){releases++},async query(sql,p=[]){
  if(['BEGIN','COMMIT','ROLLBACK'].includes(sql))return {rows:[]}
  if(sql.startsWith('SELECT a.id')){assert.equal(p[0],'trusted');const role=active.get(p[1]);return {rows:role?[{account_id:p[1],profile_id:p[1]+':'+role,role}]:[]}}
  const isPersonal=sql.includes('matchter.account_private_identity'),rows=isPersonal?personalRows:businessRows,keys=isPersonal?pkeys:bkeys
  if(sql.startsWith('SELECT '))return {rows:rows.has(p[0])?[rows.get(p[0])]:[]}
  if(sql.startsWith('INSERT INTO ')){const row=Object.fromEntries(keys.map((k,i)=>[k,p[i+1]]));rows.set(p[0],row);return {rows:[row]}}
  throw Error('Unexpected SQL')
 }}}}
 const svc=createPrivateLegalService({db,verifyIdentity:async token=>{if(!active.has(token))throw new AuthError(401,'No autenticado');return {issuer:'trusted',subject:token}}})
 // Use a mathematically valid synthetic RUT; this does not assert it belongs to an actual company.
 const legal={...business,businessRut:'12.345.678-5'}
 await svc.save('a',{role:'Empresa',group:'personal',values:personal})
 await svc.save('a',{role:'Empresa',group:'business',values:legal})
 assert.equal((await svc.get('a','Empresa')).business.tradeName,'Empresa QA')
 assert.equal((await svc.get('b','Empresa')).personal.personalRut,'')
 assert.equal((await svc.get('b','Empresa')).business.businessRut,'')
 active.set('a','Profesional')
 assert.equal((await svc.get('a','Profesional')).personal.personalRut,'12345678-5')
 assert.equal((await svc.get('a','Profesional')).business.tradeName,'')
 await assert.rejects(svc.get('a','Empresa'),e=>e.status===409)
 active.set('a','Cliente')
 assert.equal((await svc.get('a','Cliente')).business,null)
 await assert.rejects(async()=>svc.save('a',{role:'Cliente',group:'business',values:legal}),e=>e.status===400)
 await assert.rejects(async()=>svc.save('a',{role:'Cliente',group:'personal',values:personal,accountId:'b'}),e=>e.status===400)
 await assert.rejects(svc.get('forged','Cliente'),e=>e.status===401)
 assert.ok(releases>=7)
})
test('missing migration or missing database permission fails closed and rolls back',async()=>{
 for(const code of ['42P01','42501','42703']){
  const commands=[];let released=false
  const svc=createPrivateLegalService({verifyIdentity:async()=>({issuer:'trusted',subject:'a'}),db:{async connect(){return {release(){released=true},async query(sql){commands.push(sql);if(sql==='BEGIN'||sql==='ROLLBACK')return {rows:[]};if(sql.startsWith('SELECT a.id'))return {rows:[{account_id:'a',profile_id:'a:Empresa',role:'Empresa'}]};throw Object.assign(Error('database failure'),{code})}}}}})
  await assert.rejects(svc.get('a','Empresa'),e=>e.status===503)
  assert.equal(commands.at(-1),'ROLLBACK');assert.equal(released,true)
 }
})
