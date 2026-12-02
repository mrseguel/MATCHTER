// Apply only the two approved header edits to the preserved functional shell.
const fs=require('node:fs'),assert=require('node:assert/strict');
const p='client/src/features/auth/ProfileSwitch.jsx';
let source=fs.readFileSync(p,'utf8');
for(const [before,after] of [["swipe:'Explorar',favorites:","swipe:'Swipe',favorites:"],["<span className=\"logo\">Matchter{section!=='swipe'&&<small>{childHeader?.title||subtitle}</small>}</span>","<span className=\"logo\">Matchter<small>{childHeader?.title||subtitle}</small></span>"]]){
 assert.equal(source.split(before).length,2,'Unexpected Swipe header anchor');
 source=source.replace(before,()=>after);
}
fs.writeFileSync(p,source);
console.log('MATCHTER_SWIPE_HEADER_SUBTITLE_ONLY_OK');
