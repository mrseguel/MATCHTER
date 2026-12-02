// Preserve the current shared header and add only the missing label on Swipe.
const fs=require('node:fs'),assert=require('node:assert/strict');
const p='client/src/features/auth/ProfileSwitch.jsx';
let source=fs.readFileSync(p,'utf8');
const anchor=/(<(?:span|div) className=["']logo["']>Matchter)/g;
assert.equal([...source.matchAll(anchor)].length,1,'Expected exactly one shared Matchter wordmark');
source=source.replace(anchor,(_,wordmark)=>wordmark+"{section==='swipe'&&<small>Swipe</small>}");
fs.writeFileSync(p,source);
console.log('MATCHTER_SWIPE_HEADER_SUBTITLE_ONLY_OK');
