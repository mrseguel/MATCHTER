const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{createHash}=require('node:crypto'),path=require('node:path');
assert.ok(fs.readFileSync('client/dist/index.html','utf8').includes('index-bPVUV-ZG.js'),'Expected exact previous beta');
function snap(dir,out={}){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())snap(p,out);else if(e.isFile())out[p]=createHash('sha256').update(fs.readFileSync(p)).digest('hex')}return out}
const before={...snap('client/src'),...snap('server/src')};
const dir='client/src/features/auth/experience';
for(const f of ['PublicIdentityScreen.jsx','socialProfiles.css','socialProfileApi.js'])fs.copyFileSync('scripts/social-profile-source/'+f,dir+'/'+f);
for(const f of ['socialProfilesService.js','socialProfilesService.test.js'])fs.copyFileSync('scripts/social-profile-source/'+f,'server/src/'+f);
function edit(p,fn){fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8')))}
function once(s,a,b){assert.equal(s.split(a).length,2,'Expected unique anchor: '+a);return s.replace(a,()=>b)}
edit('server/src/authPreviewRoutes.js',s=>{
 s=once(s,"import {createHomeExperienceService} from './homeExperience.js'","import {createHomeExperienceService} from './homeExperience.js'\nimport {createSocialProfilesService} from './socialProfilesService.js'");
 s=once(s,'homeExperience:createHomeExperienceService({db:pool,verifyIdentity}),','homeExperience:createHomeExperienceService({db:pool,verifyIdentity}),socialProfiles:createSocialProfilesService({db:pool,verifyIdentity}),');
 const anchor="  router.get('/profiles/home',handle((svc,req)=>svc.homeExperience.get(req.get('authorization'))))";
 return once(s,anchor,anchor+"\n  router.get('/profiles/social',handle((s,r)=>s.socialProfiles.get(r.get('authorization'),r.query.profileId)))\n  router.post('/profiles/social',handle((s,r)=>s.socialProfiles.save(r.get('authorization'),r.body)))\n  router.get('/profiles/social/photo',handle((s,r)=>s.socialProfiles.photo(r.get('authorization'),r.query)))\n  router.post('/profiles/social/photo',handle((s,r)=>s.socialProfiles.savePhoto(r.get('authorization'),r.body)))\n  router.post('/profiles/social/follow',handle((s,r)=>s.socialProfiles.follow(r.get('authorization'),r.body)))\n  router.post('/profiles/social/highlight',handle((s,r)=>s.socialProfiles.saveHighlight(r.get('authorization'),r.body)))\n  router.get('/profiles/social/search',handle((s,r)=>s.socialProfiles.search(r.get('authorization'),r.query.q)))\n  router.get('/profiles/social/public',async(req,res)=>{try{const svc=dependencies.service||configuredService();return res.json(await svc.socialProfiles.publicGet(req.query.profileId))}catch(e){return res.status(e instanceof AuthError?e.status:503).json({message:e instanceof AuthError?e.message:'Perfil no disponible'})}})\n  router.get('/profiles/social/public/photo',async(req,res)=>{try{const svc=dependencies.service||configuredService();return res.json(await svc.socialProfiles.publicPhoto(req.query))}catch(e){return res.status(e instanceof AuthError?e.status:503).json({message:e instanceof AuthError?e.message:'Fotografía no disponible'})}})");
});
edit('client/src/features/auth/ProfileSwitch.jsx',s=>{
 s="import {PublicIdentityScreen} from './experience/PublicIdentityScreen.jsx'\nimport {ApprovedProfileSelector} from './experience/ApprovedHomeExperience.jsx'\n"+s;
 s=once(s," const [accountTab,setAccountTab]=useState('private')"," const [accountTab,setAccountTab]=useState('private')\n const [identityTarget,setIdentityTarget]=useState(null)");
 s=once(s,"const primary=['swipe','messages','projects','profile'].includes(section)","const primary=['swipe','messages','projects','profile','social','professional-public'].includes(section)");
 s=once(s,"const accountRoutes={personal:'private',professional:'private','public-profile':'public','provider-card':'publish','account-data':'private'}","const accountRoutes={personal:'private',professional:'private','provider-card':'publish','account-data':'private'};if(next==='public-profile'){setIdentityTarget(null);next='social'}");
 s=once(s,"profile:'Mi perfil',settings:'Ajustes'","profile:'Mi cuenta',social:'Perfil social','professional-public':'Perfil profesional','identity-visitor':'Perfil social',settings:'Ajustes'");
 s=once(s," const roleMenu="," const openIdentity=(id,kind='social')=>{if(!id)return;setIdentityTarget({id,kind});openChild('identity-visitor')};\n const identitySelect=kind=>{setIdentityTarget(null);goPrimary(kind==='account'?'profile':kind==='professional'?'professional-public':'social')};\n const roleMenu=");
 s=once(s,"{section==='home-preferences'?","{['social','professional-public','identity-visitor'].includes(section)&&data?<PublicIdentityScreen key={active+':'+(section==='identity-visitor'?identityTarget?.id||'visitor':'own')} client={client} role={active} session={session} targetId={section==='identity-visitor'?identityTarget?.id:null} initialTab={section==='professional-public'?'professional':section==='identity-visitor'?identityTarget?.kind||'social':'social'} onAccount={()=>goPrimary('profile')} onTabChange={section==='identity-visitor'?undefined:identitySelect} onBack={backSection}/>:section==='home-preferences'?");
 const main=' data-adn-screen={section}>';
 s=once(s,main,main+"{section==='profile'&&data&&<ApprovedProfileSelector owner professional={active!=='Cliente'} value=\"account\" onChange={identitySelect}/>}");
 const rx=/<RealSwipe\b/g;assert.ok([...s.matchAll(rx)].length>=2);s=s.replace(rx,'<RealSwipe onOpenIdentity={openIdentity}');
 s=once(s,"projectsEnabled:myProjectsEnabled,onInitial:","projectsEnabled:myProjectsEnabled,professionalEnabled:active!=='Cliente',onInitial:");
 return s;
});
edit('client/src/features/auth/RealSwipe.jsx',s=>{
 s=once(s,'export function RealSwipe({client,role,onOpenMessages,','export function RealSwipe({client,role,onOpenMessages,onOpenIdentity,');
 s=once(s,'<SwipeRealCard client={client} role={role} card={c}','<SwipeRealCard onIdentity={onOpenIdentity&&!c.project?()=>onOpenIdentity(c.id):undefined} client={client} role={role} card={c}');
 // Keep original Ver perfil completo and Ver portafolio destinations unchanged.
 return s;
});
edit('client/src/features/auth/SwipeRealVisual.jsx',s=>{
 const original=s;
 const pairs=[
 ['function ProfilePortrait({card})','function ProfilePortrait({card,onIdentity})'],
 ['<div className="av sw-live-avatar">','<div className="av sw-live-avatar" {...identityActivation(onIdentity)}>'],
 ['const initials=name=>','const identityActivation=fn=>fn?{role:"button",tabIndex:0,"data-no-swipe":true,"aria-label":"Ver perfil social",onClick:fn,onKeyDown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();fn()}}}:{};\nconst initials=name=>'],
 ['card:source,onAct,onOpen,onPortfolio,','card:source,onAct,onOpen,onPortfolio,onIdentity,'],
 ["<ProfilePortrait key={card.id+':'+(card.publicProfilePhotoUrl||'')} card={card}/>","<ProfilePortrait key={card.id+':'+(card.publicProfilePhotoUrl||'')} card={card} onIdentity={onIdentity}/>"],
 ['<b>{card.name}</b>{!project&&card.identityVerified','<b {...identityActivation(onIdentity)}>{card.name}</b>{!project&&card.identityVerified']
 ];
 for(const [a,b] of pairs)s=once(s,a,b);
 let restored=s;for(const [a,b] of pairs.slice().reverse())restored=once(restored,b,a);
 assert.equal(restored,original,'Swipe structure must remain byte-identical except activation attributes');
 console.log('MATCHTER_SWIPE_ORIGINAL_STRUCTURE_RESTORED');
 return s;
});
edit(dir+'/useHomeExperience.js',s=>{
 s=once(s,"const toSection={swipe:'swipe',projects:'projects',account:'profile'}","const toSection={swipe:'swipe',projects:'projects',account:'profile',social:'social',professional:'professional-public'}");
 s=once(s,"const fromSection={swipe:'swipe',projects:'projects',profile:'account'}","const fromSection={swipe:'swipe',projects:'projects',profile:'account',social:'social','professional-public':'professional'}");
 s=once(s,'section,projectsEnabled,onInitial','section,projectsEnabled,professionalEnabled,onInitial');
 s=s.replaceAll("['swipe','account',...(","['swipe','account','social',...(professionalEnabled?['professional']:[]),...(");
 return s;
});
const after={...snap('client/src'),...snap('server/src')};
const expected=[...['PublicIdentityScreen.jsx','socialProfiles.css','socialProfileApi.js','useHomeExperience.js'].map(f=>dir+'/'+f),'server/src/socialProfilesService.js','server/src/socialProfilesService.test.js','server/src/authPreviewRoutes.js','client/src/features/auth/ProfileSwitch.jsx','client/src/features/auth/RealSwipe.jsx','client/src/features/auth/SwipeRealVisual.jsx'].sort();
assert.deepEqual([...new Set([...Object.keys(before),...Object.keys(after)])].filter(p=>before[p]!==after[p]).sort(),expected);
console.log('MATCHTER_PUBLIC_IDENTITY_SCOPED_DIFF_OK');
execFileSync(process.execPath,['--test','server/src/socialProfilesService.test.js'],{stdio:'inherit'});
require('./apply-final-social-refinements.cjs');
require('./apply-highlight-gallery.cjs');
execFileSync(process.execPath,['scripts/smoke-social-profile.cjs'],{stdio:'inherit'});
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
assert.ok(fs.readdirSync('client/dist/assets').some(f=>f.endsWith('.js')&&fs.readFileSync('client/dist/assets/'+f,'utf8').includes('Un nuevo creador está por llegar')));
console.log('MATCHTER_PUBLIC_IDENTITY_PREVIEW_BUILD_OK');
