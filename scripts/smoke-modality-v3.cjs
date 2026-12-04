const fs=require('node:fs'),assert=require('node:assert/strict'),{buildSync}=require('esbuild'),{JSDOM}=require('jsdom');
const out='scripts/.modality-v3-smoke.cjs';
try{
 buildSync({stdin:{contents:"export {ApprovedModalities,ProviderModalityInfo} from './client/src/features/contracts/ApprovedModalities.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:out,logLevel:'silent'});
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{ApprovedModalities,ProviderModalityInfo}=require('./.modality-v3-smoke.cjs');
 const render=(props)=>new JSDOM(renderToStaticMarkup(React.createElement(ApprovedModalities,{amount:100000,role:'Cliente',...props}))).window.document;
 const d=render({selectedBasic:true});assert.equal(d.querySelectorAll('.mr-plan').length,2);assert.match(d.body.textContent,/\$4\.990/);assert.match(d.querySelector('.premium').textContent,/Próximamente/);assert.match(d.querySelector('.premium').textContent,/Me gustaría contar con esta modalidad a futuro/);assert.equal(d.querySelector('.premium .mr-mode-selector'),null);assert.equal(d.querySelector('.premium .mr-price').textContent,'Próximamente');assert.match(d.querySelector('.premium').textContent,/Pago protegido/);assert.equal(d.querySelector('.mr-btn.navy').disabled,false);assert.equal(render({selectedBasic:false}).querySelector('.mr-btn.navy').disabled,true);assert.equal(render({interestRecorded:true}).querySelector('.premium button').disabled,true);assert.equal(render({role:'Empresa'}).querySelectorAll('.mr-plan').length,0);
 assert.match(renderToStaticMarkup(React.createElement(ProviderModalityInfo,{paid:true})),/\$0/);
 console.log('MATCHTER_APPROVED_ORIGINAL_MODALITIES_CLIENT_ONLY_OK');
}finally{fs.rmSync(out,{force:true})}
