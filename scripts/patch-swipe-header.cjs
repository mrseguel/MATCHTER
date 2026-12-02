// Restore just the missing small label in the actual preserved authenticated header.
const fs=require('node:fs'),assert=require('node:assert/strict');
const p='client/src/features/auth/ProfileSwitch.jsx';
let source=fs.readFileSync(p,'utf8');
const anchor=/<span className="logo">Matchter\{section\s*!==\s*['"]swipe['"]\s*&&\s*<small>\{childHeader\?\.title\|\|subtitle\}<\/small>\}<\/span>/g;
const matches=[...source.matchAll(anchor)];
if(matches.length===1){
 source=source.replace(anchor,()=>'<span className="logo">Matchter<small>{section===\'swipe\'?\'Swipe\':childHeader?.title||subtitle}</small></span>');
}else{
 // Earlier preserved shells differ from the Git mirror only in their subtitle expression.
 const tag=/<span className="logo">Matchter[\s\S]*?<\/span>/g;
 const candidates=[...source.matchAll(tag)];
 assert.equal(candidates.length,1,'Expected exactly one shared Matchter logo');
 const old=candidates[0][0];
 assert.ok(old.includes('<small>')&&old.includes('subtitle'),'Unexpected shared header expression');
 assert.match(old,/section\s*!==\s*['"]swipe['"]/);
 // Keep the existing title branch untouched and render only Swipe when it was hidden.
 source=source.replace(old,()=>old.replace('Matchter','Matchter{section===\'swipe\'&&<small>Swipe</small>}'));
}
fs.writeFileSync(p,source);
console.log('MATCHTER_SWIPE_HEADER_SUBTITLE_ONLY_OK');
