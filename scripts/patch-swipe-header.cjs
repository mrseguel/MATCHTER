// Normalize the existing shared wordmark to exactly one subtitle, retaining its existing title resolution.
const fs=require('node:fs'),assert=require('node:assert/strict');
const p='client/src/features/auth/ProfileSwitch.jsx';
let source=fs.readFileSync(p,'utf8');
const anchor=/(<(?:span|div) className=["']logo["']>Matchter)([\s\S]*?)(<\/(?:span|div)>)/g;
const matches=[...source.matchAll(anchor)];
if(source.includes('className="sw-v3-logo"')){
 assert.equal(source.split('className="sw-v3-logo"').length,2,'Expected only one approved Swipe logo');
 console.log('MATCHTER_SWIPE_V3_HEADER_ALREADY_APPLIED');
}else{
assert.equal(matches.length,1,'Expected exactly one shared Matchter wordmark: '+source.split('\n').filter(l=>l.includes('className="logo"')).map(l=>l.slice(0,1600)).join(' | '));
const old=matches[0][2];
assert.ok(old.includes('subtitle')&&old.includes('<small>'),'Expected existing subtitle expression');
source=source.replace(anchor,(_,wordmark,body,end)=>wordmark.slice(0,-'Matchter'.length)+"{section==='swipe'?<><svg className=\"sw-v3-logo\" viewBox=\"0 0 30 30\" aria-hidden=\"true\"><rect x=\"4\" y=\"6\" width=\"14\" height=\"20\" rx=\"2.5\" fill=\"#ff790c\" transform=\"rotate(-12 11 16)\"/><g className=\"moving\"><rect x=\"12\" y=\"4\" width=\"14\" height=\"20\" rx=\"2.5\" fill=\"#ff9b48\" transform=\"rotate(9 19 14)\"/></g></svg><span>Swipe</span></>:<>Matchter<small>{childHeader?.title||subtitle}</small></>}"+end);
fs.writeFileSync(p,source);
}
console.log('MATCHTER_SWIPE_SINGLE_SUBTITLE_OK');
