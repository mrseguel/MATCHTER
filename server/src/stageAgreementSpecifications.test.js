import test from 'node:test'
import {validateAgreementAction} from './projectAgreement.js'
import {documentTerms} from '../../client/src/features/contracts/model.js'
const a={title:'Terraza',scope:'Construcción conforme al alcance acordado.',start:'2027-01-01',end:'2027-01-10',totalAmount:1000,stages:[['Base','2027-01-10',1000,100]]}
const validate=stages=>validateAgreementAction({action:'propose',expectedVersion:0,data:{...a,stages}}).data
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Different values')}
test('existing four-field agreements are preserved',()=>eq(validate(a.stages),a))
test('optional specifications preserved in accepted proposal and contract text',()=>{const v=validate([[...a.stages[0],'  Hormigón acordado  ']]);eq(v.stages[0][4],'Hormigón acordado');const terms=documentTerms({project:v.title,scope:v.scope,startDate:v.start,endDate:v.end},{name:'Cliente'},{name:'Prestador'},v.stages);if(!terms.clauses[1][1].includes('Etapa 1 · Base: Hormigón acordado'))throw Error('Missing specifications')})
test('invalid or excessive details rejected, empty omitted',()=>{for(const value of [null,123,'x'.repeat(1201)]){let rejected=false;try{validate([[...a.stages[0],value]])}catch(e){rejected=e.status===400}if(!rejected)throw Error('Accepted invalid details')}eq(validate([[...a.stages[0],'  ']]),a)})
