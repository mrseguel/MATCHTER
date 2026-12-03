const fs=require('node:fs'),assert=require('node:assert/strict'),{buildSync}=require('esbuild'),{JSDOM}=require('jsdom');
const out='scripts/.agreement-approved-smoke.cjs';
try{
 buildSync({stdin:{contents:"export {AgreementCards,AgreementNext} from './client/src/features/auth/RealProjectAgreement.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:out,logLevel:'silent'});
 const React=require('react'),{renderToStaticMarkup}=require('react-dom/server'),{AgreementCards,AgreementNext}=require('./.agreement-approved-smoke.cjs');
 const agreement={version:1,confirmed:{client:'2026-12-03',provider:null},data:{title:'Instalación de porcelanato',scope:'Especificaciones QA',start:'2026-12-01',end:'2026-12-05',stages:[['Porcelanato','2026-12-05',100000,100,'Materiales QA']]}};
 const dom=new JSDOM(renderToStaticMarkup(React.createElement(AgreementCards,{agreement,providerLabel:'Empresa'}))).window.document;
 assert.equal(dom.querySelectorAll('.mt-ag-card').length,3);assert.equal(dom.querySelectorAll('details.mt-ag-stage').length,1);assert.match(dom.body.textContent,/\$100\.000 CLP/);assert.match(dom.body.textContent,/Conforme/);assert.match(dom.body.textContent,/Pendiente/);assert.match(dom.body.textContent,/no avance ejecutado/);
 assert.doesNotMatch(dom.body.textContent,/Actualizar/);
 const next=title=>renderToStaticMarkup(React.createElement(AgreementNext,{workflow:{agreement,next:{target:title==='Pagar etapa 1'?'stages':'contract',title,waiting:false}},onNavigate:()=>{},documents:[['contract','Contrato escrito',true]]}));
 assert.match(next('Pagar etapa 1'),/Pago total de los trabajos/);assert.match(next('Pagar etapa 1'),/no a la tarifa contractual/);assert.match(next('Pagar tarifa MATCHTER'),/seguimiento y respaldo son gratuitos/);assert.doesNotMatch(next('Pagar tarifa MATCHTER'),/Pago total de los trabajos/);
 const css=fs.readFileSync('client/src/features/auth/swipeMedia.css','utf8');assert.match(css,/\.mt-message-frame\.mt-message-text \.mt-message-press-target \.msg\.me\{background:#142e50/);
 for(const p of ['RealProjectAgreement','RealContractDemo','RealStageDemo','RealMyProjects','RealProjectReview'])assert.doesNotMatch(fs.readFileSync('client/src/features/auth/'+p+'.jsx','utf8'),/>Actualizar(?: contrato)?<\/button>/);
 console.log('MATCHTER_AGREEMENT_APPROVED_CARDS_AND_CHAT_COLORS_OK');
}finally{fs.rmSync(out,{force:true})}
