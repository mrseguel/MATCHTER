import {jsPDF} from 'jspdf'
import {zipSync} from 'fflate'
const clean=v=>String(v??'').replace(/[\x00-\x08\x0b-\x1f\x7f]/g,' ').replace(/[\u202a-\u202e\u2066-\u2069]/g,'')
const dates=v=>v?new Date(v).toLocaleString('es-CL',{timeZone:'America/Santiago'}):'No registrado'
const money=v=>v==null?'No registrado':Number(v).toLocaleString('es-CL',{style:'currency',currency:'CLP'})
const status={reported:'Informado por participante',confirmed:'Confirmado por contraparte (no bancario)',observed:'Con observación',released:'Liberado por entidad financiera',demo:'Simulación',pending:'Sin pago acreditado'}
const labels={contracts:'Contratos',coordination:'Visitas y cotizaciones',milestones:'Hitos',stages:'Etapas',payments:'Pagos',claims:'Reclamos',mediation:'Mediación',inspection:'Inspección técnica',attachments:'Archivos',stageEvidence:'Evidencias de avance',communications:'Comunicaciones',closure:'Cierre'}
function validate(r){if(r?.format!=='matchter-project-dossier-v1'||!r.project?.id||!Array.isArray(r.files))throw Error('Registro documental no válido')}
export function buildProjectPdf(r,images=new Map()){
 validate(r)
 const pdf=new jsPDF({unit:'mm',format:'a4'});let y=20
 const ensure=h=>{if(y+h>275){pdf.addPage();y=20}}
 function lines(value,{size=10,bold=false}={}){
  pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size)
  for(const line of pdf.splitTextToSize(clean(value),174)){ensure(size*.43+3);pdf.text(line,18,y);y+=size*.43+1}
  y+=2
 }
 const heading=t=>{ensure(18);y+=4;pdf.setTextColor(182,81,21);lines(t,{size:13,bold:true});pdf.setTextColor(35,35,35)}
 pdf.setTextColor(35,35,35)
 lines('MATCHTER',{size:24,bold:true});lines(r.scope?.kind==='stage'?'Expediente de respaldo · Etapa '+r.scope.stageNo:'Expediente integral de respaldo',{size:19,bold:true});lines(r.edition==='definitive'?'Versión definitiva · Recepción conforme':r.stageStatus==='not_started'?'Antecedentes de la etapa · Pendiente de inicio':'Versión provisional · Antecedentes a fecha de emisión',{size:11,bold:true});lines(r.project.title,{size:15})
 lines('Proyecto: '+r.project.id+'\nCliente: '+r.project.clientName+'\nPrestador: '+r.project.providerName+'\nEmisión: '+dates(r.generatedAt))
 lines('Monto acordado: '+money(r.summary.agreedTotalCLP)+'\nEtapas recibidas: '+r.summary.stagesAccepted+'/'+r.summary.stagesTotal+'\nRecepción del alcance: '+(r.summary.closureConfirmed?'Registrada':'No confirmada'))
 if(r.missingSections.length)lines('Fuentes todavía no integradas o no verificadas: '+r.missingSections.map(k=>labels[k]||k).join(', '),{bold:true})
 const sections=['Acuerdos y contratos','Cronología de hitos','Etapas, avances y pagos','Reclamos, mediación e inspecciones','Índice de documentos','Evidencias fotográficas','Alcance y estado del expediente']
 heading('Índice');sections.forEach((s,i)=>lines((i+1)+'. '+s));pdf.addPage();y=20
 heading('1. '+sections[0])
 for(const a of r.agreements){lines('Acuerdo versión '+a.version+' · '+money(a.totalCLP),{bold:true});lines(a.scope+'\nPlazo general del proyecto: '+a.start+' a '+a.end+'\nConfirmaciones: cliente '+dates(a.clientConfirmedAt)+' · prestador '+dates(a.providerConfirmedAt))}
 for(const c of r.contracts){lines('Contrato revisión '+c.revision+' · Acuerdo '+c.agreementVersion+(c.demo?' · PRUEBA':''),{bold:true});lines('Modalidad: '+c.mode+' · '+c.paymentMode+'\nSHA-256: '+c.digest+'\nFirmas registradas: cliente '+dates(c.clientSignedAt)+' · prestador '+dates(c.providerSignedAt));for(const [title,body] of c.clauses){lines(title,{bold:true});lines(body)}}
 heading('2. '+sections[1]);if(!r.milestones.length)lines('Sin hitos disponibles.')
 for(const e of r.milestones){lines(dates(e.at)+' · '+e.title+(e.demo?' · PRUEBA':''),{bold:true});if(e.detail)lines(e.detail)}
 heading('3. '+sections[2]);if(!r.stages.length)lines('No hay etapas de un acuerdo confirmado.')
 for(const s of r.stages){lines('Etapa '+s.stageNo+' · '+s.title,{bold:true});lines('Trabajo pactado: '+s.title+'\nFecha de entrega pactada: '+(s.dueDate||'No registrada')+'\nEspecificaciones particulares: '+(s.specifications||'No registradas por separado')+'\nEstado: '+({not_started:'Pendiente de inicio registrado',in_progress:'En ejecución o entregada sin recepción conforme',accepted:'Recepción conforme',unverified:'Inicio no verificado'}[s.stageStatus]||'No registrado')+'\nMonto contractual: '+money(s.amountCLP)+' · Peso físico: '+(s.physicalPercent??'No registrado')+' %\nAvance informado: '+(s.progressPercent??'No registrado')+' %\nInicio registrado: '+dates(s.startedAt)+'\nEntrega registrada: '+dates(s.deliveredAt)+'\nRecepción: '+dates(s.acceptedAt)+'\nPago: '+(status[s.payment.status]||'No registrado')+(s.payment.demo&&s.payment.status!=='demo'?' · PRUEBA':'')+' · '+money(s.payment.amountCLP)+(s.payment.method?' · '+({transfer:'Transferencia',cash:'Efectivo',other:'Otro'}[s.payment.method]||'Medio no indicado'):'')+'\nFecha de pago registrado: '+dates(s.payment.at));if(s.attachmentIds.length)lines('Anexos: '+s.attachmentIds.join(', '))}
 heading('4. '+sections[3]);if(!r.cases.length)lines('Sin casos disponibles en las fuentes consultadas.')
 for(const c of r.cases){lines('Caso '+c.id+' · Etapa '+(c.stageNo??'No indicada')+(c.demo?' · PRUEBA':''),{bold:true});lines(dates(c.createdAt)+' · '+c.status+'\n'+c.description+'\nSolución solicitada: '+c.requestedResolution+'\nResolución: '+c.resolution);if(c.mediationReport)lines('Informe de mediación: '+c.mediationReport);if(c.technicalReport)lines('Informe técnico: '+c.technicalReport)}
 heading('5. '+sections[4]);if(!r.files.length)lines('Sin originales adjuntos en las fuentes disponibles.')
 for(const f of r.files)lines(f.id+' · '+f.filename+' · '+f.category+(f.stageNo?' · Etapa '+f.stageNo:'')+'\n'+(f.author?f.author+' · ':'')+(f.description?f.description+'\n':'')+f.size+' bytes · '+dates(f.createdAt)+'\nSHA-256: '+f.sha256)
 heading('6. '+sections[5]);
 const photos=r.files.filter(f=>photoFormat(f.filename));
 if(!photos.length)lines('No hay fotografías JPEG, PNG o WebP identificadas en los antecedentes disponibles.');
 for(const f of photos){
  ensure(30);lines(f.filename+' · '+(f.stageNo?'Etapa '+f.stageNo:'Proyecto')+' · '+dates(f.createdAt),{bold:true});
  if(f.author||f.description)lines([f.author,f.description].filter(Boolean).join(' · '));
  const bytes=images.get(f.id);
  if(!bytes){lines('Original no incorporado en esta exportación. Consulta el índice de documentos.',{bold:true});continue;}
  const props=pdf.getImageProperties(bytes),scale=Math.min(174/props.width,165/props.height),w=props.width*scale,h=props.height*scale;
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw Error('Fotografía inválida: '+f.filename);
  ensure(h+8);pdf.addImage(bytes,photoFormat(f.filename),18,y,w,h);y+=h+5;
 }
 heading('7. '+sections[6]);for(const note of r.limitations)lines(note);if(r.missingSections.length)lines('Pendiente de integración: '+r.missingSections.map(k=>labels[k]||k).join(', '))
 for(let i=1;i<=pdf.getNumberOfPages();i++){pdf.setPage(i);pdf.setFontSize(8);pdf.setTextColor(110);pdf.text('MATCHTER · '+i+'/'+pdf.getNumberOfPages(),18,289)}
 return new Uint8Array(pdf.output('arraybuffer'))
}
function photoFormat(filename){const ext=String(filename).split('.').pop().toLowerCase();return ({jpg:'JPEG',jpeg:'JPEG',png:'PNG',webp:'WEBP'})[ext]||null}
async function verifiedOriginal(f,getFile,digest){
 const original=await getFile(f.id),bytes=Uint8Array.from(atob(original.base64),c=>c.charCodeAt(0));
 if(bytes.length!==f.size||await digest(bytes)!==f.sha256)throw Error('Original no coincide con índice: '+f.filename);
 return bytes;
}
export async function buildProjectPdfWithPhotos(record,getFile,digest){
 validate(record);const images=new Map();let total=0;
 for(const f of record.files.filter(f=>photoFormat(f.filename))){
  if(!Number.isSafeInteger(f.size)||f.size<1||total+f.size>100*1024*1024)throw Error('Las fotografías exceden el límite inicial de exportación');
  images.set(f.id,await verifiedOriginal(f,getFile,digest));total+=f.size;
 }
 return buildProjectPdf(record,images);
}
export async function buildProjectArchive(record,getFile,digest){
 validate(record)
 const encoder=new TextEncoder(),files=Object.create(null)
 const images=new Map()
 files['01_Registro.json']=encoder.encode(JSON.stringify(record,null,2))
 const categories=new Set(['contratos','acuerdos','etapas','pagos','mediacion','inspeccion','evidencias','comunicaciones','cierre'])
 const maxBytes=100*1024*1024
 let total=0;const manifest=[]
 for(const f of record.files){
  if(!categories.has(f.category)||! /^[a-zA-Z0-9_-]{1,180}$/.test(f.id)||!Number.isSafeInteger(f.size)||f.size<1||total+f.size>maxBytes||f.stageNo!=null&&(!Number.isInteger(f.stageNo)||f.stageNo<1||f.stageNo>50))throw Error('Archivo inválido o expediente excede el límite inicial de exportación')
  const bytes=await verifiedOriginal(f,getFile,digest);if(photoFormat(f.filename))images.set(f.id,bytes)
  const safe=clean(f.filename).replace(/[\\/:*?"<>|]/g,'_').slice(0,180)
  const path='Documentos/'+f.category+'/'+(f.stageNo?'Etapa_'+f.stageNo+'/':'')+f.id+'-'+safe
  if(Object.hasOwn(files,path))throw Error('Referencia duplicada')
  files[path]=bytes;total+=bytes.length;manifest.push({path,id:f.id,bytes:bytes.length,sha256:f.sha256})
 }
 files['00_Informe_integral.pdf']=buildProjectPdf(record,images)
 files['02_Indice_de_archivos.json']=encoder.encode(JSON.stringify(manifest,null,2))
 return zipSync(files,{level:0})
}
