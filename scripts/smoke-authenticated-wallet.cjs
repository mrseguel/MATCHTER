const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom'),{buildSync}=require('esbuild');
(async()=>{
 const output=path.resolve('scripts/.wallet-smoke-bundle.cjs');
 buildSync({stdin:{contents:"export {RealWallet} from './client/src/features/auth/RealWallet.jsx'",resolveDir:process.cwd(),loader:'jsx'},bundle:true,platform:'node',format:'cjs',loader:{'.css':'empty','.js':'jsx'},external:['react','react-dom','react-dom/client','react/jsx-runtime'],outfile:output,logLevel:'silent'});
 const dom=new JSDOM('<div id="root"></div>',{url:'https://matchter.example.invalid/',pretendToBeVisual:true});
 global.window=dom.window;global.document=dom.window.document;global.IS_REACT_ACT_ENVIRONMENT=true;
 const React=require('react'),{createRoot}=require('react-dom/client'),{RealWallet}=require(output),{act}=React;
 const calls=[],root=createRoot(document.getElementById('root'));let header=null,contract=null,closed=false;
 const movements=[{id:'pending',kind:'service_fee',projectTitle:'Obra QA',amountCLP:4990,status:'pending_demo',requestId:'project-qa',agreementVersion:1,contractRevision:1},{id:'recorded',kind:'service_fee',projectTitle:'Terraza QA',amountCLP:4990,status:'recorded_demo',requestId:'project-2',agreementVersion:1,contractRevision:1,recordedAt:'2026-12-01T12:00:00Z'}];
 global.fetch=async(url,opts)=>{calls.push({url,method:opts.method});assert.equal(opts.method,'GET');assert.match(url,/\/wallet\?role=Cliente$/);return{ok:true,json:async()=>({demo:true,realPaymentsEnabled:false,movements})}};
 const client={getJWTToken:async()=>'aaa.bbb.ccc'},wait=()=>new Promise(r=>setTimeout(r,20));
 const byText=t=>Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()===t);
 const click=async b=>{assert.ok(b,'Expected control');await act(async()=>{b.click();await wait()})};
 const back=async()=>{assert.ok(header?.back);await act(async()=>{header.back();await wait()})};
 try{
 await act(async()=>{root.render(React.createElement(RealWallet,{client,role:'Cliente',onBack:()=>closed=true,onHeaderChange:v=>header=v,onOpenContract:id=>contract=id}));await wait()});await act(wait);
 assert.equal(header.title,'Wallet');assert.match(document.body.textContent,/4.990/);assert.match(document.body.textContent,/Sin tarjetas vinculadas/);
 await click(byText('Conocer Pago Protegido'));assert.equal(header.title,'Pago protegido');assert.equal(document.querySelectorAll('.mw-protected-benefit').length,4);assert.equal(document.querySelectorAll('.mw-approved-protected li').length,3);
 await click(byText('Quiero esta modalidad'));assert.match(document.body.textContent,/No se ha registrado una solicitud real/);assert.equal(calls.length,1);
 await back();assert.equal(header.title,'Wallet');
 await click(byText('Administrar'));assert.equal(header.title,'Medios de pago');await click(byText('Agregar tarjeta'));assert.equal(header.title,'Agregar tarjeta');assert.ok(byText('Vincular tarjeta · próximamente').disabled);await back();assert.equal(header.title,'Medios de pago');await back();assert.equal(header.title,'Wallet');
 await click(byText('Ver pagos pendientes'));assert.equal(header.title,'Movimientos');assert.equal(document.querySelectorAll('.mw-movement').length,1);
 await click(document.querySelector('.mw-row'));assert.equal(header.title,'Detalle del movimiento');await click(byText('Ir al contrato'));assert.equal(contract,'project-qa');await back();assert.equal(header.title,'Movimientos');await back();await back();assert.equal(closed,true);
 assert.equal(calls.length,1);
 console.log('MATCHTER_APPROVED_WALLET_UI_FIXTURE_OK');
 }finally{await act(async()=>root.unmount());dom.window.close();fs.rmSync(output,{force:true})}
})().catch(e=>{console.error(e.stack);process.exit(1)});
