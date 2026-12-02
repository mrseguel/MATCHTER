// Only public fields explicitly returned by the authenticated SWIPE endpoint.
import {validCoverage} from './coverageModel.js'
// Future authenticated public-media contract: only an explicit HTTPS public portrait is eligible.
function publicPortrait(value){if(typeof value!=='string'||value.length>2048)return '';try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
export function publicSwipeCard(c){
 if(!c||typeof c.id!=='string'||typeof c.displayName!=='string')throw Error('Tarjeta no válida')
 return {id:c.id,name:c.displayName,role:c.role,city:c.city||'',specialty:c.specialty||'',bio:c.bio||'',workMode:c.workMode||'',saved:c.saved===true,...(publicPortrait(c.publicProfilePhotoUrl)?{publicProfilePhotoUrl:publicPortrait(c.publicProfilePhotoUrl)}:{}),...(c.identityVerificationStatus==='verified'?{identityVerified:true}:{}),...(validCoverage(c.coverageRadius)?{coverageRadius:c.coverageRadius}:{}),...(['available','limited','unavailable'].includes(c.availability)?{availability:c.availability}:{})}
}
export function swipeDirection(dx,dy){
 return Number.isFinite(dx)&&Number.isFinite(dy)&&Math.abs(dx)>110&&Math.abs(dx)>Math.abs(dy)*1.4?(dx>0?'like':'pass'):null
}
export function invitationDetails(values){
 return {projectTitle:String(values.projectTitle||'').trim(),description:String(values.description||'').trim(),specifications:String(values.specifications||'').trim(),location:String(values.location||'').trim(),budget:values.budget===''||values.budget==null?null:Number(values.budget),antecedents:String(values.antecedents||'').trim()}
}
