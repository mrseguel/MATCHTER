import test from 'node:test'
import assert from 'node:assert/strict'
import {documentPermissions} from './documentPermissions.js'
function grant(profileId,kind,scopeId){return {profileId,projectId:"project-1",kind,scopeId,status:"active",verified:true}}
function permit(profileId,type,extra={},grants=[]){return documentPermissions({actor:{profileId},project:{id:"project-1",clientProfileId:"c",providerProfileId:"p",paymentMode:"protected"},document:{id:"doc-1",projectId:"project-1",visibility:"shared",type,...extra},grants})}
const full={"view":true,"download":true,"print":true},read={"view":true,"download":false,"print":false},none={"view":false,"download":false,"print":false};
const eq=assert.deepEqual;
test("basic participants download signed contracts and agreements, not unsigned drafts",()=>{
  eq(permit("c","signed-contract",{executed:true}),full);
  eq(permit("p","signed-agreement",{executed:true}),full);
  eq(permit("p","binding-annex",{executed:true}),full);
  eq(permit("c","signed-agreement",{executed:false}),read);
 })
test("inspection payer alone downloads its specific report and annex",()=>{
  const g=grant("c","inspection","i1");
  eq(permit("c","inspection-report",{serviceId:"i1"},[g]),full);
  eq(permit("c","inspection-annex",{serviceId:"i1"},[g]),full);
  eq(permit("p","inspection-report",{serviceId:"i1"},[g]),read);
  eq(permit("c","inspection-report",{serviceId:"i2"},[g]),read);
  eq(permit("c","mediation-report",{serviceId:"i1"},[g]),read);
 })
test("mediation payer can download report but does not inherit a dossier; shared payment permits both",()=>{
  const g=grant("p","mediation","m1");
  eq(permit("p","mediation-report",{serviceId:"m1"},[g]),full);
  eq(permit("c","mediation-act",{serviceId:"m1"},[g]),read);
  eq(permit("p","case-dossier",{},[g]),none);
  eq(permit("c","mediation-act",{serviceId:"m1"},[g,grant("c","mediation","m1")]),full);
 })
test("premium is individual even when the project has protected payments",()=>{
  const g=grant("c","premium","project-1");
  eq(permit("c","project-dossier",{},[g]),full);
  eq(permit("p","project-dossier",{},[g]),none);
  eq(permit("p","payment-receipt",{},[g]),read);
  eq(permit("p","mediation-report",{},[g]),read);
  eq(permit("p","project-dossier",{},[g,grant("p","premium","project-1")]),full);
 })
test("purchased dossier allows individual export; no unpaid or refunded grant",()=>{
  const g=grant("p","dossier","project-1");
  eq(permit("p","case-dossier",{},[g]),full);
  eq(permit("p","payment-receipt",{},[g]),full);
  eq(permit("c","case-dossier",{},[g]),none);
  for(const bad of [{status:"pending"},{status:"revoked"},{verified:false},{projectId:"project-2"},{scopeId:"project-2"}])eq(permit("p","case-dossier",{},[{...g,...bad}]),none);
 })
test("required disclosure is document-specific, not a free dossier grant",()=>{
  const g=grant("p","required-disclosure","doc-1");
  eq(permit("p","inspection-report",{},[g]),full);
  eq(permit("p","inspection-report",{id:"doc-2"},[g]),read);
  eq(permit("p","project-dossier",{},[g]),none);
 })
test("nonparticipants, other projects, private materials and unknown types denied",()=>{
  const g=grant("c","premium","project-1");
  eq(permit("x","signed-contract",{executed:true},[grant("x","premium","project-1")]),none);
  eq(permit("c","payment-receipt",{projectId:"project-2"},[g]),none);
  eq(permit("c","mediation-report",{visibility:"private"},[g]),none);
  eq(permit("c","identity-document",{},[g]),none);
 })
