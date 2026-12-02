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

// Restore the approved bell beside Settings; the real Swipe portals both controls to the left.
function replaceHeaderOnce(a,b){assert.equal(source.split(a).length,2,'Shared header anchor: '+a);source=source.replace(a,()=>b)}
const rightSlot=/<span\b[^>]*\bref=\{setSwipeRight\}[^>]*\/\s*>/g;
const rightMatches=[...source.matchAll(rightSlot)];assert.equal(rightMatches.length,1,'Expected one right Swipe portal: '+source.split('\n').filter(l=>l.includes('setSwipeRight')).map(l=>l.slice(0,1800)).join(' | '));
const bellMarkup="{section==='swipe'&&<button type=\"button\" className=\"sw-header-control mt-notifications-bell\" aria-label=\"Notificaciones\" title=\"Notificaciones\" onClick={()=>openChild('case-notices')}><Bell size={22} strokeWidth={1.8}/>{completionEnabled&&unread>0&&<span className=\"mt-notifications-count\" aria-label={unread+' sin leer'}>{unread>99?'99+':unread}</span>}</button>}";
source=source.replace(rightSlot,()=>bellMarkup.slice("{section==='swipe'&&".length,-1));
replaceHeaderOnce(":section==='case-notices'&&completionEnabled?<CaseNotices key={active} client={client} role={active} onCount={setUnread} onBack={backSection}/>",":section==='case-notices'?completionEnabled?<CaseNotices key={active} client={client} role={active} onCount={setUnread} onBack={backSection}/>:<section className=\"mt-notifications-empty\"><Bell size={32} strokeWidth={1.5}/><h2>Notificaciones</h2><p>El centro de notificaciones aún está en integración.</p><p className=\"mut\">No hay notificaciones disponibles para mostrar.</p></section>");
replaceHeaderOnce("'case-notices':'Avisos'","'case-notices':'Notificaciones'");
fs.writeFileSync(p,source);
console.log('MATCHTER_SWIPE_HEADER_FILTERS_AND_BELL_OK');
