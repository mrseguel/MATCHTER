import test from 'node:test'
import assert from 'node:assert/strict'
import {demoProjectSummary} from './features/projects/myProjectsModel.js'
test('pago y notaría no implican avance, modalidad Premium ni recepción',()=>{const p=demoProjectSummary({id:'x',project:'Obra',signed:true,notarized:true,paid:3,stages:[['Obra','fecha',100]]},{name:'Contraparte'});assert.equal(p.plan,null);assert.equal(p.progress,null);assert.equal(p.final,false);assert.equal(p.state,'En ejecución');assert.equal(p.amount,100)})
test('match sin contrato está en formalización',()=>{assert.equal(demoProjectSummary({id:'x',signed:false}).state,'En formalización')})
test('recepción explícita permite estado finalizado',()=>{const p=demoProjectSummary({id:'x',signed:true,stages:[['Obra','fecha',100]],receivedStages:1,receivedConforme:true,physicalProgress:100,individualPlan:'Básico'});assert.equal(p.final,true);assert.equal(p.plan,'Básico');assert.equal(p.progress,100)})
