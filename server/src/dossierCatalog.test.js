import test from 'node:test'
import assert from 'node:assert/strict'
import {dossierOffer} from './dossierCatalog.js'
const project={"id":"p","stageCount":10,"agreementVersion":1,"contractRevision":2,"acceptedStages":[1],"final":false}
test("etapa finalizada a 4990",()=>assert.ok((()=>{const q=dossierOffer({project,stageNo:1});return q.available&&q.amountCLP===4990&&q.scopeId==="stage:1:2:1"})()))
test("etapa pendiente no vendible",()=>assert.ok((()=>!dossierOffer({project,stageNo:2}).available)()))
test("expediente completo solo al cierre",()=>assert.ok((()=>!dossierOffer({project}).available&&dossierOffer({project}).amountCLP===7990)()))
test("cierre de diez etapas a 7990",()=>assert.ok((()=>dossierOffer({project:{...project,final:true,acceptedStages:Array.from({length:10},(_,i)=>i+1)}}).available)()))
test("una etapa no genera doble producto",()=>assert.ok((()=>{const p={...project,stageCount:1,final:true};return dossierOffer({project:p,stageNo:1}).kind==="dossier"&&dossierOffer({project:p}).amountCLP===4990})()))
test("dos etapas 7990",()=>assert.ok((()=>dossierOffer({project:{...project,stageCount:2,acceptedStages:[1,2],final:true}}).amountCLP===7990)()))
test("cincuenta etapas 19990",()=>assert.equal(dossierOffer({project:{...project,stageCount:50}}).amountCLP,19990))
test("estado final sin recepciones no habilita",()=>assert.ok((()=>!dossierOffer({project:{...project,final:true}}).available)()))

test("límite de diez y once etapas",()=>{assert.equal(dossierOffer({project}).amountCLP,7990);assert.equal(dossierOffer({project:{...project,stageCount:11}}).amountCLP,19990)})
test("aviso de precio integral según tamaño, sin cambiar precio parcial",()=>{for(const n of [2,10,11,50]){const p={...project,stageCount:n};const q=dossierOffer({project:p,stageNo:1});assert.equal(q.amountCLP,4990);assert.equal(q.fullProjectPriceCLP,n<=10?7990:19990)}})
