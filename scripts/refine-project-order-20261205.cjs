// Restrict this release to ordering the Todos view and exposing recorded completion time.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
function patch(p,a,b){const s=fs.readFileSync(p,'utf8');assert.equal(s.split(a).length,2,'Missing unique anchor: '+p);fs.writeFileSync(p,s.replace(a,()=>b))}
const summary='server/src/myProjectsSummary.js',dashboard='client/src/features/projects/projectDashboard.mjs';
patch(summary,' const weights=stages.map(s=>s[3]);',[
' // Closure time is the last recorded conforming reception, never the creation or rating date.',
' const completionTimes=final?tracked.map(s=>{const value=direct?s.acceptedAt:s.releasedAt;return value==null?NaN:new Date(value).getTime()}):[];',
' const completedAt=completionTimes.length&&completionTimes.every(Number.isFinite)?new Date(Math.max(...completionTimes)).toISOString():null;',
' const weights=stages.map(s=>s[3]);'
].join('\n'));
patch(summary,'date:row.createdAt,plan:','date:row.createdAt,completedAt,plan:');
patch(dashboard,' rows.sort((a,b)=>time(b)-time(a));',[
' // Only Todos changes: active Swipe, nonfinal contracts, withdrawn publications, finalized contracts.',
' // Keep withdrawn cards visible, but not ahead of available work. Preserve the original dedicated filters.',
" const group=r=>r.kind==='swipe'?(r.project.published===false?2:0):r.project.final?3:1;",
' const completionTime=r=>{const t=Date.parse(r.project.completedAt||"");return Number.isFinite(t)?t:-Infinity};',
" rows.sort((a,b)=>{if(filter!=='Todos')return time(b)-time(a);const g=group(a)-group(b);if(g)return g;if(group(a)===3){const x=completionTime(a),y=completionTime(b);if(x!==y)return y>x?1:-1;}return time(b)-time(a);});"
].join('\n'));
const dashTests='client/src/features/projects/projectDashboard.test.mjs';
fs.appendFileSync(dashTests,'\n'+[
"test('Todos groups active Swipe, ongoing work, withdrawn publications and completed projects by actual closure',()=>{",
" const contracts=[{id:'old-completed-today',final:true,date:'2026-10-01',completedAt:'2026-12-05T20:00:00Z'},{id:'new-completed-earlier',final:true,date:'2026-12-04',completedAt:'2026-12-04T20:00:00Z'},{id:'older-work',state:'En ejecución',date:'2026-11-01'},{id:'new-work',state:'En ejecución',date:'2026-12-05'},{id:'formal',state:'En formalización',date:'2026-11-15'},{id:'unknown-close',final:true,date:'2026-12-05'}];",
" const publications=[{id:'old-swipe',published:true,createdAt:'2026-11-01'},{id:'new-swipe',published:true,createdAt:'2026-12-01'},{id:'retired',published:false,createdAt:'2026-12-05'}];",
" const original=JSON.stringify([contracts,publications]),all=projectDashboard(contracts,publications);",
" assert.deepEqual(all.list.map(x=>x.project.id),['new-swipe','old-swipe','new-work','formal','older-work','retired','old-completed-today','new-completed-earlier','unknown-close']);",
" assert.deepEqual(all.filters,['Todos','Swipe','En ejecución','Finalizado']);assert.deepEqual(all.stats.map(x=>x.n),[9,3,2,3]);",
" assert.deepEqual(projectDashboard(contracts,publications,'Swipe').list.map(x=>x.project.id),['retired','new-swipe','old-swipe']);",
" assert.deepEqual(projectDashboard(contracts,publications,'En ejecución').list.map(x=>x.project.id),['new-work','older-work']);",
" assert.deepEqual(projectDashboard(contracts,publications,'Finalizado').list.map(x=>x.project.id),['unknown-close','new-completed-earlier','old-completed-today']);",
" assert.deepEqual(projectDashboard(contracts,null).list.map(x=>x.project.id),['new-work','formal','older-work','old-completed-today','new-completed-earlier','unknown-close']);",
" assert.equal(JSON.stringify([contracts,publications]),original);",
"});",
"test('missing or equal completion dates keep stable creation fallback without inventing closure',()=>{const c=[{id:'a',final:true,date:'2026-12-01'},{id:'b',final:true,date:'2026-12-02',completedAt:'invalid'},{id:'c',final:true,date:'2026-11-02',completedAt:'2026-12-03'}];assert.deepEqual(projectDashboard(c,[]).list.map(x=>x.project.id),['c','b','a'])});"
].join('\n')+'\n');
const summaryTests='server/src/myProjectsSummary.test.js';
fs.appendFileSync(summaryTests,'\n'+[
"test('direct closure uses latest conforming reception only on a fully finalized current contract',()=>{const args={row,actor,workflow:{...workflow,complete:true},tracking:{...tracking,stages:[{stageNo:1,acceptedAt:'2026-12-04T22:00:00Z'},{stageNo:2,acceptedAt:'2026-12-05T22:00:00Z'}]}};const p=projectListSummary(args);if(!p.final||p.completedAt!=='2026-12-05T22:00:00.000Z')throw Error(JSON.stringify(p));if(projectListSummary({...args,workflow:{...args.workflow,complete:false}}).completedAt!==null)throw Error('Nonfinal closure');if(projectListSummary({...args,tracking:{...args.tracking,contractRevision:9}}).completedAt!==null)throw Error('Stale closure')});",
"test('legacy closure uses actual release dates, invalid or missing dates remain unknown',()=>{const args={row,actor,workflow:{...workflow,complete:true},tracking:{...tracking,paymentMode:undefined,stages:[{stageNo:1,deliveredAt:'2026-11-01',releasedAt:new Date('2026-11-02T03:00:00Z')},{stageNo:2,deliveredAt:'2026-11-03',releasedAt:'2026-11-04T03:00:00Z'}]}};const p=projectListSummary(args);if(!p.final||p.completedAt!=='2026-11-04T03:00:00.000Z')throw Error(JSON.stringify(p));args.tracking.stages[1].releasedAt='unknown';const q=projectListSummary(args);if(!q.final||q.completedAt!==null)throw Error('Invented closure')});"
].join('\n')+'\n');
execFileSync(process.execPath,['--test',dashTests,summaryTests],{stdio:'inherit'});
console.log('MATCHTER_PROJECT_ORDER_AND_COMPLETION_TESTS_OK');
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
const html=fs.readFileSync('client/dist/index.html','utf8'),approved=fs.readFileSync('.matchter-functional-source/client/index.html','utf8');
const splash=/<div id="matchter-startup"[^>]*>[\s\S]*?<\/div>(?=\s*<div id="root")/,style=/<style id="matchter-approved-splash">[\s\S]*?<\/style>/;
assert.ok(approved.match(splash)&&approved.match(style));assert.equal(html.match(splash)?.[0],approved.match(splash)[0]);assert.equal(html.match(style)?.[0],approved.match(style)[0]);
console.log('MATCHTER_PROJECT_ORDER_BUILD_AND_SPLASH_OK');
