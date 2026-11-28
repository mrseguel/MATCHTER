import test from 'node:test'
import assert from 'node:assert/strict'
import {contractModeCopy as c,legalReference,legalLinks} from './contractModeCopy.js'
test('simple mode explains absence of notarial authorization and legal framework',()=>{assert.match(c.simple.description,/sin autorización de firmas ante notario/);assert.match(c.simple.legal,/19\.799/);assert.match(c.simple.legal,/1545/);assert.match(c.simple.evidence,/medio de prueba/);assert.equal(c.simple.cost,'Sin costos notariales')})
test('notarial costs are external and excluded from both plans',()=>{assert.match(c.notary.external,/cobrado directamente/);assert.match(c.notary.external,/no recibe comisiones ni ganancias/);assert.match(c.notary.cost,/no incluido en Básico ni Premium/);assert.doesNotMatch(c.notary.external,/\$|Wallet/)})
test('PDF reference does not imply a legal demo signature',()=>{assert.match(legalReference,/no constituye un contrato firmado/);assert.match(legalReference,/artículos 3 y 5/);assert.ok(Object.values(legalLinks).every(s=>s.startsWith('https://www.bcn.cl/')))})
