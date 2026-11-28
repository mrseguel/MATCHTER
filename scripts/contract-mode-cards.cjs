const fs=require('node:fs');
const file='client/src/features/contracts/ContractFormal.jsx';
let s=fs.readFileSync(file,'utf8');
if(!s.includes('import {ContractModeCards}')){
 s="import {ContractModeCards} from './ContractModeCards.jsx';\n"+s;
 const line=s.split('\n').find(x=>x.includes('!locked&&<div className="ct-options">'));
 if(!line||!line.includes('act(()=>choose(job,actor?.id,mode,terms))')||line.includes("Continuar sin contrato escrito"))throw Error('Expected written-only contract choices after legacy patches');
 s=s.replace(line," {!locked&&<ContractModeCards selected={f?.mode} onSelect={mode=>{if(act(()=>choose(job,actor?.id,mode,terms))){setConsent(false);setFront(false);setBack(false);setDrawn(false)}}}/>}");
 s=s.replace('Tarifa ilustrativa de autorización notarial; no es una cotización definitiva. Cada parte paga desde Wallet después de registrar su firma de prueba.','Monto ficticio de la simulación histórica. En el servicio definitivo el proveedor notarial cotiza y cobra directamente; no es un cobro de MATCHTER.');
 s=s.replace('Pagar mi parte · $16.745 CLP','Simular pago externo · $16.745 CLP');
 fs.writeFileSync(file,s);
}
const smoke='scripts/smoke-browser.cjs';let test=fs.readFileSync(smoke,'utf8');
const old="if(!find(/Firmar contrato simple[\\s\\S]*Sin costo/))throw Error('Free simple label missing');if(!find(/Firmar y autorizar ante notario[\\s\\S]*16\\.745/))throw Error('Notary price missing');await click(find(/^Firmar y autorizar ante notario/));if(!rootEl.textContent.includes('$33.490 CLP'))throw Error('Notary fee details missing');await click(find(/^Firmar contrato simple/));";
if(test.includes(old)){test=test.replace(old,"if(!rootEl.textContent.includes('Validez legal en Chile')||!rootEl.textContent.includes('Servicio externo a MATCHTER'))throw Error('Approved contract cards missing');await click(find(/^Seleccionar contrato con autorización notarial/));if(!rootEl.textContent.includes('$33.490 CLP'))throw Error('Demo notary fee details missing');await click(find(/^Seleccionar contrato simple/));");test=test.replace('if(!find(/^Firmar y autorizar ante notario/))','if(!find(/^Seleccionar contrato con autorización notarial/))');fs.writeFileSync(smoke,test)}
console.log('Approved contract cards: legal validity, external notary, no live charges.');
