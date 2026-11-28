import test from 'node:test'
import {purchaseGrantDecisions} from './purchaseGrantDecisions.js'
const project={"id":"project1","clientProfileId":"client1","providerProfileId":"provider1","paymentMode":"protected","clientConsent":true,"providerConsent":true,"custodyVerified":true};
const order={"id":"order1","projectId":"project1","kind":"inspection","scopeId":"inspection1","currency":"CLP","totalCLP":20000,"environment":"live","approved":true,"contributions":[{"id":"ob1","profileId":"client1","amountCLP":20000}]};
const scope={"id":"inspection1","projectId":"project1","kind":"inspection"};
const receipt=(c=order.contributions[0],extra={})=>({orderId:order.id,obligationId:c.id,profileId:c.profileId,amountCLP:c.amountCLP,currency:"CLP",environment:"live",reconciled:true,paymentId:"pay-"+c.id,provider:"bank",status:"settled",...extra});
const run=(o=order,s=[receipt()],p=project,sc=scope)=>purchaseGrantDecisions({order:o,settlements:s,project:p,scope:sc});
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error("Assertion failed: "+JSON.stringify({a,b}))};
const rejects=f=>{let failed=false;try{f()}catch{failed=true}if(!failed)throw Error("Expected rejection")};
test("single payer receives only their own service entitlement",()=>{const r=run();eq(r.covered,true);eq(r.grants.map(g=>g.profileId),["client1"]);eq(r.grants[0].scopeId,"inspection1")})
test("no grant for quote acceptance or pending payment",()=>{eq(run(order,[]).covered,false);eq(run(order,[receipt(undefined,{status:"pending"})]).grants[0].status,"revoked")})
test("shared payment requires full funding and grants each contributor",()=>{const o={...order,contributions:[{id:"ob1",profileId:"client1",amountCLP:10000},{id:"ob2",profileId:"provider1",amountCLP:10000}]};const s=o.contributions.map(c=>receipt(c));eq(run(o,[s[0]]).covered,false);eq(run(o,s).grants.map(g=>[g.profileId,g.status]),[["client1","active"],["provider1","active"]])})
test("test money and mismatched reconciliation rejected",()=>{for(const x of [{environment:"sandbox"},{reconciled:false},{amountCLP:1},{profileId:"provider1"},{orderId:"other"},{currency:"USD"}])rejects(()=>run(order,[receipt(undefined,x)]));rejects(()=>run({...order,environment:"sandbox"}))})
test("refund and review do not activate rights",()=>{for(const status of ["refunded","reversed","review"])eq(run(order,[receipt(undefined,{status})]).covered,false)})
test("duplicate references or duplicate settlement require review",()=>{rejects(()=>run(order,[receipt(),receipt()]));rejects(()=>run(order,[receipt(),receipt(undefined,{paymentId:"other"})]))})
test("project, service and beneficiary cannot cross scopes",()=>{rejects(()=>run(order,[receipt()],project,{...scope,projectId:"other"}));rejects(()=>run({...order,contributions:[{...order.contributions[0],profileId:"outsider"}]}));rejects(()=>run({...order,totalCLP:20001}));rejects(()=>run(order,[receipt()],project,{...scope,cancelled:true}))})
test("premium needs bilateral consent and client participation",()=>{const o={...order,kind:"premium",scopeId:"project1"};eq(run(o).covered,true);for(const x of [{clientConsent:false},{providerConsent:false},{custodyVerified:false},{paymentMode:"direct"}])rejects(()=>run(o,[receipt()],{...project,...x}));const c={id:"ob1",profileId:"provider1",amountCLP:20000};rejects(()=>run({...o,contributions:[c]},[receipt(c)]))})
test("individual dossier grant does not become premium",()=>{const o={...order,kind:"dossier",scopeId:"project1"};eq(run(o).grants[0].kind,"dossier");eq(run(o).grants.length,1)})
