// Reuse the exact approved dossier offer panel inside the project detail.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const file='client/src/features/auth/RealMyProjects.jsx',original=fs.readFileSync(file,'utf8');
const preserved=['client/src/features/auth/ProjectDossierPanel.jsx','client/src/features/auth/DossierOfferCards.jsx','client/src/features/auth/dossierDownloadPolicy.js','client/src/features/auth/dossierCheckout.css','client/src/features/auth/dossierOffer.css','client/src/features/auth/DossierPermanentAccess.jsx'].map(p=>[p,fs.readFileSync(p,'utf8')]);
const anchor="import {DossierEntryCard} from './ProjectDossierScreen.jsx'";
assert.equal(original.split(anchor).length,2);
let s=original.replace(anchor,anchor+"\nimport {ProjectDossierPanel} from './ProjectDossierPanel.jsx'");
const entry='<DossierEntryCard key={p.id} onOpen={()=>setDocument({project:p,target:\'dossier\'})}/>';
assert.equal(s.split(entry).length,2);
// The original panel owns authenticated offer retrieval, purchase state and download permissions.
// Formal projects get the full approved panel. Before formalization keep the existing contextual entry.
s=s.replace(entry,"p.formal?<ProjectDossierPanel key={JSON.stringify([role,p.id])} client={client} role={role} requestId={p.id}/>:<DossierEntryCard key={p.id} onOpen={()=>setDocument({project:p,target:'dossier'})}/>");
fs.writeFileSync(file,s);
for(const [p,before] of preserved){assert.equal(fs.readFileSync(p,'utf8'),before,'Approved assembled dossier component, stylesheet or policy changed: '+p)}
assert.ok(fs.readFileSync('client/src/features/auth/ProjectDossierScreen.jsx','utf8').includes('<ProjectDossierPanel'));
console.log('MATCHTER_ORIGINAL_DOSSIER_PANEL_REUSED_OK');
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
const html=fs.readFileSync('client/dist/index.html','utf8'),approved=fs.readFileSync('.matchter-functional-source/client/index.html','utf8');
const splash=/<div id="matchter-startup"[^>]*>[\s\S]*?<\/div>(?=\s*<div id="root")/,style=/<style id="matchter-approved-splash">[\s\S]*?<\/style>/;
assert.ok(approved.match(splash)&&approved.match(style));assert.equal(html.match(splash)?.[0],approved.match(splash)[0]);assert.equal(html.match(style)?.[0],approved.match(style)[0]);
console.log('MATCHTER_ORIGINAL_DOSSIER_BUILD_AND_SPLASH_OK');
