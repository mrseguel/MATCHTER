import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSwipeService,validateInvitation,validateCard,validatePublicProject} from './swipeService.js'
import {AuthError} from './identityAccounts.js'
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222',c='33333333-3333-4333-8333-333333333333',r='44444444-4444-4444-8444-444444444444'
const details={projectTitle:'Radier',description:'Construir radier de 20 m²',location:'Temuco',budget:100000}
test('normalized invitation deduplication, no injected identities, validated budget',()=>{
 assert.equal(validateInvitation(details).dedupe,validateInvitation({...details,projectTitle:'  RÁDIER  '}).dedupe)
 assert.throws(()=>validateInvitation({...details,senderId:a}),e=>e.status===400)
 assert.throws(()=>validateInvitation({...details,budget:-1}),e=>e.status===400)
 assert.throws(()=>validateInvitation({...details,description:''}),e=>e.status===400)
})
test('publication is explicit and restricted to providers',()=>{
 const card={displayName:'Prueba',city:'Temuco',specialty:'Carpintería',workMode:'Con equipo'}
 assert.equal(validateCard('Maestro o contratista',card).workMode,'Con equipo')
 assert.throws(()=>validateCard('Cliente',card),e=>e.status===403)
 assert.throws(()=>validateCard('Profesional',{...card,workMode:'Con equipo'}),e=>e.status===400)
 assert.throws(()=>validateCard('Empresa',{...card,workMode:'',email:'private@example.test'}),e=>e.status===400)
})
test('signed active identity scopes discovery, favorites and response; match only on acceptance',async()=>{
 const actors={client:{id:a,accountId:'A',role:'Cliente'},provider:{id:b,accountId:'B',role:'Profesional'},other:{id:c,accountId:'C',role:'Profesional'}}
 let pending=true;const calls=[]
 const db={query:async(sql,p)=>{calls.push({sql,p})
  if(sql.startsWith('SELECT p.id,p.account_id'))return {rows:[actors[p[1]]].filter(Boolean)}
  if(sql.startsWith('SELECT p.id FROM matchter.swipe_cards'))return {rows:p[0]===b&&p[1]==='A'?[{id:b}]:[]}
  if(sql.startsWith('INSERT INTO matchter.swipe_favorites'))return {rows:[]}
  if(sql.startsWith('INSERT INTO matchter.swipe_requests'))return {rows:[{id:r,status:'pending'}]}
  if(sql.startsWith('UPDATE matchter.swipe_requests')){if(p[0]===r&&p[1]===b&&pending){pending=false;return {rows:[{id:r,status:p[2]}]}}return {rows:[]}}
  throw Error('Unexpected query')
 }}
 const s=createSwipeService({db,verifyIdentity:async h=>{if(!actors[h])throw new AuthError(401,'No autenticado');return {issuer:'test',subject:h}}})
 await assert.rejects(s.invite('client',{role:'Profesional',targetId:b,details}),e=>e.status===409)
 await assert.rejects(s.invite('client',{role:'Cliente',targetId:a,details}),e=>e.status===404)
 await assert.rejects(s.favorite('provider',{role:'Profesional',targetId:a,saved:true}),e=>e.status===403)
 await s.favorite('client',{role:'Cliente',targetId:b,saved:true})
 assert.equal(calls.at(-1).p[0],a)
 assert.equal((await s.invite('client',{role:'Cliente',targetId:b,details})).request.status,'pending')
 await assert.rejects(s.respond('other',{role:'Profesional',requestId:r,decision:'accepted'}),e=>e.status===409)
 await assert.rejects(s.respond('client',{role:'Cliente',requestId:r,decision:'accepted'}),e=>e.status===409)
 assert.equal((await s.respond('provider',{role:'Profesional',requestId:r,decision:'accepted'})).match.id,r)
 await assert.rejects(s.respond('provider',{role:'Profesional',requestId:r,decision:'rejected'}),e=>e.status===409)
 await assert.rejects(s.requests('forged','Cliente'),e=>e.status===401)
})

test('provider availability persists by verified active role, never implicitly marks available, and filters before limit',async()=>{
 const actors={client:{id:a,accountId:'A',role:'Cliente'},provider:{id:b,accountId:'B',role:'Profesional'},other:{id:c,accountId:'B',role:'Maestro o contratista'}}
 const states=new Map(),calls=[]
 const db={query:async(sql,p)=>{calls.push({sql,p})
  if(sql.startsWith('SELECT p.id,p.account_id'))return {rows:[actors[p[1]]].filter(Boolean)}
  if(sql.startsWith('SELECT status FROM matchter.provider_availability'))return {rows:states.has(p[0])?[{status:states.get(p[0])}]:[]}
  if(sql.startsWith('INSERT INTO matchter.provider_availability')){states.set(p[0],p[1]);return {rows:[{status:p[1]}]}}
  if(sql.includes('COALESCE(f.saved,false)')){assert.ok(sql.includes('av.status AS availability'));assert.ok(sql.indexOf('AND ($6=')<sql.indexOf('LIMIT 100'));assert.ok(sql.indexOf('AND ($7=')<sql.indexOf('LIMIT 100'));assert.equal(typeof p[6],'string');return {rows:[b,c].filter(id=>!p[5]||states.get(id)==='available'||p[5]==='available_limited'&&states.get(id)==='limited').map(id=>({id,availability:states.get(id)||null}))}}
  if(sql.includes('true AS saved')){assert.ok(sql.includes('LEFT JOIN matchter.provider_availability'));return {rows:[{id:b,availability:states.get(b)}]}}
  throw Error('Unexpected query '+sql)
 }}
 const s=createSwipeService({db,verifyIdentity:async h=>{if(!actors[h])throw new AuthError(401,'No autenticado');return {issuer:'test',subject:h}}})
 assert.deepEqual(await s.availability('provider','Profesional'),{role:'Profesional',status:null})
 await assert.rejects(s.availability('client','Cliente'),e=>e.status===403)
 await assert.rejects(s.setAvailability('provider',{role:'Maestro o contratista',status:'available'}),e=>e.status===409)
 await assert.rejects(s.setAvailability('provider',{role:'Profesional',status:'fake'}),e=>e.status===400)
 await assert.rejects(s.setAvailability('provider',{role:'Profesional',status:'available',profileId:c}),e=>e.status===400)
 assert.deepEqual(await s.setAvailability('provider',{role:'Profesional',status:'limited'}),{role:'Profesional',status:'limited'})
 assert.equal((await s.availability('other','Maestro o contratista')).status,null)
 await s.setAvailability('other',{role:'Maestro o contratista',status:'available'})
 assert.deepEqual((await s.browse('client',{role:'Cliente',availability:'available'})).cards.map(x=>x.id),[c])
 assert.equal((await s.browse('client',{role:'Cliente',availability:'available_limited'})).cards.length,2)
 await s.setAvailability('provider',{role:'Profesional',status:'unavailable'})
 assert.equal((await s.browse('client',{role:'Cliente'})).cards.find(x=>x.id===b).availability,'unavailable')
 assert.equal((await s.favorites('client','Cliente')).cards[0].availability,'unavailable')
 assert.equal((await s.browse('client',{role:'Cliente',availability:'available_limited'})).cards.length,1)
 await assert.rejects(s.browse('client',{role:'Cliente',availability:'fake'}),e=>e.status===400)
 await s.browse('client',{role:'Cliente',specialtyFilter:'gasfiteria'});assert.match(calls.at(-1).p[6],/gasfit/);
 await s.browse('client',{role:'Cliente',specialtyFilter:'albanileria'});assert.match(calls.at(-1).p[6],/albanil/);
 await assert.rejects(s.browse('client',{role:'Cliente',specialtyFilter:'fake'}),e=>e.status===400);
 await assert.rejects(s.browse('client',{role:'Cliente',specialtyFilter:'__proto__'}),e=>e.status===400);
})

test('work coverage is explicit, saved per active provider and never exposes private coordinates',async()=>{
 const actors={client:{id:a,accountId:'A',role:'Cliente'},provider:{id:b,accountId:'B',role:'Profesional'},other:{id:c,accountId:'B',role:'Maestro o contratista'}}
 const rows=new Map()
 const db={query:async(sql,p)=>{
  if(sql.startsWith('SELECT p.id,p.account_id'))return {rows:[actors[p[1]]].filter(Boolean)}
  if(sql.startsWith('SELECT COALESCE(NULLIF'))return {rows:[{city:'Temuco',radius:rows.get(p[0])??null}]}
  if(sql.startsWith('INSERT INTO matchter.provider_coverage')){rows.set(p[0],p[1]);return {rows:[{radius:p[1]}]}}
  if(sql.includes('COALESCE(f.saved,false)')||sql.includes('true AS saved')){assert.match(sql,/LEFT JOIN matchter.provider_coverage/);return {rows:[{id:b,coverageRadius:rows.get(b)==='national'?'national':Number(rows.get(b))}]}}
  throw Error('Unexpected query '+sql)
 }}
 const s=createSwipeService({db,verifyIdentity:async h=>({issuer:'test',subject:h})})
 assert.deepEqual(await s.coverage('provider','Profesional'),{role:'Profesional',city:'Temuco',radius:null})
 await assert.rejects(s.setCoverage('client',{role:'Cliente',radius:50}),e=>e.status===403)
 await assert.rejects(s.setCoverage('provider',{role:'Profesional',radius:51}),e=>e.status===400)
 await assert.rejects(s.setCoverage('provider',{role:'Profesional',radius:50,profileId:c}),e=>e.status===400)
 assert.deepEqual(await s.setCoverage('provider',{role:'Profesional',radius:50}),{role:'Profesional',city:'Temuco',radius:50})
 assert.equal((await s.coverage('other','Maestro o contratista')).radius,null)
 await s.setCoverage('other',{role:'Maestro o contratista',radius:'national'})
 assert.equal((await s.coverage('provider','Profesional')).radius,50)
 assert.equal((await s.coverage('other','Maestro o contratista')).radius,'national')
 assert.equal((await s.browse('client',{role:'Cliente'})).cards[0].coverageRadius,50)
 assert.equal((await s.favorites('client','Cliente')).cards[0].coverageRadius,50)
})

test('public project validates category, target role, locality and budget',()=>{
 const p={title:'Obra',description:'Reparación',category:'Electricidad',city:'Temuco',targetRole:'Profesional',budget:50000}
 assert.equal(validatePublicProject(p).details.location,'Temuco')
 assert.equal(validatePublicProject({...p,budget:null}).details.budget,null)
 assert.equal(validatePublicProject({title:'Obra',description:'Prueba',city:'Temuco'}).category,'Otros')
 assert.equal(validatePublicProject({...p,targetRole:'Maestro o contratista',targetWorkMode:'Contratista'}).details.targetWorkMode,'Contratista')
 assert.throws(()=>validatePublicProject({...p,targetWorkMode:'Contratista'}),e=>e.status===400)
 assert.throws(()=>validatePublicProject({...p,targetRole:'Cliente'}),e=>e.status===400)
 assert.throws(()=>validatePublicProject({...p,budget:0}),e=>e.status===400)
 assert.throws(()=>validatePublicProject({...p,ownerId:a}),e=>e.status===400)
})
test('public project interest uses canonical client/provider ownership and permits only the receiving party to accept',async()=>{
 const actors={client:{id:a,accountId:'A',role:'Cliente'},provider:{id:b,accountId:'B',role:'Profesional'},other:{id:c,accountId:'C',role:'Empresa'}}
 const project={id:r,ownerId:a,ownerAccount:'A',targetRole:'Profesional',category:'Electricidad',details:{projectTitle:'Obra',location:'Temuco',budget:50000}}
 let saved=null
 const db={query:async(sql,p)=>{
  if(sql.startsWith('SELECT p.id,p.account_id'))return {rows:[actors[p[1]]]}
  if(sql.includes('ownerAccount'))return {rows:[project]}
  if(sql.startsWith('SELECT p.id FROM matchter.swipe_cards'))return {rows:[{id:b}]}
  if(sql.startsWith('INSERT INTO matchter.swipe_requests')){assert.equal(p[0],r);assert.equal(p[1],b);if(saved)return {rows:[]};saved={initiator:p[4],status:'pending',id:r};return {rows:[{id:r,status:'pending'}]}}
  if(sql.startsWith('SELECT id,status FROM matchter.swipe_requests'))return {rows:[{id:r,status:saved.status}]}
  if(sql.startsWith('UPDATE matchter.swipe_requests')){assert.match(sql,/initiated_by_profile_id/);if(saved.status==='pending'&&p[1]===a){saved.status=p[2];return {rows:[{id:r,status:p[2]}]}}return {rows:[]}}
  if(sql.includes('swipe_project_favorites')){assert.match(sql,/p.target_role/);assert.equal(p[2],'Profesional');return {rows:[project]}}
  throw Error('Unexpected query '+sql)
 }}
 const s=createSwipeService({db,verifyIdentity:async h=>({issuer:'test',subject:h})})
 assert.equal((await s.projectCards('provider',{role:'Profesional'})).projects.length,1)
 await assert.rejects(s.projectInterest('other',{role:'Empresa',projectId:r,message:'QA'}),e=>e.status===404)
 const interest=await s.projectInterest('provider',{role:'Profesional',projectId:r,message:'QA'})
 assert.equal(interest.request.status,'pending');assert.equal(saved.initiator,b)
 assert.equal((await s.projectInvite('client',{role:'Cliente',projectId:r,targetId:b})).duplicate,true)
 await assert.rejects(s.respond('provider',{role:'Profesional',requestId:r,decision:'accepted'}),e=>e.status===409)
 assert.equal((await s.respond('client',{role:'Cliente',requestId:r,decision:'accepted'})).match.requestId,r)
})

test('client welcome and project edits remain scoped to the authenticated owner and preserve existing requests',async()=>{
 const actors={client:{id:a,accountId:'A',role:'Cliente'},other:{id:c,accountId:'C',role:'Cliente'},provider:{id:b,accountId:'B',role:'Profesional'}}
 const prefs=new Map(),projects=new Map(),calls=[]
 const db={query:async(sql,p)=>{calls.push(sql)
  if(sql.startsWith('SELECT p.id,p.account_id'))return {rows:[actors[p[1]]]}
  if(sql.startsWith('SELECT p.id,p.category'))return {rows:[...projects.values()].filter(v=>v.owner===p[0])}
  if(sql.startsWith('SELECT selected_project_id'))return {rows:prefs.has(p[0])?[{selectedProjectId:prefs.get(p[0])}]:[]}
  if(sql.startsWith('INSERT INTO matchter.swipe_customer_preferences')){assert.match(sql,/p.owner_profile_id=\$1/);if(p[1]!==null&&projects.get(p[1])?.owner!==p[0])return {rows:[]};prefs.set(p[0],p[1]);return {rows:[{selectedProjectId:p[1]}]}}
  if(sql.startsWith('WITH created AS')){assert.match(sql,/INSERT INTO matchter.swipe_customer_preferences/);const v={id:r,owner:p[0],category:p[1],targetRole:p[2],details:JSON.parse(p[3]),published:true};projects.set(r,v);prefs.set(p[0],r);return {rows:[v]}}
  if(sql.startsWith('UPDATE matchter.swipe_public_projects p SET category')){assert.match(sql,/owner_profile_id=\$2 AND published=true/);const v=projects.get(p[0]);if(!v||v.owner!==p[1]||!v.published)return {rows:[]};Object.assign(v,{category:p[2],targetRole:p[3],details:JSON.parse(p[4])});return {rows:[v]}}
  throw Error('Unexpected query '+sql)
 }}
 const s=createSwipeService({db,verifyIdentity:async h=>({issuer:'test',subject:h})})
 assert.deepEqual(await s.publicProjects('client','Cliente'),{projects:[],welcomeSeen:false,selectedProjectId:null})
 await s.selectProject('client',{role:'Cliente',projectId:null})
 assert.equal((await s.publicProjects('client','Cliente')).welcomeSeen,true)
 assert.equal((await s.publicProjects('other','Cliente')).welcomeSeen,false)
 const p={title:'Vivienda',description:'Construcción',category:'Obra gruesa',city:'Temuco',targetRole:'Todos',budget:50000}
 assert.equal((await s.publishProject('client',{role:'Cliente',project:p})).selectedProjectId,r)
 await assert.rejects(s.selectProject('other',{role:'Cliente',projectId:r}),e=>e.status===404)
 await assert.rejects(s.editProject('other',{role:'Cliente',projectId:r,project:p}),e=>e.status===404)
 await assert.rejects(s.editProject('provider',{role:'Profesional',projectId:r,project:p}),e=>e.status===403)
 assert.equal((await s.editProject('client',{role:'Cliente',projectId:r,project:{...p,title:'Vivienda editada'}})).project.details.projectTitle,'Vivienda editada')
 assert.equal((await s.publicProjects('client','Cliente')).selectedProjectId,r)
 await s.selectProject('client',{role:'Cliente',projectId:null})
 assert.equal((await s.publicProjects('client','Cliente')).selectedProjectId,null)
 assert.ok(calls.every(sql=>!/(?:UPDATE|INSERT INTO|DELETE FROM)\s+matchter\.swipe_requests/i.test(sql)));assert.ok(calls.some(sql=>sql.includes("r.details->>'publicProjectId'=p.id::text")))
})
