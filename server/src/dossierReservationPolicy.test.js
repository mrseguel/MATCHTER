import test from 'node:test'
import {dossierReservation,sameDossierReservation} from './dossierReservationPolicy.js'
const project={id:'p',clientProfileId:'c',providerProfileId:'m',stageCount:10,agreementVersion:2,contractRevision:3,formal:true,acceptedStages:[]},actor={profileId:'c'};
const run=(overrides={})=>dossierReservation({project,actor,grants:[],selection:'full',expectedPrice:7990,...overrides});
const eq=(a,b)=>{if(a!==b)throw Error('Expected '+b+' got '+a)},reject=f=>{let caught=false;try{f()}catch{caught=true}if(!caught)throw Error('Expected rejection')};
const grant=(kind,scopeId='p',profileId='c')=>({kind,scopeId,profileId,projectId:'p',status:'active',verified:true});
test('server catalog computes all full project tiers',()=>{for(const [n,price] of [[1,4990],[2,7990],[10,7990],[11,12990],[20,12990],[21,19990],[50,19990]])eq(run({project:{...project,stageCount:n},expectedPrice:price}).order.amountCLP,price)});
test('provisional stage reservation identifies exact revision and individual buyer',()=>{const r=run({selection:2,expectedPrice:4990});eq(r.order.scopeId,'stage:2:3:2');eq(r.order.profileId,'c');eq(r.offer.edition,'provisional');eq(r.offer.updatesIncluded,true)});
test('one-stage project is full dossier',()=>eq(run({project:{...project,stageCount:1},selection:1,expectedPrice:4990}).order.kind,'dossier'));
test('already covered by premium or complete dossier does not reserve',()=>{for(const kind of ['premium','dossier'])eq(run({grants:[grant(kind)],selection:2,expectedPrice:4990}).alreadyIncluded,true)});
test('stage entitlement does not cover other stages or other participant',()=>{eq(run({selection:2,expectedPrice:4990,grants:[grant('stage-dossier','stage:2:3:2')]}).alreadyIncluded,true);eq(run({selection:3,expectedPrice:4990,grants:[grant('stage-dossier','stage:2:3:2')]}).alreadyIncluded,false);eq(run({grants:[grant('premium','p','m')]}).alreadyIncluded,false)});
test('invalid scope, price, participant and nonformal contract rejected',()=>{for(const o of [{expectedPrice:1},{selection:51},{actor:{profileId:'outsider'}},{project:{...project,formal:false}}])reject(()=>run(o))});
test('test reservation does not activate live rights and detects stale revisions',()=>{const o=run().order;eq(o.environment,'sandbox');eq(o.realPayment,false);eq(o.downloadGranted,false);eq(sameDossierReservation(o,o),true);eq(sameDossierReservation(o,{...o,contractRevision:4}),false)});
