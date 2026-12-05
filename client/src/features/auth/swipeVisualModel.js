// Only public fields explicitly returned by the authenticated SWIPE endpoint.
import {validCoverage} from './coverageModel.js'
// Future authenticated public-media contract: only an explicit HTTPS public portrait is eligible.
function publicPortrait(value){if(typeof value!=='string'||value.length>2048)return '';try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
// Only aggregate reputation explicitly published by the trusted server, never private demo reviews.
function publicReputation(value){
 if(!value||typeof value!=='object'||!Number.isSafeInteger(value.count)||value.count<0)return null;
 if(value.count===0)return value.average===null?{count:0,average:null}:null;
 return typeof value.average==='number'&&Number.isFinite(value.average)&&value.average>=1&&value.average<=5?{count:value.count,average:value.average}:null;
}
export function publicSwipeCard(c){
 if(!c||typeof c.id!=='string'||typeof c.displayName!=='string')throw Error('Tarjeta no válida')
 return {id:c.id,name:c.displayName,role:c.role,city:c.city||'',specialty:c.specialty||'',bio:c.bio||'',workMode:c.workMode||'',saved:c.saved===true,...(c.qaReputation?.qa===true&&publicReputation(c.qaReputation)?{qaReputation:{...publicReputation(c.qaReputation),qa:true,reviews:Array.isArray(c.qaReputation.reviews)?c.qaReputation.reviews:[]}}:{}),...(publicReputation(c.publicReputation)?{reputation:publicReputation(c.publicReputation)}:{}),...(publicPortrait(c.publicProfilePhotoUrl)?{publicProfilePhotoUrl:publicPortrait(c.publicProfilePhotoUrl)}:{}),...(c.identityVerificationStatus==='verified'?{identityVerified:true}:{}),...(validCoverage(c.coverageRadius)?{coverageRadius:c.coverageRadius}:{}),...(['available','limited','unavailable'].includes(c.availability)?{availability:c.availability}:{})}
}
export function swipeDirection(dx,dy){
 return Number.isFinite(dx)&&Number.isFinite(dy)&&Math.abs(dx)>110&&Math.abs(dx)>Math.abs(dy)*1.4?(dx>0?'like':'pass'):null
}
export function invitationDetails(values){
 return {projectTitle:String(values.projectTitle||'').trim(),description:String(values.description||'').trim(),specifications:String(values.specifications||'').trim(),location:String(values.location||'').trim(),budget:values.budget===''||values.budget==null?null:Number(values.budget),antecedents:String(values.antecedents||'').trim()}
}
