// Apply only to visual source, after legacy beta assembly and before its final build.
// Exact known dark blue values only; do not recolor verification, awards, status,
// photographs, transparent orange panels or video overlays. Welcome color only.
const fs=require('node:fs'),path=require('node:path');
const navyPattern=/#(?:081522|0b1f5c|18283a|162333|17283a|101a32|17213a|081128|09162e|091827|182333|17202c)([0-9a-f]{2})?\b/gi;
let changed=0;
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){
 const file=path.join(dir,e.name);if(e.isDirectory()){walk(file);continue}
 if(!/\.(css|jsx|js)$/.test(e.name)||/\.test\./.test(e.name))continue;
 const s=fs.readFileSync(file,'utf8'),next=s.replace(navyPattern,(_,a='')=>'#13202d'+a);
 if(next!==s){fs.writeFileSync(file,next);changed++}
}}
walk('client/src');
// The approved welcome's image, SVG geometry, motion and orange accents stay intact.
for(const file of ['client/public/matchter-welcome.css','client/public/matchter-welcome.js']){
 let s=fs.readFileSync(file,'utf8'),next=s.replace(navyPattern,(_,a='')=>'#13202d'+a);
 if(file.endsWith('.css'))next=next.replace('linear-gradient(180deg,#13202d 0%,#13202d 24%,#13202d 72%)','linear-gradient(180deg,#13202d 0%,#202d3a 24%,#13202d 72%)');
 if(next!==s){fs.writeFileSync(file,next);changed++}
}
const file='client/src/features/settings/appearance.css';let s=fs.readFileSync(file,'utf8');
const marker='/* MATCHTER: canonical brand navy, identical to the welcome background. */';
if(!s.includes(marker)){s+='\n'+"/* MATCHTER: canonical brand navy, identical to the welcome background. */\n:root{--brand-navy:#13202d;--n:var(--brand-navy);--tx:var(--brand-navy)}\n:root[data-matchter-theme=dark]{--bg:var(--brand-navy);--card:#202d3a;--tx:#f3f4f6;--mut:#b5bbc5;--line:#30404e;--soft:#302016;--n:#f3f4f6}\n[data-matchter-theme=dark] .mn-nav:not(.mn-video){background:var(--bg);border-color:var(--line)}\n[data-matchter-theme=dark] .mn-nav:not(.mn-video) .mn-tooltip,[data-matchter-theme=dark] .mn-gear-tip{background:var(--card);border-color:var(--line);color:var(--tx)}\n[data-matchter-theme=dark] .mn-nav:not(.mn-video) .mn-tooltip:after{border-color:var(--line)}\n[data-matchter-theme=dark] .rp-stats,[data-matchter-theme=dark] .emp-tabs,[data-matchter-theme=dark] .emp-platform,[data-matchter-theme=dark] .emp-card-requirements{background:var(--card);border-color:var(--line)}\n[data-matchter-theme=dark] .mn-nav:not(.mn-video) .mn-swipe-icon .mn-swipe-front-card{fill:var(--bg)}\n[data-matchter-theme=dark] .mp-root{--mp-navy-ink:#e0e8ef}\n[data-matchter-theme=dark] .mp-root .mp-actions button{border-color:var(--line)}\n[data-matchter-theme=dark] .mp-root .mp-primary{background:#13202d;border:1px solid #8396a8;color:#fff}\n/* Feed video and its independent high-contrast controls retain black.\n   Neutral lighter surfaces in dark mode are navy-derived, not a second brand color. */\n";fs.writeFileSync(file,s)}
console.log('MATCHTER_NAVY #13202d applied to '+changed+' files; dark-mode token overrides installed; semantic colors, artwork and motion preserved.');
