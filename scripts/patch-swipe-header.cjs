// Normalize the existing shared wordmark to exactly one subtitle, retaining its existing title resolution.
const fs=require('node:fs'),assert=require('node:assert/strict');
const p='client/src/features/auth/ProfileSwitch.jsx';
let source=fs.readFileSync(p,'utf8');
const anchor=/(<(?:span|div) className=["']logo["']>Matchter)([\s\S]*?)(<\/(?:span|div)>)/g;
const matches=[...source.matchAll(anchor)];
assert.equal(matches.length,1,'Expected exactly one shared Matchter wordmark');
const old=matches[0][2];
assert.ok(old.includes('subtitle')&&old.includes('<small>'),'Expected existing subtitle expression');
source=source.replace(anchor,(_,wordmark,body,end)=>wordmark+"<small>{section==='swipe'?'Swipe':childHeader?.title||subtitle}</small>"+end);
fs.writeFileSync(p,source);
console.log('MATCHTER_SWIPE_SINGLE_SUBTITLE_OK');
