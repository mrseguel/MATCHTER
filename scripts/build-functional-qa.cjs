// Merge the functional contract text without replacing the approved demo's signature/payment gates.
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const original=fs.readFileSync('scripts/build-demo.cjs','utf8');
const needle="execFileSync(process.execPath,['--test'";
if(original.split(needle).length!==2)throw Error('Unexpected old functional build script');
const overlay=`const fsQA=require('node:fs'),modelQA='client/src/features/contracts/model.js';
const generatedQA=fsQA.readFileSync(modelQA,'utf8');
require('./overlay-functional-qa.cjs');
for(const p of ["server/src/dossierCatalog.js","server/src/dossierCatalog.test.js","server/src/projectDossierService.js","client/src/features/auth/dossierDownloadPolicy.js","client/src/features/auth/dossierDownloadPolicy.test.js","client/src/features/auth/ProjectDossierPanel.jsx","client/src/features/auth/DossierPermanentAccess.jsx","client/src/features/auth/DossierTestOrderPanel.jsx","client/src/features/auth/DossierOfferCards.jsx","client/src/features/projects/MyProjects.jsx","client/src/features/auth/RealMyProjects.jsx","client/src/features/auth/dossierDownload.js","client/src/features/auth/RealContractDemo.jsx","client/src/features/auth/PaymentMethodChoice.jsx","server/src/dossierTestOrders.js","server/src/dossierMethodPolicy.js","server/src/dossierMethodPolicy.test.js","server/src/messagesService.js","server/src/authPreviewRoutes.js","client/src/features/auth/dossierCheckout.css"])fsQA.copyFileSync('.matchter-functional-source/'+p,p);
fsQA.copyFileSync('.matchter-functional-source/scripts/khipu-sandbox-probe.mjs','scripts/khipu-sandbox-probe.mjs');
const functionalQA=fsQA.readFileSync(modelQA,'utf8');
const markerQA='export function documentTerms(';
if(generatedQA.split(markerQA).length!==2||functionalQA.split(markerQA).length!==2||!generatedQA.includes('export const bothNotaryFeesPaid=')||!generatedQA.includes('export function payNotaryFee('))throw Error('Contract model integration mismatch');
fsQA.writeFileSync(modelQA,generatedQA.split(markerQA)[0]+markerQA+functionalQA.split(markerQA)[1]);
console.log('MATCHTER: preserved generated notary fee and signature gates; merged approved contractual terms only.');
`;
const script=original.replace(needle,()=>overlay+'\n'+needle);
fs.writeFileSync('scripts/build-functional-qa-generated.cjs',script);
execFileSync(process.execPath,['scripts/build-functional-qa-generated.cjs'],{stdio:'inherit'});
// Run all client test modules, including functional auth and document policy tests not in the old glob.
function tests(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?tests(dir+'/'+e.name):e.name.endsWith('.test.js')?[dir+'/'+e.name]:[])}
const extra=tests('client/src').sort();if(!extra.some(p=>p.endsWith('/dossierDownloadPolicy.test.js')))throw Error('Functional tests missing');
execFileSync(process.execPath,['--test',...extra],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
