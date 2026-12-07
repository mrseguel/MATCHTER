const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const original=fs.readFileSync('client/dist/index.html','utf8');
assert.ok(original.includes('/assets/index-ayjE4lsY.js')&&original.includes('/assets/index-CWjvX3qA.css')&&original.includes('matchter-approved-splash'),'Exact approved baseline required');
function snap(dir,out={}){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())snap(p,out);else if(e.isFile())out[p]=createHash('sha256').update(fs.readFileSync(p)).digest('hex')}return out}
const before={...snap('client/src'),...snap('server/src')};
const names=['homeExperienceModel.js','ApprovedHomeExperience.jsx','homeExperience.css','homeExperienceModel.test.js','homeExperienceApi.js','homeExperienceApi.test.js','useHomeExperience.js'];
const clientDir='client/src/features/auth/experience';
fs.mkdirSync(clientDir,{recursive:true});
for(const name of names)fs.copyFileSync('scripts/home-experience-source/'+name,clientDir+'/'+name);
for(const name of ['homeExperience.js','homeExperience.test.js'])fs.copyFileSync('scripts/home-experience-source/'+name,'server/src/'+name);
function edit(file,fn){const src=fs.readFileSync(file,'utf8');fs.writeFileSync(file,fn(src))}
function once(s,a,b){assert.equal(s.split(a).length,2,'Expected unique anchor: '+a);return s.replace(a,()=>b)}
edit('server/src/authPreviewRoutes.js',s=>{
 s=once(s,"import {createProfileDetailsService} from './profileDetails.js'","import {createProfileDetailsService} from './profileDetails.js'\nimport {createHomeExperienceService} from './homeExperience.js'");
 s=once(s,'details:createProfileDetailsService({db:pool,verifyIdentity}),','details:createProfileDetailsService({db:pool,verifyIdentity}),homeExperience:createHomeExperienceService({db:pool,verifyIdentity}),');
 const anchor="  router.get('/profiles/details',handle((svc,req)=>svc.details.get(req.get('authorization'),req.query.role)))";
 return once(s,anchor,anchor+"\n  router.get('/profiles/home',handle((svc,req)=>svc.homeExperience.get(req.get('authorization'))))\n  router.post('/profiles/home',handle((svc,req)=>svc.homeExperience.save(req.get('authorization'),req.body)))\n  router.post('/profiles/home/last',handle((svc,req)=>svc.homeExperience.remember(req.get('authorization'),req.body)))");
});
edit('client/src/features/auth/ProfileSwitch.jsx',s=>{
 s="import {ApprovedHomeSettings} from './experience/ApprovedHomeExperience.jsx'\nimport {useHomeExperience} from './experience/useHomeExperience.js'\nimport {LayoutDashboard as HomeLayoutIcon} from 'lucide-react'\n"+s;
 s=once(s,"settings:'Ajustes',","settings:'Ajustes','home-preferences':'Pantalla de inicio',");
 const a=" const roleMenu=";
 s=once(s,a," const homeExperience=useHomeExperience({client,accountId:profile.id,ready:!!data,section,projectsEnabled:myProjectsEnabled,onInitial:next=>goPrimary(next)})\n const homeSettingsLink=<button type=\"button\" className=\"ms-row\" onClick={()=>{setGlobalPanel(null);openChild('home-preferences')}}><HomeLayoutIcon size={20}/><span>Pantalla de inicio</span><ChevronRight size={16}/></button>\n"+a);
 s=once(s,"{section==='project-notifications'?renderProjectNotices(false):","{section==='home-preferences'?homeExperience.preference?<ApprovedHomeSettings value={homeExperience.preference.startSection} available={homeExperience.available} onSave={homeExperience.save}/>:<p role={homeExperience.error?'alert':'status'}>{homeExperience.error||'Consultando pantalla de inicio…'}</p>:section==='project-notifications'?renderProjectNotices(false):");
 // Both entry points use the same settings destination, never a duplicate form.
 const settings="<SettingsPanel mode={appearance}";
 assert.equal(s.split(settings).length,3,'Expected both settings entry points');
 s=s.split(settings).join("<>{homeSettingsLink}"+settings);
 // Close the fragment immediately following each self-closing SettingsPanel.
 const pattern=/<SettingsPanel mode=\{appearance\}[^]*?\/>/g;
 assert.equal([...s.matchAll(pattern)].length,2);
 s=s.replace(pattern,m=>m+'</>');
 return s;
});
edit(clientDir+'/ApprovedHomeExperience.jsx',s=>once(s,"<small>{copy}</small></span><span className=\"mx-radio\"","<small>{copy}{key!=='last'&&!available.includes(key)?' · En integración':''}</small></span><span className=\"mx-radio\""));
const after={...snap('client/src'),...snap('server/src')};
const expected=[...names.map(n=>clientDir+'/'+n),'server/src/homeExperience.js','server/src/homeExperience.test.js','server/src/authPreviewRoutes.js','client/src/features/auth/ProfileSwitch.jsx'].sort();
const changed=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(p=>before[p]!==after[p]).sort();
assert.deepEqual(changed,expected);
console.log('MATCHTER_HOME_EXPERIENCE_SCOPED_DIFF_OK');
execFileSync(process.execPath,['--test',clientDir+'/homeExperienceModel.test.js',clientDir+'/homeExperienceApi.test.js','server/src/homeExperience.test.js'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/smoke-approved-home-experience.cjs'],{stdio:'inherit'});
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
assert.ok(fs.readFileSync('client/dist/index.html','utf8').includes('matchter-approved-splash'));
const assets=fs.readdirSync('client/dist/assets');
assert.ok(assets.filter(x=>x.endsWith('.js')).some(x=>fs.readFileSync('client/dist/assets/'+x,'utf8').includes('/api/auth-preview/profiles/home')));
assert.ok(assets.filter(x=>x.endsWith('.css')).some(x=>fs.readFileSync('client/dist/assets/'+x,'utf8').includes('mx-home-settings')));
console.log('MATCHTER_HOME_EXPERIENCE_PREVIEW_OK');
