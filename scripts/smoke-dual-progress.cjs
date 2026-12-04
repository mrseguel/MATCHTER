const fs=require('node:fs'),assert=require('node:assert/strict'),{buildSync}=require('esbuild'),{JSDOM}=require('jsdom');
const out='scripts/.dual-progress-smoke.cjs';
try{buildSync({stdin:{contents:"export {DualStageProgress,ProjectProgressRings} from './client/src/features/auth/DualStageProgress.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty'},external:['react','react-dom','react/jsx-runtime'],outfile:out,logLevel:'silent'});
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{DualStageProgress,ProjectProgressRings}=require('./.dual-progress-smoke.cjs');
const stage={stageNo:1,title:'Porcelanato',date:'2026-12-05',startedAt:'2026-12-03',acceptedAt:null,estimates:{client:{id:'c',progressPercent:65,at:'2026-12-03'},provider:{id:'p',progressPercent:80,at:'2026-12-03'}},estimateHistory:[]};
function render(side,t=stage){return new JSDOM(renderToStaticMarkup(React.createElement(DualStageProgress,{state:{stages:[t],currentStage:1,progressBySide:{client:65,provider:80}},side,context:{},busy:false}))).window.document}
for(const side of ['client','provider']){const d=render(side);assert.equal(d.querySelectorAll('.mt-dual-stage .mt-dual-ring').length,2);assert.match(d.body.textContent,/65%/);assert.match(d.body.textContent,/80%/);assert.match(d.body.textContent,/Avances no coinciden/);assert.equal([...d.querySelectorAll('button')].filter(b=>b.textContent.includes('Editar mi porcentaje')).length,1);assert.equal(d.querySelector('.mt-dual-stage .mt-dual-person:nth-child('+(side==='client'?1:2)+') button').textContent.trim(),'Editar mi porcentaje')}
const d=new JSDOM(renderToStaticMarkup(React.createElement(ProjectProgressRings,{values:{client:70,provider:70}}))).window.document;assert.match(d.body.textContent,/Ambas partes coinciden/);assert.equal(d.querySelectorAll('svg.mt-dual-ring').length,2);
assert.doesNotMatch(render('client',{...stage,acceptedAt:'2026-12-04'}).body.textContent,/Editar mi porcentaje/);
console.log('MATCHTER_APPROVED_DUAL_PROGRESS_RINGS_AND_ROLE_UI_OK');
}finally{fs.rmSync(out,{force:true})}
