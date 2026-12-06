// Only the shared request card. Preserve the approved beta and all handlers.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const file='client/src/features/auth/RealSwipe.jsx',old=fs.readFileSync(file,'utf8');
const start=old.indexOf('filteredRequests.map(r=><article'),end=old.indexOf('</article>):<div className="sw-real-empty">',start);
assert.ok(start>=0&&end>start,'Shared request card boundary not found');
const original=old.slice(start,end+'</article>)'.length);
const actions=original.slice(original.indexOf("{r.status==='pending'"));
assert.ok(actions.includes("respond(r,'rejected')")&&actions.includes("respond(r,'accepted')")&&actions.includes("onOpenMessages(r.id)"));
const replacement='filteredRequests.map(r=><RequestProjectCard key={r.id} r={r} customer={customer} referenceCity={referenceCity} busy={busy} respond={respond} onOpenMessages={onOpenMessages}/>)';
const component=[
'export function RequestProjectCard({r,customer,referenceCity,busy,respond,onOpenMessages}){',
' const d=r.details||{},distance=r.direction==="incoming"?distanceLabel(localityDistance(referenceCity,d.location)):"";',
' const extra=[["Antecedentes",d.antecedents],["Mensaje del prestador",d.interestMessage],["Presupuesto propuesto",d.proposedBudget!=null?money(d.proposedBudget):null],["Otros antecedentes",d.interestAntecedents]].filter(([,v])=>v!=null&&v!=="");',
' return <article className="card private-request sw-real-request mt-request-approved"><div className="mt-rq-top"><span className={"tag "+(r.status==="accepted"?"g":r.status==="rejected"?"r":"")}>{statusLabel[r.status]||r.status}</span><span className="mt-rq-insignia"><RqClipboard size={23} aria-hidden="true"/></span></div><h3>{d.projectTitle}</h3><div className="mt-rq-origin"><RqUser size={15} aria-hidden="true"/><small>{r.direction==="outgoing"?"Enviada a "+(customer?r.providerName:"Cliente"):customer?"Solicitud recibida de "+r.providerName:"Solicitud recibida de un cliente"}</small></div>',
' <div className="mt-rq-description"><div><h4><RqFile size={16} aria-hidden="true"/>Descripción del proyecto</h4><p>{d.description}</p></div>{d.specifications&&<div><h4><RqCheck size={16} aria-hidden="true"/>Especificaciones</h4><p>{d.specifications}</p></div>}{extra.map(([label,value])=><div key={label}><h4>{label}</h4><p>{value}</p></div>)}</div>',
' <div className="mt-rq-meta"><div><h4><RqPin size={17} aria-hidden="true"/>Ubicación</h4><strong>{d.location||"Sin indicar"}</strong>{distance&&<><b className="sw-distance-request">{distance}</b><small>Referencia aproximada de la obra</small></>}</div><div><h4><RqWallet size={17} aria-hidden="true"/>Presupuesto</h4><strong>{d.budget!=null?money(d.budget):"Sin indicar"}</strong>{d.budget!=null&&<small>Presupuesto informado</small>}</div></div>',
' {r.status==="pending"&&r.direction==="incoming"&&<div className="sw-real-actions"><button className="mai-secondary mt-rq-reject" disabled={busy} onClick={()=>respond(r,"rejected")}>Rechazar</button><button className="mt-rq-accept" disabled={busy} onClick={()=>respond(r,"accepted")}>Aceptar y crear Match</button></div>}',
' {r.status==="accepted"&&<><p className="mai-notice">Match confirmado.</p><button type="button" disabled={busy} onClick={()=>onOpenMessages(r.id)}>Iniciar conversación</button></>}</article>',
'}'
].join('\n');
const next="import {ClipboardList as RqClipboard,UserRound as RqUser,FileText as RqFile,ClipboardCheck as RqCheck,MapPin as RqPin,Wallet as RqWallet} from 'lucide-react'\n"+old.slice(0,start)+replacement+old.slice(end+'</article>)'.length)+'\n'+component+'\n';
assert.equal(next.includes("filteredRequests.map(r=><RequestProjectCard"),true);
fs.writeFileSync(file,next);
fs.appendFileSync('client/src/features/auth/swipeReal.css','\n'+[
'.mt-functional-shell .sw-real .sw-real-request.mt-request-approved{display:grid;gap:12px;padding:15px;background:var(--card,#fff);border:1px solid var(--line,#e3e8f2);border-radius:16px;box-shadow:0 2px 9px #13202d09;color:var(--tx)}',
'.mt-request-approved .mt-rq-top{display:flex;align-items:center;justify-content:space-between;gap:10px}',
'.mt-request-approved .mt-rq-insignia{display:grid;place-items:center;width:43px;height:43px;border-radius:12px;background:#142e50;color:#fff;flex:none}',
'.mt-functional-shell .sw-real .sw-real-request.mt-request-approved h3{margin:0;font-size:21px;line-height:1.25;color:var(--tx)}',
'.mt-request-approved .mt-rq-origin{display:flex;align-items:center;gap:7px;color:var(--mut);min-width:0}',
'.mt-request-approved .mt-rq-description{background:#f5f7fa;border-radius:12px;padding:12px;display:grid;gap:10px;border-top:1px solid var(--line)}',
'.mt-request-approved .mt-rq-description>div+div{border-top:1px solid var(--line);padding-top:10px}',
'.mt-request-approved .mt-rq-description h4,.mt-request-approved .mt-rq-meta h4{margin:0;display:flex;gap:6px;align-items:center;font-size:12px;font-weight:600;line-height:1.4;color:var(--tx)}',
'.mt-functional-shell .sw-real .mt-request-approved .mt-rq-description p{margin:6px 0 0;line-height:1.5;font-size:13px;font-weight:400;overflow-wrap:anywhere;color:var(--tx)}',
'.mt-request-approved .mt-rq-meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
'.mt-request-approved .mt-rq-meta>div{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:12px;background:#f5f7fa;border:1px solid var(--line);border-radius:12px;min-width:0;overflow-wrap:anywhere}',
'.mt-request-approved .mt-rq-meta h4{font-weight:500;color:var(--mut)}',
'.mt-request-approved .mt-rq-meta h4 svg{color:#ff5a00;flex:none}',
'.mt-request-approved .mt-rq-meta strong{font-size:17px;line-height:1.25;color:var(--tx);font-weight:750}',
'.mt-request-approved .mt-rq-meta>div:nth-child(2) strong{font-size:20px;font-variant-numeric:tabular-nums}',
'.mt-request-approved .mt-rq-meta b{font-size:13px;font-weight:650;color:var(--tx)}',
'.mt-request-approved .mt-rq-meta small{font-size:11px;line-height:1.4;color:var(--mut)}',
'.mt-functional-shell .sw-real .mt-request-approved .sw-real-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
'.mt-functional-shell .sw-real .sw-real-request.mt-request-approved .sw-real-actions button.mt-rq-accept{background:#ff5a00;color:#fff;border:0;border-radius:10px;padding:12px 8px;font-weight:700;line-height:1.3;white-space:normal}',
'.mt-functional-shell .sw-real .sw-real-request.mt-request-approved .sw-real-actions button.mt-rq-reject{background:#eaf0f5;color:#142e50;border:0;border-radius:10px;padding:12px 8px;font-weight:650;line-height:1.3}',
':root:not([data-matchter-theme=dark]) .mt-functional-shell .sw-real .mt-request-approved{--tx:#142e50;--mut:#5b6785}',
'[data-matchter-theme=dark] .mt-request-approved :is(.mt-rq-description,.mt-rq-meta>div){background:#293f55}',
'[data-matchter-theme=dark] .mt-functional-shell .sw-real .sw-real-request.mt-request-approved .sw-real-actions button.mt-rq-reject{background:#293f55;color:var(--tx)}',
'@media(max-width:340px){.mt-request-approved .mt-rq-meta{grid-template-columns:1fr}}'
].join('\n')+'\n');
console.log('MATCHTER_REQUEST_CARD_SOURCE_OK');
// A real build and exact original startup restored after the last build.
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
const html=fs.readFileSync('client/dist/index.html','utf8'),approved=fs.readFileSync('.matchter-functional-source/client/index.html','utf8');
const splash=/<div id="matchter-startup"[^>]*>[\s\S]*?<\/div>(?=\s*<div id="root")/,style=/<style id="matchter-approved-splash">[\s\S]*?<\/style>/;
assert.ok(approved.match(splash)&&approved.match(style));assert.equal(html.match(splash)?.[0],approved.match(splash)[0]);assert.equal(html.match(style)?.[0],approved.match(style)[0]);
console.log('MATCHTER_REQUEST_CARD_BUILD_AND_SPLASH_OK');
