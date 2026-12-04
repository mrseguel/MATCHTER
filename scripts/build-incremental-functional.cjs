// Run in the preserved functional beta archive. Source revision is fetched and verified first.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const p='scripts/build-functional-qa.cjs',s=fs.readFileSync(p,'utf8'),anchor="require('./overlay-functional-qa.cjs');"
assert.equal(s.split(anchor).length,2)
const paths=["client/src/features/auth/chatMilestoneModel.mjs","client/src/features/auth/chatMilestoneModel.test.mjs","client/src/features/auth/ChatMilestones.jsx","client/src/features/auth/chatMilestones.css","server/src/projectCoordination.js","server/src/projectWorkflow.js","scripts/smoke-message-context.cjs","scripts/smoke-chat-options.cjs","client/src/features/projects/projectDashboard.mjs","client/src/features/projects/projectDashboard.test.mjs","server/src/projectDossierService.js","server/src/chatReceipts.test.js","scripts/patch-common-back.cjs","server/src/swipeMediaService.js","server/src/swipeMediaService.test.js","server/src/messagesService.js","client/src/features/auth/SwipeMedia.jsx","client/src/features/auth/swipeMedia.css","scripts/patch-swipe-media.cjs","scripts/patch-swipe-header.cjs","client/src/features/projects/MyProjects.jsx","client/src/features/auth/PublicSwipeProjects.jsx","client/src/features/auth/ProviderCoverage.jsx","client/src/features/auth/providerCoverage.css","client/src/features/auth/coverageModel.js","client/src/features/auth/coverageModel.test.js","client/src/features/auth/ProviderAvailability.jsx","client/src/features/auth/providerAvailability.css","server/src/swipeService.js","server/src/swipeService.test.js","server/src/authPreviewRoutes.js","client/src/features/auth/localityPoints.js","client/src/features/auth/localityDistance.js","client/src/features/auth/localityDistance.test.js","client/src/features/auth/ProfileReputation.jsx","client/src/features/auth/profileReputation.css","client/src/features/auth/ClientProfile.jsx","client/src/features/auth/clientProfile.css","client/src/features/auth/messageSources.css","client/src/features/auth/walletApproved.css","scripts/smoke-authenticated-wallet.cjs","scripts/smoke-authenticated-shell.cjs","client/src/features/auth/RealMessages.jsx","client/src/features/auth/RealMyProjects.jsx","client/src/features/projects/myProjects.css","client/src/features/auth/RealSwipe.jsx","client/src/features/auth/SwipeRealVisual.jsx","client/src/features/auth/swipeVisualModel.js","client/src/features/auth/swipeVisualModel.test.js","client/src/features/auth/swipeReal.css","client/src/components/RequestForm.jsx","scripts/smoke-authenticated-swipe.cjs","scripts/patch-authenticated-appearance.cjs","client/src/features/settings/SwipeNavIcon.jsx","client/src/features/settings/swipe-play-navigation.css","client/src/features/auth/functionalNavigation.css","server/src/walletHistory.js","server/src/walletReceipt.js","server/src/walletHistory.test.js","client/src/features/auth/RealWallet.jsx","client/src/features/auth/walletReceiptPdf.js","server/src/sandboxPaymentAttempts.js","server/src/sandboxPaymentReconciliation.js","server/src/sandboxNotificationInbox.js","server/src/sandboxProviderTransport.js","server/src/sandboxPaymentLab.js","server/src/sandboxWebhookVerification.js","server/src/sandboxMpOrders.js","server/src/sandboxAuthenticatedCheckout.js","server/src/sandboxMpOrders.test.js","server/src/sandboxOrdersInbox.test.js","server/src/unifiedSandboxFees.js","server/src/unifiedSandboxFeeAdapters.js","server/src/unifiedSandboxFees.test.js","server/src/betaOrdersRegression.test.js","server/src/t11WriteGuards.js","server/src/t11WriteGuards.test.js","server/src/projectAgreement.js","server/src/projectContractDemo.js","server/src/projectStageDemo.js","server/src/directStagePaymentService.js","server/src/stageEvidenceService.js","server/src/projectReviewDemo.js","server/src/t11ClaimOpening.js","server/src/t11ClaimOpening.test.js","server/src/t11UrgentProtection.js","server/src/t11UrgentProtection.test.js","client/public/revision-t11.html","client/src/features/auth/RealProjectAgreement.jsx","client/src/features/auth/agreementApproved.css","client/src/features/auth/RealContractDemo.jsx","client/src/features/auth/RealStageDemo.jsx","client/src/features/auth/RealProjectReview.jsx","client/src/features/contracts/projectModalityPolicy.mjs","client/src/features/contracts/projectModalityPolicy.test.mjs","client/src/features/contracts/projectPlanEntry.mjs","client/src/features/contracts/projectPlanEntry.test.mjs","scripts/smoke-agreement-approved.cjs","client/src/features/contracts/ApprovedModalities.jsx","client/src/features/contracts/modalityOriginal.css","client/src/features/contracts/modalityPresentation.css","server/src/serviceFeeDemo.js","server/src/projectContractDemo.test.js","scripts/smoke-modality-v3.cjs","client/src/features/auth/dossierDownloadPolicy.js","server/src/myProjectsSummary.js","server/src/myProjectsSummary.test.js","client/src/features/auth/projectConsultationModel.mjs","client/src/features/auth/projectConsultationModel.test.mjs","client/src/features/auth/ProjectConsultationIntro.jsx","client/src/features/auth/ProjectCoordinationView.jsx","client/src/features/auth/projectConsultation.css","client/src/features/auth/dossierDownloadPolicy.test.js","server/src/myProjectsService.js","server/src/dualStageProgress.js","server/src/dualStageProgress.test.js","client/src/features/auth/DualStageProgress.jsx","client/src/features/auth/dualStageProgress.css","client/src/features/auth/DirectStagePanel.jsx","client/src/features/auth/ProjectConsultationViews.jsx","server/src/stageClaimIntake.js","client/src/features/auth/StageClaimsPanel.jsx","scripts/smoke-dual-progress.cjs"]
fs.writeFileSync(p,s.replace(anchor,()=>anchor+"\nfor(const p of "+JSON.stringify(paths)+")fsQA.copyFileSync('.matchter-functional-source/'+p,p);\nrequire('./patch-authenticated-appearance.cjs');\nrequire('./patch-swipe-header.cjs');\nrequire('./patch-swipe-media.cjs');\nrequire('./patch-common-back.cjs').apply("+JSON.stringify(paths)+");"))
// The preserved archive used to reinstall an older PDF library inside the build.
// Use the declared workspace dependencies installed before build; keep all regression checks.
const demoPath='scripts/build-demo.cjs';
const demo=fs.readFileSync(demoPath,'utf8');
const obsolete=/execFileSync\('npm',\['install','--no-save','--package-lock=false','jspdf@(?:3\.0\.4|4\.2\.1)','jsdom@26\.1\.0'\],\{stdio:'inherit'\}\);/g;
assert.equal([...demo.matchAll(obsolete)].length,1,'Expected legacy dependency installation');
fs.writeFileSync(demoPath,demo.replace(obsolete,()=>"require.resolve('jspdf');require.resolve('jsdom');console.log('MATCHTER_DECLARED_TEST_DEPENDENCIES_OK');"));
execFileSync(process.execPath,[p],{stdio:'inherit'})
for(const p of paths)assert.equal(fs.readFileSync(p,'utf8'),fs.readFileSync('.matchter-functional-source/'+p,'utf8'),p)
for(const p of ['client/src/features/auth/DossierOfferCards.jsx','client/src/features/projects/MyProjects.jsx','server/src/dossierCatalog.js','server/src/paymentProviderContracts.js','server/src/dossierSandboxCheckout.js'])assert.equal(fs.readFileSync(p,'utf8'),fs.readFileSync('.matchter-functional-source/'+p,'utf8'),p)
execFileSync(process.execPath,['--test','server/src/walletHistory.test.js','server/src/dossierCatalog.test.js','server/src/betaOrdersRegression.test.js','server/src/unifiedSandboxFees.test.js','server/src/dossierSandboxCheckout.test.js','server/src/sandboxProviderTransport.test.js','server/src/swipeService.test.js','server/src/swipeMediaService.test.js','server/src/chatReceipts.test.js'],{stdio:'inherit'})
const profileSource=fs.readFileSync('client/src/features/auth/ProfileSwitch.jsx','utf8');
assert.match(profileSource,/<IconNavigation functional availableTabs=/);
assert.match(profileSource,/mensajes:\(\)=>goPrimary\('messages'\)/);
assert.match(profileSource,/<RealMessages embedded onThreadChange=/);
assert.match(profileSource,/primary&&!childHeader&&!messageDepth&&<IconNavigation/);
assert.match(profileSource,/mt-shared-header/);
assert.match(fs.readFileSync('client/src/features/auth/RealMessages.jsx','utf8'),/return embedded\?list:<Overlay/);
assert.match(fs.readFileSync('client/src/features/auth/RealMessages.jsx','utf8'),/Todos los mensajes/);
assert.match(fs.readFileSync('client/src/features/projects/myProjects.css','utf8'),/color:var\(--tx,#13202d\)/);
assert.match(profileSource,/if\(availableTabs.includes\(key\)\)navigation\[key\]/);
assert.doesNotMatch(profileSource,/className="mt-real-nav"/);
assert.match(profileSource,/<SettingsPanel mode=\{appearance\}/);
assert.match(profileSource,/onWallet=\{walletEnabled\?/);
assert.match(profileSource,/<ProfileDetailsEditor/);
assert.match(profileSource,/RealMyProjects/);
assert.match(profileSource,/RealWallet/);
assert.match(profileSource,/RealMessages/);
const appearanceSource=fs.readFileSync('client/src/features/settings/Appearance.jsx','utf8');
assert.match(appearanceSource,/functional\?items\.map/);
assert.match(appearanceSource,/aria-disabled=\{unavailable\|\|undefined\}/);
assert.match(appearanceSource,/if\(unavailable\)return/);
assert.match(appearanceSource,/walletAvailable/);
assert.match(appearanceSource,/SwipeNavIcon as FunctionalSwipeIcon/);
assert.match(appearanceSource,/\['explorar',FunctionalSwipeIcon,'Explorar'\]/);
assert.match(fs.readFileSync('client/src/features/settings/swipe-play-navigation.css','utf8'),/mn-play-glint/);
execFileSync(process.execPath,['--test','client/src/features/auth/swipeVisualModel.test.js','client/src/features/auth/localityDistance.test.js','client/src/features/auth/coverageModel.test.js'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/smoke-authenticated-swipe.cjs'],{stdio:'inherit'});
execFileSync(process.execPath,['--test','client/src/features/projects/projectDashboard.test.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/smoke-authenticated-shell.cjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/smoke-authenticated-wallet.cjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/smoke-chat-options.cjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/smoke-message-context.cjs'],{stdio:'inherit'});
execFileSync(process.execPath,['--test','client/src/features/auth/chatMilestoneModel.test.mjs','server/src/projectWorkflow.test.js','server/src/projectCoordination.test.js'],{stdio:'inherit'});
execFileSync(process.execPath,['--test','server/src/t11WriteGuards.test.js','server/src/t11ClaimOpening.test.js','server/src/t11UrgentProtection.test.js'],{stdio:'inherit'});
execFileSync(process.execPath,['--test','client/src/features/contracts/projectModalityPolicy.test.mjs','client/src/features/contracts/projectPlanEntry.test.mjs'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/smoke-agreement-approved.cjs'],{stdio:'inherit'});
execFileSync(process.execPath,['--test','server/src/projectContractDemo.test.js','server/src/serviceFeeDemo.test.js'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/smoke-modality-v3.cjs'],{stdio:'inherit'});
execFileSync(process.execPath,['--test','client/src/features/auth/projectConsultationModel.test.mjs','server/src/myProjectsSummary.test.js'],{stdio:'inherit'});
execFileSync(process.execPath,['--test','server/src/dualStageProgress.test.js','server/src/directStageTracking.test.js','server/src/directStageService.test.js'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/smoke-dual-progress.cjs'],{stdio:'inherit'});
console.log('MATCHTER_AUTHENTICATED_APPROVED_NAV_OK');
console.log('MATCHTER_AUTHENTICATED_PROFILE_SETTINGS_OK');
console.log('MATCHTER_FUNCTIONAL_BETA_INCREMENT_2_OK '+JSON.stringify({approvedDossierUI:true,originalProjectModule:true,sharedSandboxMotor:true,portedFiles:paths.length,realPayment:false}))
