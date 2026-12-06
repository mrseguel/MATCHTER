// Approved Etapas y avances. New styles only within its dedicated route; no global CSS changes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');
const dir='client/src/features/auth/';
function snapshot(dir,out={}){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())snapshot(p,out);else if(e.isFile())out[p]=createHash('sha256').update(fs.readFileSync(p)).digest('hex')}return out}
const before={...snapshot('client/src'),...snapshot('server/src')};
function once(s,a,b){assert.equal(s.split(a).length,2,'Missing/duplicate anchor '+a.slice(0,100));return s.replace(a,()=>b)}
function edit(name,fn){const p=dir+name,s=fs.readFileSync(p,'utf8'),out=fn(s);assert.notEqual(s,out);fs.writeFileSync(p,out)}
edit('ProjectFunctionScreen.jsx',s=>{
 s=once(s,"import React,{useState} from 'react'","import React,{useState} from 'react'\nimport {Clock3,Files,ChevronDown} from 'lucide-react'\nimport './stageRouteAdn.css'");
 const a=s.indexOf(' return <div className="card wf-chat">'),b=s.indexOf('\n}',a);assert.ok(a>0&&b>a);
 const original=s.slice(a,b);
 const docs=original.slice(original.indexOf('{documents.filter('),original.indexOf('</div></details>'));assert.ok(docs.includes('onNavigate(key)'));
 const cta=original.slice(original.indexOf('{target&&'),original.indexOf('\n <details>'));
 s=s.slice(0,a)+[
 ' return <section className="sa-card sa-intro"><div className="sa-intro-head"><div><small className="sa-eyebrow"><i/> SEGUIMIENTO DE OBRA</small><h2>{thread.project}</h2><p>Consulta el estado y los avances de tu proyecto.</p></div><span className="sa-insignia"><ClipboardList size={29}/></span></div>',
 '<div className="sa-next"><Clock3 size={22}/><div><small>{workflow.complete?"Estado del proyecto":"Siguiente paso del proyecto"}</small><b>{workflow.complete?"Proyecto finalizado":next?.title||"Comprobando estado…"}</b></div></div>',
 cta,
 '<details className="sa-docs"><summary><Files size={19}/><span>Revisar documentación y avances</span><ChevronDown size={17}/></summary><div className="wf-documents">'+docs+'</div></details></section>'
 ].join('\n')+s.slice(b);
 s=once(s,'workflow.contract?<><StageNavigation','workflow.contract?<div className="mt-stage-adn-20261206"><StageNavigation');
 s=once(s,'onOpenDossier={entry=>setDossierEntry({...entry,requestId:thread.id,role})}/></>:','onOpenDossier={entry=>setDossierEntry({...entry,requestId:thread.id,role})} adn/></div>:');
 return s;
});
edit('RealStageDemo.jsx',s=>{
 s=once(s,"import {CheckCircle2,Lock,Clock3} from 'lucide-react'","import {CheckCircle2,Lock,Clock3,Activity,ShieldCheck,Layers,Wallet,ReceiptText,FolderOpen,CalendarDays,ChevronRight} from 'lucide-react'");
 s=once(s,'function StageCard({stage:t,currentStage,complete})','function StageCard({stage:t,currentStage,complete,adn})');
 const marker=' return <div className="wf-stage" data-stage-state=';
 assert.equal(s.split(marker).length,2);
 const newCard=String.raw` if(adn)return <div className="sa-stage-info" data-stage-state={released?'released':delivered?'delivered':paid?'funded':locked?'locked':'pending'}>
 <div className="sa-stage-head"><span className="sa-stage-icon"><Icon size={23}/></span><div><small>Etapa {t.stageNo}</small><h3>{t.title}</h3></div><span className="sa-stage-tag">{released?'Finalizada':locked?'Pendiente':delivered?'Entrega notificada':paid?'En ejecución':'Pendiente'}</span></div>
 <div className="sa-stage-values"><div><small><CalendarDays size={13}/> Fecha de entrega</small><b>{dateCL(t.date)||'Por registrar'}</b></div><div><small>Valor de la etapa</small><b>{clp(t.amount)}</b></div></div>
 <div className="sa-stage-status"><b><Icon size={15}/>{label}</b>{detail&&<small>{detail}</small>}{t.physicalPercent!=null&&<small>Proporción acordada del avance total: {Number(t.physicalPercent).toLocaleString('es-CL',{maximumFractionDigits:2})} %</small>}{t.fundedAt&&<small>Depósito de prueba: {new Date(t.fundedAt).toLocaleString('es-CL')}</small>}{t.deliveredAt&&<small>Entrega: {new Date(t.deliveredAt).toLocaleString('es-CL')}</small>}{t.releasedAt&&<small>Recepción: {new Date(t.releasedAt).toLocaleString('es-CL')}</small>}{Number.isFinite(t.progressPercent)&&<small>Avance informado: {t.progressPercent}%</small>}{released&&t.providerFeeDeduction>0&&<small>Tarifa MATCHTER: −{clp(t.providerFeeDeduction)} · Neto al ejecutor: {clp(t.providerNetReleased)}</small>}</div>
 </div>;
`;
 s=s.replace(marker,()=>newCard+marker);
 s=once(s,'projectTitle,onOpenDossier})','projectTitle,onOpenDossier,adn=false})');
 // Keep every existing authorization, action, and download handler.
 s=once(s,'<button type="button" className="mt-secondary-action" onClick={()=>openDossier(t.stageNo,q)}>Consultar expediente de la etapa {t.stageNo}</button>','<button type="button" className={"mt-secondary-action"+(adn?" sa-stage-dossier":"")} onClick={()=>openDossier(t.stageNo,q)}>{adn&&<FolderOpen size={17}/>}Consultar expediente de la etapa {t.stageNo}{adn&&<ChevronRight size={16}/>}</button>');
 const start=s.indexOf(' return <section className="card wf-execution"'),end=s.lastIndexOf('</section>\n}');
 assert.ok(start>0&&end>start);
 const old=s.slice(start,end+10);
 // Move legacy sections into independent cards; keep the original markup path for embedded contracts.
 const noteStart=old.indexOf('{state&&state.paymentMode'),noteEnd=old.indexOf('\n {!state?',noteStart);
 const note=old.slice(noteStart,noteEnd);
 const progressStart=old.indexOf(' <div className="wf-progress">'),progressEnd=old.indexOf('\n {state.stages.map',progressStart);
 const progress=old.slice(progressStart,progressEnd);
 const historyStart=old.indexOf(' {state.serviceFee&&'),totalStart=old.indexOf(' <div className="row sp"><span>Total contractual',historyStart),fullStart=old.indexOf(' {state&&context.dossierEnabled&&',totalStart),evidenceStart=old.indexOf(' {state&&!state.dualProgress',fullStart);
 assert.ok(noteEnd>noteStart&&progressEnd>progressStart&&historyStart>0&&totalStart>historyStart&&fullStart>totalStart&&evidenceStart>fullStart);
 const history=old.slice(historyStart,totalStart);
 let economic=old.slice(totalStart,fullStart);
 assert.ok(economic.endsWith(' </>}</>}\n'));economic=economic.slice(0,-'</>}\n'.length);
 const full=old.slice(fullStart,evidenceStart).replace('className="mt-secondary-action"','className="mt-secondary-action sa-full-dossier"').replace('>Consultar expediente integral</button>','><FolderOpen size={17}/> Consultar expediente integral <ChevronRight size={16}/></button>');
 const evidence=old.slice(evidenceStart).replace('<StageEvidencePanel key={state.digest} context={context} state={state}/>','<StageEvidencePanel key={state.digest} context={context} state={state} adn/>').replace('<StageMessageEntry key={state.digest} context={context} state={state} onSaved={onAdvance}/>','<div className="sa-card sa-stage-message"><StageMessageEntry key={state.digest} context={context} state={state} onSaved={onAdvance}/></div>');
 const adnRender=[
 ' if(adn)return <section className="sa-execution" aria-label="Seguimiento del proyecto">',
 '{access.error&&<p role="alert">{access.error}</p>}{!state?<section className="sa-card"><p className="mut">Cargando hitos...</p></section>:state.paymentMode==="direct"?<><DirectStagePanel context={context} state={state} side={side} busy={busy} save={save} accepted={accepted} setAccepted={setAccepted} renderDownload={renderDownload} adn/>{context.dossierEnabled&&<section className="sa-card sa-economic-access">'+full+'</section>}</>:<>',
 '<section className="sa-card sa-tracking"><h3><Activity size={20}/> Seguimiento del proyecto</h3><div className="sa-note"><ShieldCheck size={20}/><div>'+note+'</div></div>',
 '<div className="sa-track-head"><div><small>{state.complete?"Etapas finalizadas":"Etapa en ejecución"}</small><strong>{state.complete?state.stages.length:state.currentStage||0} de {state.stages.length}</strong></div><div><div className="sa-track-bar">{state.stages.map(t=><i key={t.stageNo} data-state={t.releasedAt?"done":t.fundedAt?"active":"pending"}/>)}</div><small>Secuencia de etapas</small></div></div>',
 progress,
 '</section><div className="sa-section-title"><h3><Layers size={20}/> Etapas del proyecto</h3><small>{state.stages.length} {state.stages.length===1?"etapa":"etapas"}</small></div>',
 '{state.stages.map(t=><article key={t.stageNo} className="sa-card sa-stage-card" data-state={t.releasedAt?"done":t.stageNo===state.currentStage&&!state.complete?"active":"pending"}><StageCard stage={t} currentStage={state.currentStage} complete={state.complete} adn/>{renderDownload(t)}</article>)}',
 history,
 '<section className="sa-card sa-economic"><h3><Wallet size={20}/> Resumen económico</h3>',
 economic.replace('<div className="row sp"><span>Total contractual</span><b>{clp(state.stages.reduce((n,t)=>n+t.amount,0))}</b></div>','<div className="sa-total"><div><small>Total contractual</small><strong>{clp(state.stages.reduce((n,t)=>n+t.amount,0))}</strong><small>{state.stages.length} {state.stages.length===1?"etapa":"etapas"}</small></div><span className="sa-insignia"><ReceiptText size={25}/></span></div>'),
 full,
 '</section></>}',
 evidence.replace(/<\/section>$/,'</section>')
 ].join('\n');
 return s.slice(0,start)+adnRender+'\n'+s.slice(start);
});
edit('DirectStagePanel.jsx',s=>{
 s=once(s,"import {CheckCircle2,Clock3,Lock} from 'lucide-react'","import {CheckCircle2,Clock3,Lock,Activity,Layers,Wallet,ReceiptText,ShieldCheck} from 'lucide-react'");
 s=once(s,'setAccepted,renderDownload})','setAccepted,renderDownload,adn=false})');
 // Wrap original direct-flow subsections in dedicated containers, preserving all actions and dual-progress UI.
 const open=s.indexOf(' return <>\n {state.dualProgress');assert.ok(open>0);
 const start=s.indexOf(' {state.dualProgress&&',open),stageStart=s.indexOf(' {state.dualProgress?<DualStageProgress',start),totalStart=s.indexOf(' <div className="row sp"><span>Total contractual',stageStart);
 assert.ok(stageStart>start&&totalStart>stageStart);
 const tracking=s.slice(start,stageStart),stages=s.slice(stageStart,totalStart),tail=s.slice(totalStart);
 const tailEnd=tail.lastIndexOf(' </>\n}');assert.ok(tailEnd>0);
 const econ=tail.slice(0,tailEnd).replace('<div className="row sp"><span>Total contractual · informativo</span><b>{money(state.stages.reduce((n,t)=>n+t.amount,0))}</b></div>','<div className="sa-total"><div><small>Total contractual · informativo</small><strong>{money(state.stages.reduce((n,t)=>n+t.amount,0))}</strong><small>{state.stages.length} etapas</small></div><span className="sa-insignia"><ReceiptText size={25}/></span></div>');
 const newStages=stages.replace('<React.Fragment key={t.stageNo}>','<article className="sa-card sa-stage-card" data-state={done?"done":t.stageNo===current?"active":"pending"} key={t.stageNo}>').replace('</React.Fragment>})}','</article>})}');
 assert.notEqual(stages,newStages);
 const render=' if(adn)return <><section className="sa-card sa-tracking"><h3><Activity size={20}/> Seguimiento del proyecto</h3><div className="sa-note"><ShieldCheck size={20}/><div>'+tracking.slice(0,tracking.indexOf(' <div className="wf-progress">'))+'</div></div>'+tracking.slice(tracking.indexOf(' <div className="wf-progress">'))+'</section><div className="sa-section-title"><h3><Layers size={20}/> Etapas del proyecto</h3><small>{state.stages.length} etapas</small></div>'+newStages+'<section className="sa-card sa-economic"><h3><Wallet size={20}/> Resumen económico</h3>'+econ+'</section></>;\n';
 return s.slice(0,open)+render+s.slice(open);
});
edit('StageEvidencePanel.jsx',s=>{
 s=once(s,"import {messagesRequest} from './messagesApi.js'","import {messagesRequest} from './messagesApi.js'\nimport {Camera,ChevronDown,Info,UploadCloud,FileCheck,FolderOpen,FileImage,CheckCircle2,X} from 'lucide-react'");
 s=once(s,'StageEvidencePanel({context,state})','StageEvidencePanel({context,state,adn=false})');
 // Automatic refresh only in this route, including reopen and remote changes; preserve manual reload elsewhere.
 s=once(s,'load();return()=>{alive.current=false;++seq.current}},[context.client,context.role,context.requestId,state.digest])','load();const timer=adn?setInterval(()=>{if(!inFlight.current)load()},8000):null;return()=>{alive.current=false;++seq.current;if(timer)clearInterval(timer)}},[context.client,context.role,context.requestId,state.digest,adn])');
 const a=s.indexOf(' return <details style={{marginTop:12}}>');assert.ok(a>0);
 const original=s.slice(a);
 const existingPreview=original.slice(original.indexOf('{preview&&'),original.indexOf('</details>'));
 const filesStart=original.indexOf('{files.filter('),filesEnd=original.indexOf('{preview&&',filesStart);
 let rows=original.slice(filesStart,filesEnd);
 rows=rows.replace('className="wf-stage"','className="sa-evidence-file"').replace('<div style={{minWidth:0,overflowWrap:\'anywhere\'}}>','<FileImage size={20}/><div style={{minWidth:0,overflowWrap:\'anywhere\'}}>').replace('className="btn out sm"','className="btn out sm sa-evidence-view"');
 const adnMarkup=[
 ' if(adn)return <details className="sa-card sa-evidence" onToggle={e=>{if(e.currentTarget.open&&!inFlight.current)load()}}><summary><span className="sa-evidence-icon"><Camera size={23}/></span><span><b>Fotografías y evidencias por etapa</b><small>Registra y consulta el respaldo de tus trabajos.</small></span><ChevronDown size={20}/></summary>',
 '<div className="sa-evidence-body"><div className="sa-note"><Info size={18}/><div><b>Información importante</b><p>Prueba con archivos ficticios. No ingreses documentos personales. La evidencia queda compartida con la contraparte y no cambia el avance de obra.</p></div></div>',
 '<form className="ct-form sa-evidence-form" onSubmit={submit}><h3>Registrar nueva evidencia</h3><label>Seleccionar etapa<select value={selected} disabled={busy} onChange={e=>{setSelected(e.target.value);setPreview(null)}}>{state.stages.map(s=><option key={s.stageNo} value={s.stageNo}>Etapa {s.stageNo} · {s.title}</option>)}</select></label>',
 '<label>Fotografía o documento<input ref={picker} className="sa-file-input" type="file" accept="image/jpeg,image/png,application/pdf" disabled={busy} onChange={e=>setFile(e.target.files?.[0]||null)}/><span className="sa-file-picker"><span>{file?<FileCheck size={25}/>:<UploadCloud size={25}/>}</span><b>{file?file.name:"Seleccionar archivo"}</b><small>{file?"Archivo seleccionado":"JPG, PNG o PDF · Máximo 500 KB"}</small></span></label>',
 '{file&&<button type="button" className="sa-remove" disabled={busy} onClick={()=>{setFile(null);if(picker.current)picker.current.value=""}}><X size={16}/> Quitar archivo</button>}',
 '<label>Descripción (opcional)<textarea rows={3} value={description} maxLength={500} disabled={busy} onChange={e=>setDescription(e.target.value)} placeholder="Describe qué muestra la evidencia"/></label><button type="submit" className="btn sa-evidence-submit" disabled={busy||!file}><CheckCircle2 size={17}/> {busy?"Registrando…":"Registrar evidencia"}</button></form>',
 '<section className="sa-evidence-files"><div className="sa-files-head"><div><h3>Archivos de esta etapa</h3><small>Etapa {selected} · {state.stages.find(s=>String(s.stageNo)===selected)?.title}</small></div><FolderOpen size={22}/></div>',
 '{!files.some(f=>String(f.stageNo)===selected)&&<div className="sa-empty"><FileImage size={29}/><small>No hay evidencias registradas en esta etapa.</small></div>}',
 rows,existingPreview,'</section></div></details>;\n'
 ].join('\n');
 return s.slice(0,a)+adnMarkup+original;
});
const prefix='#root .mt-stage-adn-20261206';
const rules=[
['','display:grid;gap:14px;min-width:0;--sa-ink:#142e50;--sa-muted:#586b84;--sa-line:#dfe5ed;--sa-soft:#f3f6f9;--sa-white:#fff;color:var(--sa-ink)'],
[' .sa-execution','display:grid;gap:12px;min-width:0'],
[' .sa-card','box-sizing:border-box;display:grid;gap:12px;padding:13px;border:1px solid var(--sa-line);border-radius:15px;background:var(--sa-white);color:var(--sa-ink);min-width:0'],
[' .sa-card h2','font-size:22px;line-height:1.25;overflow-wrap:anywhere;margin:0;color:var(--sa-ink)'],
[' .sa-card h3, & .sa-section-title h3','font-size:16px;line-height:1.3;display:flex;gap:7px;align-items:center;margin:0;color:var(--sa-ink)'],
[' .sa-card p','font-size:12px;line-height:1.45;margin:0;color:var(--sa-muted)'],
[' .sa-card small, & .sa-section-title small','font-size:11px;line-height:1.4;color:var(--sa-muted);display:block'],
[' .sa-intro, & .sa-economic, & .sa-economic-access','background:var(--sa-soft)'],
[' .sa-intro-head, & .sa-next, & .sa-stage-head, & .sa-total, & .sa-files-head','display:flex;gap:10px;align-items:center;min-width:0'],
[' .sa-intro-head>div, & .sa-next>div, & .sa-stage-head>div, & .sa-total>div, & .sa-files-head>div','flex:1;min-width:0;display:grid;gap:5px;overflow-wrap:anywhere'],
[' .sa-insignia','width:50px;height:50px;display:grid;place-items:center;border-radius:13px;background:#142e50;color:#fff;flex:none'],
[' .sa-eyebrow','font-size:10px;font-weight:700;letter-spacing:.4px;display:flex!important;gap:5px;align-items:center'],
[' .sa-eyebrow i','width:6px;height:6px;background:#ff5a00;border-radius:50%'],
[' .sa-next','border-top:1px solid var(--sa-line);padding-top:11px'],
[' .sa-next>svg','color:#ed7925;flex:none'],
[' .sa-next b','font-size:13px;color:var(--sa-ink)'],
[' .sa-docs','background:var(--sa-white);border:1px solid var(--sa-line);border-radius:10px;padding:10px'],
[' .sa-docs>summary, & .sa-evidence>summary','display:flex;align-items:center;gap:8px;cursor:pointer;list-style:none;color:var(--sa-ink);font-size:13px;font-weight:650'],
[' .sa-docs>summary::-webkit-details-marker, & .sa-evidence>summary::-webkit-details-marker','display:none'],
[' .sa-docs>summary>span, & .sa-evidence>summary>span:nth-child(2)','flex:1;min-width:0'],
[' .sa-docs[open]>summary>svg:last-child, & .sa-evidence[open]>summary>svg:last-child','transform:rotate(180deg)'],
[' .sa-docs .wf-documents','display:grid;gap:6px;margin-top:10px'],
[' .sa-tracking>h3, & .sa-economic>h3','padding-bottom:10px;border-bottom:1px solid var(--sa-line)'],
[' .sa-note','display:flex;align-items:flex-start;gap:8px;background:var(--sa-soft);padding:10px;border-radius:10px;color:var(--sa-muted);font-size:12px'],
[' .sa-note>svg','color:#ed7925;flex:none'],
[' .sa-note b','color:var(--sa-ink);font-size:12px'],
[' .sa-note>div','min-width:0;flex:1'],
[' .sa-track-head','display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:center;border-bottom:1px solid var(--sa-line);padding:4px 0 12px'],
[' .sa-track-head strong, & .sa-total strong','font-size:23px;line-height:1.3;color:var(--sa-ink);overflow-wrap:anywhere'],
[' .sa-track-bar','display:flex;gap:3px;margin-bottom:5px'],
[' .sa-track-bar i','height:7px;background:var(--sa-line);border-radius:4px;flex:1'],
[' .sa-track-bar i[data-state=active]','background:#ed7925'],
[' .sa-track-bar i[data-state=done]','background:#168447'],
[' .sa-tracking .wf-progress','display:grid;gap:10px;padding:0;margin:0'],
[' .sa-tracking .wf-progress>div','display:flex;align-items:center;gap:8px;font-size:13px;color:var(--sa-ink)'],
[' .sa-section-title','display:flex;align-items:center;justify-content:space-between;gap:6px;padding:3px 1px'],
[' .sa-stage-card[data-state=active]','border-color:#edb888'],
[' .sa-stage-card[data-state=done]','border-color:#b7dfc5'],
[' .sa-stage-info','display:grid;gap:10px;min-width:0'],
[' .sa-stage-icon','width:43px;height:43px;display:grid;place-items:center;border-radius:10px;background:#eff2f6;color:#8495ab;flex:none'],
[' .sa-stage-card[data-state=active] .sa-stage-icon','background:#fff0e6;color:#df781d'],
[' .sa-stage-card[data-state=done] .sa-stage-icon','background:#eaf6ef;color:#168447'],
[' .sa-stage-tag','font-size:10px;color:var(--sa-muted);text-align:right;max-width:32%'],
[' .sa-stage-card[data-state=active] .sa-stage-tag','color:#ba7215;font-weight:650'],
[' .sa-stage-card[data-state=done] .sa-stage-tag','color:#168447;font-weight:650'],
[' .sa-stage-values','display:grid;grid-template-columns:1fr 1fr;gap:7px;border-top:1px solid var(--sa-line);padding-top:10px'],
[' .sa-stage-values>div','display:grid;gap:4px;min-width:0'],
[' .sa-stage-values>div:last-child','text-align:right'],
[' .sa-stage-values small','display:flex;align-items:center;gap:4px'],
[' .sa-stage-values>div:last-child small','justify-content:flex-end'],
[' .sa-stage-values b','font-size:14px;overflow-wrap:anywhere;color:var(--sa-ink)'],
[' .sa-stage-status','display:grid;gap:3px;padding:8px;background:var(--sa-soft);border-radius:9px'],
[' .sa-stage-status b','display:flex;align-items:center;gap:5px;font-size:12px;color:var(--sa-muted)'],
[' .sa-stage-card[data-state=active] .sa-stage-status','background:#fff6ed'],
[' .sa-stage-card[data-state=active] .sa-stage-status b','color:#ba7215'],
[' .sa-stage-card[data-state=done] .sa-stage-status b','color:#168447'],
[' .sa-stage-card>button.sa-stage-dossier','background:#edf1f6!important;border:1px solid #dce3eb!important;color:#142e50!important;display:flex!important;align-items:center!important;gap:7px!important;padding:10px!important;min-height:42px!important;font-size:12px!important;border-radius:9px!important;margin:0!important;width:100%!important;justify-content:center!important'],
[' .sa-stage-card>button.sa-stage-dossier>svg:last-child','margin-left:auto'],
[' .sa-economic button.sa-full-dossier, & .sa-economic-access button.sa-full-dossier','background:#142e50!important;color:#fff!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;font-size:13px!important;min-height:42px!important;border:0!important;border-radius:9px!important;width:100%!important'],
[' .sa-evidence','padding:0;gap:0'],
[' .sa-evidence>summary','padding:13px;gap:10px'],
[' .sa-evidence>summary b','display:block;font-size:15px;line-height:1.3'],
[' .sa-evidence>summary small','font-weight:400;margin-top:3px'],
[' .sa-evidence-icon','width:44px;height:44px;background:#fff0e6;color:#ed7925;border-radius:11px;display:grid;place-items:center;flex:none'],
[' .sa-evidence-body','display:grid;gap:13px;padding:13px;border-top:1px solid var(--sa-line)'],
[' .sa-evidence-form','display:grid;gap:12px;min-width:0'],
[' .sa-evidence-form label','display:grid;gap:6px;color:var(--sa-ink);font-size:13px;font-weight:650;position:relative;min-width:0'],
[' .sa-evidence-form select, & .sa-evidence-form textarea','width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--sa-line);border-radius:9px;background:var(--sa-white);color:var(--sa-ink);font:inherit;font-weight:400'],
[' .sa-file-input','position:absolute;width:1px!important;height:1px!important;opacity:0;overflow:hidden;bottom:0;left:0;padding:0!important'],
[' .sa-file-input:focus-visible+.sa-file-picker','outline:2px solid #ed7925;outline-offset:2px'],
[' .sa-file-picker','display:grid;justify-items:center;gap:7px;border:1px solid var(--sa-line);border-radius:12px;background:var(--sa-soft);color:var(--sa-ink);padding:14px 9px;cursor:pointer;text-align:center;overflow-wrap:anywhere'],
[' .sa-file-picker>span','width:44px;height:44px;display:grid;place-items:center;border-radius:10px;background:#e4ebf3;color:#142e50'],
[' .sa-file-picker small','font-weight:400'],
[' .sa-evidence-form button.sa-remove','background:transparent!important;color:var(--sa-ink)!important;border:0!important;padding:5px!important;width:auto!important;justify-self:end;font-size:12px!important'],
[' .sa-evidence-form button.sa-evidence-submit','background:#ff5a00!important;color:#fff!important;border:0!important;border-radius:9px!important;min-height:44px!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:6px!important;font-size:13px!important'],
[' .sa-evidence-form button.sa-evidence-submit:disabled','opacity:.48!important'],
[' .sa-evidence-files','display:grid;gap:10px;border-top:1px solid var(--sa-line);padding:12px;background:var(--sa-soft);border-radius:10px'],
[' .sa-files-head','border-bottom:1px solid var(--sa-line);padding-bottom:9px'],
[' .sa-empty','display:grid;gap:7px;justify-items:center;text-align:center;padding:14px;color:#a4afbf'],
[' .sa-evidence-file','display:flex;align-items:center;gap:8px;padding:9px;background:var(--sa-white);border-radius:9px;min-width:0;font-size:12px'],
[' .sa-evidence-file>div','flex:1;min-width:0'],
[' .sa-evidence-file>svg','color:#ed7925;flex:none'],
[' .sa-evidence-file button.sa-evidence-view','width:auto!important;min-width:38px!important;background:#edf1f6!important;color:#142e50!important;border:1px solid #dce3eb!important;padding:7px!important;font-size:12px!important'],
[' .sa-stage-message details','margin:0!important'],
[' .sa-stage-message summary','cursor:pointer;font-weight:650;font-size:13px;color:var(--sa-ink)']
];
const css=rules.map(([sel,decl])=>prefix+sel.replaceAll('&',prefix)+'{'+decl+'}').join('\n')+'\n'+
 '[data-matchter-theme=dark] '+prefix+',#root [data-matchter-theme=dark] .mt-stage-adn-20261206{--sa-ink:var(--tx,#e9eff8);--sa-muted:var(--mut,#b8c6d5);--sa-line:var(--line,#40536a);--sa-soft:var(--soft,#293f55);--sa-white:var(--card,#20354a)}\n'+
 '[data-matchter-theme=dark] '+prefix+' .sa-stage-card[data-state=active] .sa-stage-status{background:var(--sa-soft)}\n';
assert.ok(css.match(/[^{}]+\{/g).every(x=>x.split(',').every(v=>v.includes('.mt-stage-adn-20261206'))),'Unexpected global selector');
fs.writeFileSync(dir+'stageRouteAdn.css',css);
const after={...snapshot('client/src'),...snapshot('server/src')};
assert.deepEqual([...new Set([...Object.keys(before),...Object.keys(after)])].filter(p=>before[p]!==after[p]).sort(),['ProjectFunctionScreen.jsx','RealStageDemo.jsx','DirectStagePanel.jsx','StageEvidencePanel.jsx','stageRouteAdn.css'].map(p=>dir+p).sort());
console.log('MATCHTER_STAGE_ROUTE_ADN_ONLY_SOURCE_OK');
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
const html=fs.readFileSync('client/dist/index.html','utf8'),approved=fs.readFileSync('.matchter-functional-source/client/index.html','utf8');
const splash=/<div id="matchter-startup"[^>]*>[\s\S]*?<\/div>(?=\s*<div id="root")/,style=/<style id="matchter-approved-splash">[\s\S]*?<\/style>/;
assert.ok(approved.match(splash)&&approved.match(style));assert.equal(html.match(splash)?.[0],approved.match(splash)[0]);assert.equal(html.match(style)?.[0],approved.match(style)[0]);
console.log('MATCHTER_STAGE_ROUTE_ADN_BUILD_AND_SPLASH_OK');
