const fs=require('node:fs'),assert=require('node:assert/strict');
function patch(path,a,b){const s=fs.readFileSync(path,'utf8');assert.equal(s.split(a).length,2,'Expected anchor: '+a);fs.writeFileSync(path,s.replace(a,()=>b))}
patch('server/src/app.js',"app.use(express.json({ limit: '1mb' }))","app.use('/api/auth-preview/profiles/social/highlight',express.json({ limit: '4mb' }));\napp.use(express.json({ limit: '1mb' }))");
patch('client/src/main.jsx',"const technical=new URLSearchParams(window.location.search).get('technical')==='1'","const params=new URLSearchParams(window.location.search),profile=params.get('perfil'),technical=params.get('technical')==='1'");
patch('client/src/main.jsx',"const screen=technical?","const screen=profile&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(profile)?import('./features/auth/experience/PublicGuestProfile.jsx'):technical?");
fs.copyFileSync('scripts/social-profile-source/PublicGuestProfile.jsx','client/src/features/auth/experience/PublicGuestProfile.jsx');
console.log('MATCHTER_HIGHLIGHT_CAROUSEL_AND_PUBLIC_SHARE_APPLIED');
