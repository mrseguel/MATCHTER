import {jsPDF} from 'jspdf'
const isContract=c=>c?.demo===true&&c.legalDocument===false&&typeof c.digest==='string'&&/^[a-f0-9]{64}$/.test(c.digest)&&c.confirmed?.client&&c.confirmed?.provider&&Array.isArray(c.terms?.clauses)
export function buildProjectDocument(input){
 const c=input?.contract,dossier=input?.format==='matchter-project-dossier-demo-v1'
 if(!isContract(c)||!dossier&&input?.format!=='matchter-signed-contract-demo-v1'||dossier&&(input.demo!==true||input.realPaymentsEnabled!==false||input.financialCustody!==false||!Array.isArray(input.stages)))throw Error('Documento de prueba no válido')
 const pdf=new jsPDF({format:'a4',unit:'mm'});let y=20
 function line(v,size=10,bold=false){pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);for(const text of pdf.splitTextToSize(String(v).replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' '),170)){if(y>275){pdf.addPage();y=20}pdf.text(text,20,y);y+=size*.45+2}y+=3}
 pdf.setTextColor(230,112,35);line('MATCHTER',22,true);pdf.setTextColor(30,30,30)
 line(dossier?'EXPEDIENTE DE RESPALDO · SIMULACIÓN':'CONTRATO DE PRUEBA',16,true)
 line('SIN VALIDEZ LEGAL · NO ACREDITA PAGOS REALES',11,true)
 line('Proyecto: '+c.terms.project);line('Versión: '+c.agreementVersion+'.'+c.contractRevision);line('Huella registrada: '+c.digest)
 line(c.terms.title,12,true)
 for(const clause of c.terms.clauses){if(!Array.isArray(clause)||clause.length!==2)throw Error('Cláusula no válida');line(clause[0],11,true);line(clause[1])}
 line('Firma de prueba del cliente: '+c.confirmed.client);line('Firma de prueba del prestador: '+c.confirmed.provider)
 if(c.mode==='notary')line('Autorización notarial simulada: '+(c.notaryAuthorizedAt||'Pendiente'))
 if(dossier){
 line(input.stageNo?'Etapa '+input.stageNo:'Resumen del proyecto completo',12,true)
 for(const stage of input.stages){line(stage.stageNo+'. '+stage.title+' · '+stage.progressPercent+' % · '+stage.status,11,true);for(const e of stage.history)line(e.action+' · '+new Date(e.at).toISOString()+(e.progressPercent==null?'':' · '+e.progressPercent+' %'))}
 for(const claim of input.claimReferences||[])line('Referencia reclamo: '+claim.id+' · etapa '+claim.stageNo)
 line(input.limitations)
 }
 return new Uint8Array(pdf.output('arraybuffer'))
}
