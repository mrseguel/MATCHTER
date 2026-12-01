// Run in the preserved functional beta archive. Source revision is fetched and verified first.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const p='scripts/build-functional-qa.cjs',s=fs.readFileSync(p,'utf8'),anchor="require('./overlay-functional-qa.cjs');"
assert.equal(s.split(anchor).length,2)
const paths=["client/src/features/settings/SwipeNavIcon.jsx","client/src/features/settings/swipe-play-navigation.css","client/src/features/auth/functionalNavigation.css","server/src/walletHistory.js","server/src/walletReceipt.js","server/src/walletHistory.test.js","client/src/features/auth/RealWallet.jsx","client/src/features/auth/walletReceiptPdf.js","server/src/sandboxPaymentAttempts.js","server/src/sandboxPaymentReconciliation.js","server/src/sandboxNotificationInbox.js","server/src/sandboxProviderTransport.js","server/src/sandboxPaymentLab.js","server/src/sandboxWebhookVerification.js","server/src/sandboxMpOrders.js","server/src/sandboxAuthenticatedCheckout.js","server/src/sandboxMpOrders.test.js","server/src/sandboxOrdersInbox.test.js","server/src/unifiedSandboxFees.js","server/src/unifiedSandboxFeeAdapters.js","server/src/unifiedSandboxFees.test.js","server/src/betaOrdersRegression.test.js"]
fs.writeFileSync(p,s.replace(anchor,()=>anchor+"\nfor(const p of "+JSON.stringify(paths)+")fsQA.copyFileSync('.matchter-functional-source/'+p,p);"))
execFileSync(process.execPath,[p],{stdio:'inherit'})
for(const p of paths)assert.equal(fs.readFileSync(p,'utf8'),fs.readFileSync('.matchter-functional-source/'+p,'utf8'),p)
for(const p of ['client/src/features/auth/DossierOfferCards.jsx','client/src/features/projects/MyProjects.jsx','server/src/dossierCatalog.js','server/src/paymentProviderContracts.js','server/src/dossierSandboxCheckout.js'])assert.equal(fs.readFileSync(p,'utf8'),fs.readFileSync('.matchter-functional-source/'+p,'utf8'),p)
execFileSync(process.execPath,['--test','server/src/walletHistory.test.js','server/src/dossierCatalog.test.js','server/src/betaOrdersRegression.test.js','server/src/unifiedSandboxFees.test.js','server/src/dossierSandboxCheckout.test.js','server/src/sandboxProviderTransport.test.js'],{stdio:'inherit'})
const profileSource=fs.readFileSync('client/src/features/auth/ProfileSwitch.jsx','utf8');
assert.match(profileSource,/className="nav community-nav mt-approved-nav"/);
assert.match(profileSource,/disabled=\{blocked\|\|!data\|\|!navigation\[key\]\}/);
assert.doesNotMatch(profileSource,/className="mt-real-nav"/);
assert.match(profileSource,/APPROVED_NAV\.map/);
assert.match(profileSource,/RealMyProjects/);
assert.match(profileSource,/RealWallet/);
assert.match(profileSource,/RealMessages/);
console.log('MATCHTER_AUTHENTICATED_APPROVED_NAV_OK');
console.log('MATCHTER_FUNCTIONAL_BETA_INCREMENT_2_OK '+JSON.stringify({approvedDossierUI:true,originalProjectModule:true,sharedSandboxMotor:true,portedFiles:paths.length,realPayment:false}))
