// Run AFTER restore-brand-unify-account; preserve the entire approved visual system and startup.
const fs=require('node:fs'),assert=require('node:assert/strict')
const root='.matchter-functional-source/'
for(const p of ['server/src/privateLegalData.js','server/src/privateLegalData.test.js','client/src/features/auth/privateLegalApi.js','client/src/features/auth/PrivateLegalEditors.jsx'])fs.copyFileSync(root+p,p)
function replace(s,a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,100));return s.replace(a,()=>b)}
const routes='server/src/authPreviewRoutes.js'
let s=fs.readFileSync(routes,'utf8')
s=replace(s,"import {createProfileDetailsService} from './profileDetails.js'","import {createProfileDetailsService} from './profileDetails.js'\nimport {createPrivateLegalService} from './privateLegalData.js'")
s=replace(s,'details:createProfileDetailsService({db:pool,verifyIdentity}),','details:createProfileDetailsService({db:pool,verifyIdentity}),legalDetails:createPrivateLegalService({db:pool,verifyIdentity}),')
const end="router.post('/profiles/details',handle((svc,req)=>svc.details.save(req.get('authorization'),req.body)))"
s=replace(s,end,end+"\n  router.get('/profiles/legal-details',handle((svc,req)=>svc.legalDetails.get(req.get('authorization'),req.query.role)))\n  router.post('/profiles/legal-details',handle((svc,req)=>svc.legalDetails.save(req.get('authorization'),req.body)))")
fs.writeFileSync(routes,s)
const profile='client/src/features/auth/ClientProfile.jsx'
s=fs.readFileSync(profile,'utf8')
s="import {PrivateLegalEditors} from './PrivateLegalEditors.jsx'\n"+s
const a=s.indexOf('<section className="cp-panel"><h3>{role===\'Empresa\'?\'Identificación privada del representante\'')
const b=s.indexOf('<ProfileDetailsEditor client={client} role={role}/>',a)
assert.ok(a>=0&&b>a,'Approved private identity placeholder not found')
s=s.slice(0,a)+'<PrivateLegalEditors client={client} role={role} group="personal"/>'+s.slice(b)
const c=s.indexOf('{provider&&<AccountPanel title={role===\'Empresa\'?\'Datos legales de la empresa\'')
const d=s.indexOf('</AccountPanel>}',c)
assert.ok(c>=0&&d>c,'Approved commercial placeholder not found')
s=s.slice(0,c)+'{provider&&<PrivateLegalEditors client={client} role={role} group="business"/>}'+s.slice(d+'</AccountPanel>}'.length)
fs.writeFileSync(profile,s)
console.log('MATCHTER_PRIVATE_LEGAL_ROUTES_WIRED_WITHOUT_CSS_CHANGES')
