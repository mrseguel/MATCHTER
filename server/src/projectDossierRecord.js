import {stageDossierStatus} from './stageDossierStatus.js'
import {matchesDossierStage} from './dossierStageScope.js'
// Initial canonical dossier builder. Authorization and consistent snapshot must come from the server.
export function buildProjectDossierRecord(input){
 // All inputs are selected and authorized by the server, not accepted from an HTTP body.
 const fail=m=>{throw Error(m)}, text=v=>typeof v==='string'?v:'', num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
 const {project,access,asOf,scope=null,agreements=[],contracts=[],events=[],stages=[],cases=[],files=[],coverage={}}=input||{};
 if(access?.view!==true||access?.download!==true||!project?.id||typeof asOf!=='string'||!Number.isFinite(Date.parse(asOf)))fail('Expediente no autorizado o incompleto');
 const categories=['contratos','acuerdos','etapas','pagos','mediacion','inspeccion','evidencias','comunicaciones','cierre'];
 const categorySet=new Set(categories),seen=new Set();
 const list=rows=>rows.filter(r=>r?.projectId===project.id&&r.visibility==='shared');
 const time=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&Date.parse(v)<=Date.parse(asOf)?new Date(v).toISOString():null;
 const identity=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,180}$/.test(v);
 const scoped=rows=>list(rows).filter(x=>!scope||matchesDossierStage(x,scope));
 const fileIndex=scoped(files).map(f=>{
  if(!identity(f.id)||seen.has(f.id)||!categorySet.has(f.category)||!Number.isSafeInteger(f.size)||f.size<1||!/^[a-f0-9]{64}$/.test(f.sha256)||!text(f.filename)||!time(f.createdAt))fail('Archivo o referencia no válida');
  seen.add(f.id);
  if(f.stageNo!=null&&(!Number.isInteger(f.stageNo)||f.stageNo<1||f.stageNo>50))fail('Etapa de archivo no válida');
  return {id:f.id,filename:text(f.filename),description:text(f.description),author:text(f.author),category:f.category,stageNo:f.stageNo??null,agreementVersion:f.agreementVersion??null,contractRevision:f.contractRevision??null,size:f.size,sha256:f.sha256,createdAt:time(f.createdAt)};
 });
 const versions=list(agreements).filter(a=>time(a.createdAt)&&(!scope||a.version===scope.agreementVersion)).map(a=>({version:a.version,title:text(a.data?.title),scope:text(a.data?.scope),start:text(a.data?.start),end:text(a.data?.end),totalCLP:num(a.data?.totalAmount),createdAt:time(a.createdAt),clientConfirmedAt:time(a.clientConfirmedAt),providerConfirmedAt:time(a.providerConfirmedAt),stages:(a.data?.stages||[]).map((s,i)=>({stageNo:i+1,title:text(s[0]),dueDate:text(s[1]),amountCLP:num(s[2]),physicalPercent:num(s[3]),specifications:text(s[4])}))})).sort((a,b)=>a.version-b.version);
 if(scope)for(const a of versions){a.stages=a.stages.filter(s=>s.stageNo===scope.stageNo);a.scope='Antecedentes de la etapa seleccionada';a.totalCLP=a.stages[0]?.amountCLP??null;}
 const signed=list(contracts).filter(c=>time(c.createdAt)&&(!scope||c.agreementVersion===scope.agreementVersion&&c.revision===scope.contractRevision)).map(c=>({agreementVersion:c.agreementVersion,revision:c.revision,mode:text(c.mode),paymentMode:text(c.paymentMode),digest:text(c.digest),createdAt:time(c.createdAt),clientSignedAt:time(c.clientSignedAt),providerSignedAt:time(c.providerSignedAt),demo:c.demo!==false,clauses:(scope?[]:c.clauses||[]).filter(x=>Array.isArray(x)&&x.length===2).map(x=>[text(x[0]),text(x[1])])}));
 const current=versions.filter(a=>a.clientConfirmedAt&&a.providerConfirmedAt).at(-1);
 const milestones=scoped(events).filter(e=>time(e.at)&&['agreement','contract','coordination','stage','payment','claim','mediation','inspection','closure','communication'].includes(e.kind)).map(e=>({kind:e.kind,at:time(e.at),title:text(e.title),detail:text(e.detail),stageNo:e.stageNo??null,demo:e.demo===true})).sort((a,b)=>a.at.localeCompare(b.at));
 const stageRows=(current?.stages||[]).map(s=>{
  const track=scoped(stages).find(t=>t.agreementVersion===current.version&&t.stageNo===s.stageNo&&t.current===true);
  const progress=num(track?.progressPercent),acceptedAt=time(track?.acceptedAt);
  const p=track?.payment, source=p?.source;
  const state=source==='participant'&&['reported','confirmed','observed'].includes(p.status)?p.status:source==='financial-provider'&&p.status==='released'&&p.reconciled===true&&p.demo===false?'released':p?.demo===true?'demo': 'pending';
  return {...s,stageStatus:stageDossierStatus(track,asOf),progressPercent:progress!==null&&progress>=0&&progress<=100?progress:null,startedAt:time(track?.startedAt),deliveredAt:time(track?.deliveredAt),acceptedAt,payment:{status:state,amountCLP:state==='pending'?null:num(p?.amountCLP),at:state==='pending'?null:time(p?.at),source:state==='pending'?null:source||null,method:state==='pending'?null:text(p?.method)||null,demo:p?.demo===true},attachmentIds:fileIndex.filter(f=>f.stageNo===s.stageNo&&(f.agreementVersion==null||f.agreementVersion===current.version)&&(f.contractRevision==null||f.contractRevision===track?.contractRevision)).map(f=>f.id)};
 });
 const caseRows=scoped(cases).filter(c=>time(c.createdAt)).map(c=>({id:text(c.id),stageNo:c.stageNo??null,createdAt:time(c.createdAt),status:text(c.status),description:text(c.description),requestedResolution:text(c.requestedResolution),resolution:text(c.resolution),mediationReport:text(c.mediationReport),technicalReport:text(c.technicalReport),demo:c.demo!==false}));
 const sections=['contracts','coordination','milestones','stages','payments','claims','mediation','inspection','attachments','communications','closure','stageEvidence'];
 const missing=sections.filter(k=>coverage[k]!==true);
 if(scope&&stageRows.length!==1)fail('Etapa no disponible para este expediente');
 const definitive=scope?!!stageRows[0]?.acceptedAt:coverage.closure===true&&project.closureConfirmed===true&&stageRows.length>0&&stageRows.every(s=>s.acceptedAt);
 return {format:'matchter-project-dossier-v1',generatedAt:new Date(asOf).toISOString(),scope:scope?{kind:'stage',...scope}:{kind:'project'},edition:definitive?'definitive':'provisional',...(scope?{stageStatus:stageRows[0].stageStatus}:{}),project:{id:project.id,title:text(project.title),clientName:text(project.clientName),providerName:text(project.providerName)},summary:{agreedTotalCLP:current?.totalCLP??null,agreementVersion:current?.version??null,stagesTotal:stageRows.length,stagesAccepted:stageRows.filter(s=>s.acceptedAt).length,closureConfirmed:definitive},agreements:versions,contracts:signed,milestones,stages:stageRows,cases:caseRows,files:fileIndex,missingSections:missing,limitations:['Registro documental, no certificación notarial ni acreditación independiente de hechos alegados.','Los pagos externos son informados por participantes; los registros de prueba no acreditan pagos reales.','Se excluyen notas internas, documentos privados de identidad y antecedentes de terceros no autorizados.',...(scope?['Solo se incluyen registros vinculados expresamente a la versión, revisión y etapa seleccionadas. El contrato completo y conversaciones generales se consultan por separado.']:[]),...(!definitive?['Expediente provisional: antecedentes registrados hasta la fecha y hora de emisión, sin recepción conforme definitiva.']:[]),...(scope&&stageRows[0].stageStatus==='not_started'?['Etapa pendiente de inicio registrado. El informe documenta lo pactado y las comunicaciones expresamente vinculadas; no acredita ejecución.']:[])]};
}
