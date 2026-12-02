import test from 'node:test'
import assert from 'node:assert/strict'
import {publicSwipeCard,swipeDirection,invitationDetails} from './swipeVisualModel.js'
test('public projection never invents or exposes private identity, media, ratings or availability',()=>{
 const c=publicSwipeCard({id:'id',displayName:'Proveedor QA',role:'Profesional',city:'Temuco',specialty:'Electricidad',saved:true,privateEmail:'private',rating:5,verified:true,img:'fake'})
 assert.deepEqual(c,{id:'id',name:'Proveedor QA',role:'Profesional',city:'Temuco',specialty:'Electricidad',bio:'',workMode:'',saved:true})
 assert.throws(()=>publicSwipeCard({id:'id'}))
})
test('approved swipe threshold is directional and ignores vertical gestures',()=>{
 assert.equal(swipeDirection(111,0),'like');assert.equal(swipeDirection(-111,0),'pass')
 for(const [x,y] of [[110,0],[-110,0],[140,110],[0,200],[NaN,0]])assert.equal(swipeDirection(x,y),null)
})
test('request fields map to the existing server contract, without client-supplied ownership or status',()=>{
 const d=invitationDetails({projectTitle:' Obra ',description:' Descripción ',location:' Temuco ',budget:'4990',status:'accepted',ownerId:'other'})
 assert.deepEqual(d,{projectTitle:'Obra',description:'Descripción',specifications:'',location:'Temuco',budget:4990,antecedents:''})
 assert.equal(invitationDetails({budget:''}).budget,null)
})

test('only explicitly public portrait and completed verification fields are projected',()=>{
 const c={id:'qa',displayName:'QA',role:'Maestro o contratista'};
 assert.equal(publicSwipeCard({...c,publicProfilePhotoUrl:'https://example.invalid/avatar.png',identityVerificationStatus:'verified'}).publicProfilePhotoUrl,'https://example.invalid/avatar.png');
 assert.equal(publicSwipeCard({...c,identityVerificationStatus:'verified'}).identityVerified,true);
 for(const url of ['javascript:alert(1)','data:image/png;base64,AA','http://example.invalid/avatar','https://user:pass@example.invalid/avatar'])assert.equal(publicSwipeCard({...c,publicProfilePhotoUrl:url}).publicProfilePhotoUrl,undefined);
 assert.equal(publicSwipeCard({...c,identityVerificationStatus:'pending',verified:true}).identityVerified,undefined);
})

test('public reputation accepts only valid aggregate values, never generic ratings or private demo reviews',()=>{
 const c={id:'qa',displayName:'QA',role:'Maestro o contratista'};
 assert.deepEqual(publicSwipeCard({...c,publicReputation:{average:4.5,count:20,privateReviews:['private']}}).reputation,{average:4.5,count:20});
 assert.deepEqual(publicSwipeCard({...c,publicReputation:{average:null,count:0}}).reputation,{average:null,count:0});
 for(const value of [{average:6,count:20},{average:0,count:0},{average:4.5,count:-1},{average:4.5,count:0},{average:'4.5',count:20},{average:4.5,count:1.2}])assert.equal(publicSwipeCard({...c,publicReputation:value}).reputation,undefined);
 assert.equal(publicSwipeCard({...c,rating:4.5,reviewCount:20}).reputation,undefined);
})
