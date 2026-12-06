// Scope: only the approved mutual-interest enhancement and shared acceptance handler.
const fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
function edit(p,f){const s=fs.readFileSync(p,'utf8'),out=f(s);assert.notEqual(out,s,p);fs.writeFileSync(p,out)}
function once(s,a,b){assert.equal(s.split(a).length,2,'Expected one anchor: '+a.slice(0,130));return s.replace(a,()=>b)}
const base='client/src/features/auth/';
edit('server/src/swipeService.js',s=>{
 const snapshot="(r.details - 'publicProjectId' - 'category')=p.details AND r.details->>'category'=p.category";
 const lateral=" LEFT JOIN LATERAL (SELECT r.id,NOT ("+snapshot+") AS changed FROM matchter.swipe_requests r WHERE r.sender_profile_id=p.owner_profile_id AND r.recipient_profile_id=$1 AND COALESCE(r.initiated_by_profile_id,r.sender_profile_id)=p.owner_profile_id AND r.status='pending' AND r.details->>'publicProjectId'=p.id::text ORDER BY r.created_at DESC LIMIT 1) incoming ON true ";
 const escaped=lateral.replaceAll("'","\\'");
 s=once(s,"COALESCE(f.saved,false) AS saved FROM matchter.swipe_public_projects p", "COALESCE(f.saved,false) AS saved,incoming.id AS \"incomingRequestId\",COALESCE(incoming.changed,false) AS \"incomingRequestChanged\" FROM matchter.swipe_public_projects p");
 s=once(s,"f.project_id=p.id AND f.owner_profile_id=$1 WHERE p.published=true", "f.project_id=p.id AND f.owner_profile_id=$1"+escaped+"WHERE p.published=true");
 s=once(s,"async requests(header,role){const a=await actor(header,role)","async requests(header,role,focusRequestId){const a=await actor(header,role),focus=focusRequestId===undefined?null:id(focusRequestId)");
 s=once(s,"WHERE r.sender_profile_id=$1 OR r.recipient_profile_id=$1 ORDER BY r.created_at DESC LIMIT 100',[a.id]","WHERE (r.sender_profile_id=$1 OR r.recipient_profile_id=$1) ORDER BY '+(focus?'(r.id=$2) DESC, ':'')+'r.created_at DESC LIMIT 100',focus?[a.id,focus]:[a.id]");
 s=once(s,"shape(body,['role','requestId','decision']);const a=await actor(header,body.role),rid=id(body.requestId)","shape(body,['role','requestId','decision','projectId']);const a=await actor(header,body.role),rid=id(body.requestId),projectId=body.projectId===undefined?null:id(body.projectId)");
 const anchor="   const row=(await db.query('UPDATE matchter.swipe_requests SET status=$3,responded_at=now() WHERE id=$1 AND (CASE WHEN COALESCE(initiated_by_profile_id,sender_profile_id)=sender_profile_id THEN recipient_profile_id ELSE sender_profile_id END)=$2 AND status=\\'pending\\' RETURNING id,status,responded_at AS \"respondedAt\"',[rid,a.id,body.decision])).rows[0]";
 const scoped=" AND COALESCE(r.initiated_by_profile_id,r.sender_profile_id)=r.sender_profile_id AND r.recipient_profile_id=$2 AND EXISTS (SELECT 1 FROM matchter.swipe_public_projects p JOIN matchter.account_profiles ap ON ap.id=p.owner_profile_id WHERE p.id=$4 AND p.published=true AND p.owner_profile_id=r.sender_profile_id AND r.details->>'publicProjectId'=p.id::text AND "+snapshot+" AND ap.account_id<>$5 AND (p.target_role='Todos' OR p.target_role=$6) AND (COALESCE(p.details->>'targetWorkMode','')='' OR EXISTS(SELECT 1 FROM matchter.swipe_cards c WHERE c.profile_id=$2 AND c.work_mode=p.details->>'targetWorkMode')) AND "+'__VISIBLE__'+")";
 const prefix="   if(projectId&&(!isProvider(a.role)||body.decision!=='accepted'))throw new AuthError(400,'Acción de Swipe no válida')\n";
 // Use the same atomic update and permission check as requests. Optional project scope applies only to direct Swipe acceptance.
 const query="UPDATE matchter.swipe_requests r SET status=$3,responded_at=now() WHERE r.id=$1 AND (CASE WHEN COALESCE(r.initiated_by_profile_id,r.sender_profile_id)=r.sender_profile_id THEN r.recipient_profile_id ELSE r.sender_profile_id END)=$2 AND r.status='pending'";
 const ordinary="UPDATE matchter.swipe_requests SET status=$3,responded_at=now() WHERE id=$1 AND (CASE WHEN COALESCE(initiated_by_profile_id,sender_profile_id)=sender_profile_id THEN recipient_profile_id ELSE sender_profile_id END)=$2 AND status='pending'";
 const tail=' RETURNING id,status,responded_at AS "respondedAt"';
 const direct=JSON.stringify(query+scoped).replace('__VISIBLE__','"+visiblePublication+"');
 const next=prefix+"   const sql=projectId?"+direct+"+"+JSON.stringify(tail)+":"+JSON.stringify(ordinary+tail)+";\n   const row=(await db.query(sql,projectId?[rid,a.id,body.decision,projectId,a.accountId,a.role]:[rid,a.id,body.decision])).rows[0]";
 return once(s,anchor,next);
});
edit('server/src/authPreviewRoutes.js',s=>once(s,"s.swipe.requests(r.get('authorization'),r.query.role)","s.swipe.requests(r.get('authorization'),r.query.role,r.query.requestId)"));
fs.writeFileSync(base+'MutualInterest.jsx',[
"import React,{useEffect,useRef} from 'react'",
"import {createPortal} from 'react-dom'",
"import {HeartHandshake,Inbox,MapPin,X} from 'lucide-react'",
"import './mutualInterest.css'",
"const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i",
"export function incomingInterest(p){return p&&typeof p.incomingRequestId==='string'&&uuid.test(p.incomingRequestId)?{id:p.incomingRequestId,changed:p.incomingRequestChanged===true}:null}",
"export function interestSeen(id){try{return sessionStorage.getItem('matchter:interest-seen:'+id)==='1'}catch{return false}}",
"export function rememberInterest(id){try{sessionStorage.setItem('matchter:interest-seen:'+id,'1')}catch{}}",
"export function InterestIndicator({onReview}){return <button type=\"button\" data-no-swipe className=\"mt-interest-indicator\" onClick={onReview}><HeartHandshake size={17}/><span>Este cliente ya está interesado en ti</span></button>}",
"export function MutualInterestModal({project,changed,onClose,onReview}){",
" const dialog=useRef(null),close=useRef(null),callbacks=useRef({onClose,onReview});callbacks.current={onClose,onReview};",
" useEffect(()=>{const root=document.getElementById('root'),previous=document.activeElement,overflow=document.body.style.overflow,oldInert=root?.hasAttribute('inert');if(root)root.setAttribute('inert','');document.body.style.overflow='hidden';close.current?.focus();function keys(e){if(e.key==='Escape'){e.preventDefault();callbacks.current.onClose();return}if(e.key!=='Tab')return;const controls=[...dialog.current.querySelectorAll('button:not([disabled])')];if(!controls.length)return;const first=controls[0],last=controls.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}document.addEventListener('keydown',keys);return()=>{document.removeEventListener('keydown',keys);if(root&&!oldInert)root.removeAttribute('inert');document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus?.()}},[]);",
" return createPortal(<div className=\"mt-interest-shade\"><section className=\"mt-interest-modal\" ref={dialog} role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"mt-interest-title\" aria-describedby=\"mt-interest-description\"><button type=\"button\" ref={close} className=\"mt-interest-close\" aria-label=\"Cerrar aviso\" onClick={onClose}><X size={24}/></button><div className=\"mt-interest-heart\"><HeartHandshake size={34} strokeWidth={1.8}/></div><h2 id=\"mt-interest-title\">¡Este cliente está interesado en ti!</h2><p id=\"mt-interest-description\">El propietario de este proyecto ya te ha enviado una solicitud.</p><div className=\"mt-interest-summary\"><small>Proyecto asociado</small><h3>{project.title}</h3><span><MapPin size={14}/>{project.zone}</span></div><p className=\"mt-interest-copy\">Si este proyecto también te interesa, podrán generar un Match.</p>{changed&&<p className=\"mt-interest-changed\">El proyecto se actualizó después de la solicitud. Revisa los antecedentes enviados antes de aceptarla.</p>}<button type=\"button\" className=\"mt-interest-review\" onClick={onReview}><Inbox size={18}/> Revisar solicitud</button><button type=\"button\" className=\"mt-interest-continue\" onClick={onClose}>Continuar explorando</button></section></div>,document.body)",
"}"
].join('\n')+'\n');
fs.writeFileSync(base+'mutualInterest.css',[
'.mt-interest-shade{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;background:rgba(15,33,55,.33);backdrop-filter:blur(1.8px);-webkit-backdrop-filter:blur(1.8px);padding:16px;box-sizing:border-box;overscroll-behavior:contain}',
'.mt-interest-modal{position:relative;box-sizing:border-box;width:100%;max-width:310px;max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow-y:auto;overscroll-behavior:contain;border:1px solid #e3e8f2;border-radius:20px;background:#fff;box-shadow:0 18px 48px #10233e35;padding:21px 18px 18px;display:grid;gap:13px;text-align:center;font:13px system-ui,-apple-system,sans-serif;color:#142e50}',
'.mt-interest-modal h2,.mt-interest-modal h3,.mt-interest-modal p{margin:0;color:#142e50;overflow-wrap:anywhere}',
'.mt-interest-modal h2{font-size:20px;font-weight:780;letter-spacing:-.45px;line-height:1.25}',
'.mt-interest-modal h3{font-size:15px;font-weight:700;line-height:1.3}',
'.mt-interest-modal p{color:#5b6785;font-size:12px;line-height:1.5}',
'.mt-interest-modal p.mt-interest-copy{color:#142e50}',
'.mt-interest-modal .mt-interest-close{position:absolute;top:9px;right:9px;width:34px;height:34px;display:grid;place-items:center;padding:0;border:0;background:transparent;color:#142e50;border-radius:9px;cursor:pointer}',
'.mt-interest-heart{width:61px;height:61px;margin:4px auto 0;display:grid;place-items:center;border-radius:50%;background:#fff0e6;color:#ff5a00}',
'.mt-interest-summary{display:grid;gap:5px;text-align:left;background:#f5f7fa;border-radius:10px;padding:11px 12px}',
'.mt-interest-summary small{color:#5b6785;font-size:10px}',
'.mt-interest-summary span{display:flex;align-items:center;gap:5px;color:#142e50;font-size:12px}',
'.mt-interest-modal button.mt-interest-review,.mt-interest-modal button.mt-interest-continue{width:100%;display:flex;align-items:center;justify-content:center;gap:7px;padding:12px 8px;border:0;border-radius:10px;font:700 13px system-ui;cursor:pointer}',
'.mt-interest-modal button.mt-interest-review{background:#ff5a00;color:#fff}',
'.mt-interest-modal button.mt-interest-continue{background:#eef2f6;color:#142e50}',
'.mt-interest-modal button:focus-visible,.mt-interest-indicator:focus-visible{outline:2px solid #ff5a00;outline-offset:2px}',
'.mt-interest-modal .mt-interest-changed{font-size:11px;color:#945000;text-align:left;background:#fff0e6;padding:8px;border-radius:8px}',
'.mt-functional-shell .sw-real .mt-interest-indicator{display:flex;align-items:center;justify-content:center;gap:6px;min-height:28px;padding:5px 7px;margin:0 0 5px;width:100%;border:0;border-radius:8px;background:#fff0e6;color:#b84b05;font:600 11px system-ui;line-height:1.3}',
'.mt-interest-indicator svg{flex:none}',
'.mt-request-approved[data-request-id]:focus-visible{outline:2px solid #ff5a00;outline-offset:2px}',
'[data-matchter-theme=dark] .mt-interest-modal{background:#22384f;color:#fff;border-color:#3a526b}',
'[data-matchter-theme=dark] .mt-interest-modal :is(h2,h3,p.mt-interest-copy,.mt-interest-summary span,.mt-interest-close){color:#f3f6fb}',
'[data-matchter-theme=dark] .mt-interest-modal :is(p,.mt-interest-summary small){color:#c8d5e5}',
'[data-matchter-theme=dark] .mt-interest-summary,[data-matchter-theme=dark] .mt-interest-modal button.mt-interest-continue{background:#304960;color:#fff}',
'[data-matchter-theme=dark] .mt-interest-modal .mt-interest-changed{color:#945000}',
'@media(max-height:620px){.mt-interest-modal{gap:9px;padding:15px}.mt-interest-heart{width:53px;height:53px}}'
].join('\n')+'\n');
edit(base+'PublicSwipeProjects.jsx',s=>{
 s="import {incomingInterest} from './MutualInterest.jsx'\n"+s;
 return once(s,"saved:p.saved===true,project:{","saved:p.saved===true,incomingInterest:incomingInterest(p),project:{");
});
edit(base+'SwipeRealVisual.jsx',s=>{
 s="import {InterestIndicator} from './MutualInterest.jsx'\n"+s;
 s=once(s,"quickFilter=null,busy=false,swipe=true,distance=''})","quickFilter=null,busy=false,swipe=true,distance='',onReviewInterest})");
 return once(s,'<div className="inf sw-v3-info"><SwipeKeyFacts','<div className="inf sw-v3-info">{project&&swipe&&source.incomingInterest&&onReviewInterest&&<InterestIndicator onReview={onReviewInterest}/>}<SwipeKeyFacts');
});
edit(base+'RealSwipe.jsx',s=>{
 s="import {MutualInterestModal,interestSeen,rememberInterest} from './MutualInterest.jsx'\n"+s;
 s=once(s,"const filteredRequests=requests.filter", "const [focusRequestId,setFocusRequestId]=useState(null),[closedInterest,setClosedInterest]=useState(null),seenInterest=useRef(new Set()),focusDone=useRef(null);\n const filteredRequests=requests.filter");
 s=once(s,"const active=visibleCards.find(c=>!passed.includes(c.id))","const active=visibleCards.find(c=>!passed.includes(c.id))\n const pendingInterest=!customer&&tab==='discover'&&ready&&!busy&&!filterOpen&&!details&&!invite&&!match&&!noticesOpen&&active?.incomingInterest;\n const interestModal=!!pendingInterest&&!seenInterest.current.has(pendingInterest.id)&&!interestSeen(pendingInterest.id)&&closedInterest!==pendingInterest.id;\n function dismissInterest(id){seenInterest.current.add(id);rememberInterest(id);setClosedInterest(id)}\n function reviewInterest(c){if(!c?.incomingInterest)return;const id=c.incomingInterest.id;dismissInterest(id);focusDone.current=null;setFocusRequestId(id);setRequestFilter('pending');navigate('inbox')}\n useEffect(()=>{if(tab!=='inbox'||!ready||busy||!focusRequestId||focusDone.current===focusRequestId)return;const target=document.querySelector('[data-request-id=\"'+focusRequestId+'\"]');if(target){focusDone.current=focusRequestId;target.scrollIntoView?.({block:'center'});target.focus?.({preventScroll:true})}},[tab,ready,busy,focusRequestId,requestFilter,requests])");
 s=once(s,"swipeRequest(client,'requests',role):swipeRequest(client,'own',role)","swipeRequest(client,'requests',role,undefined,focusRequestId?{requestId:focusRequestId}:{}):swipeRequest(client,'own',role)");
 s=once(s,"else if(tab==='inbox')setRequests(Array.isArray(d.requests)?d.requests:[])","else if(tab==='inbox'){const rows=Array.isArray(d.requests)?d.requests:[];setRequests(rows);if(focusRequestId){const target=rows.find(r=>r.id===focusRequestId);if(target){setRequestFilter(target.status==='accepted'?'matches':target.status==='rejected'?'history':'pending')}else setNotice('La solicitud ya no está disponible.')}}");
 s=once(s,"projectsReady,welcomeSeen,quickSpecialty])","projectsReady,welcomeSeen,quickSpecialty,focusRequestId])");
 s=once(s,"function navigate(next){if(busy||lock.current||next===tab)return;","function navigate(next){if(busy||lock.current||next===tab)return;if(next!=='inbox')setFocusRequestId(null);");
 s=once(s,"function startInvite(c){if(!c||busy||lock.current)return;","function startInvite(c){if(!c||busy||lock.current)return;if(!customer&&tab==='discover'&&c.incomingInterest){dismissInterest(c.incomingInterest.id);if(c.incomingInterest.changed){reviewInterest(c);return}respond({id:c.incomingInterest.id},'accepted',c.id);return}");
 const before="async function respond(r,decision){await run(async()=>{const d=await swipeRequest(client,'respond',role,{requestId:r.id,decision});setRequests(prev=>prev.map(x=>x.id===r.id?{...x,...d.request}:x));if(d.match&&d.request?.status==='accepted'&&d.match.requestId===r.id){setMatch({id:r.id,name:customer?r.providerName:'Cliente'});setRequestFilter('matches');setNotice('¡Es un Match! La solicitud fue aceptada.')}else setNotice(d.request?.status==='rejected'?'Solicitud rechazada.':'Solicitud actualizada.')})}";
 const after="async function respond(r,decision,projectId){const ok=await run(async()=>{const d=await swipeRequest(client,'respond',role,{requestId:r.id,decision,...(projectId?{projectId}:{})});if(d.request?.id!==r.id||d.request?.status!==decision||decision==='accepted'&&d.match?.requestId!==r.id)throw Error('El servidor no confirmó la solicitud');if(!mounted.current)return;setRequests(prev=>prev.map(x=>x.id===r.id?{...x,...d.request}:x));setCards(prev=>prev.map(c=>c.incomingInterest?.id===r.id?{...c,incomingInterest:null}:c));if(d.match&&d.request?.status==='accepted'&&d.match.requestId===r.id){if(projectId){setPassed(p=>p.includes(projectId)?p:[...p,projectId]);setPassHistory(p=>p.filter(v=>v!==projectId))}setMatch({id:r.id,name:customer?r.providerName:'Cliente'});setRequestFilter('matches');setNotice('¡Es un Match! La solicitud fue aceptada.')}else setNotice(d.request?.status==='rejected'?'Solicitud rechazada.':'Solicitud actualizada.')});if(!ok&&projectId&&mounted.current){setCards(prev=>prev.map(c=>c.id===projectId?{...c,incomingInterest:null}:c));focusDone.current=null;setFocusRequestId(r.id);setDetails(null);setInvite(null);setFilterOpen(false);setReady(false);setTab('inbox')}}";
 s=once(s,before,after);
 s=once(s,"onAct={(action,button)=>act(c,action,button)} onOpen=","onAct={(action,button)=>act(c,action,button)} onReviewInterest={swipe&&c.incomingInterest?()=>reviewInterest(c):undefined} onOpen=");
 s=once(s,'{match&&createPortal(', '{interestModal&&active?.project&&<MutualInterestModal project={active.project} changed={pendingInterest.changed} onClose={()=>dismissInterest(pendingInterest.id)} onReview={()=>reviewInterest(active)}/>}\n {match&&createPortal(');
 s=once(s,'<article className="card private-request sw-real-request mt-request-approved">','<article className="card private-request sw-real-request mt-request-approved" data-request-id={r.id} tabIndex={-1}>');
 return s;
});
edit('client/src/approved/visual.js',s=>{
 s="import {HeartHandshake as MatchterRelationshipHeart} from 'lucide-react';\n"+s;
 s=once(s,'<div className="hb"><${Ic} n="heart"/></div>','<div className="hb"><${MatchterRelationshipHeart} size=${30} strokeWidth=${1.8}/></div>');
 const start=s.indexOf('function MatchScreen('),end=s.indexOf('\nfunction ',start+1);assert.ok(start>=0&&end>start,'MatchScreen boundary');const match=s.slice(start,end);const action='onClick=${onContract}';assert.equal(match.split(action).length,2,'Expected unique match continuation control');return s.slice(0,start)+match.replace(action,'data-mt-match-next="true" '+action)+s.slice(end);
});
console.log('MATCHTER_MUTUAL_INTEREST_SOURCE_OK');
const testPath='server/src/mutualInterest.test.js';
fs.copyFileSync('.matchter-functional-source/'+testPath,testPath);
execFileSync(process.execPath,['--test','server/src/swipeService.test.js',testPath],{stdio:'inherit'});
execFileSync('npm',['run','build','-w','client'],{stdio:'inherit'});
execFileSync(process.execPath,['scripts/beta-approved-splash.cjs'],{stdio:'inherit'});
const html=fs.readFileSync('client/dist/index.html','utf8'),approved=fs.readFileSync('.matchter-functional-source/client/index.html','utf8');
const splash=/<div id="matchter-startup"[^>]*>[\s\S]*?<\/div>(?=\s*<div id="root")/,style=/<style id="matchter-approved-splash">[\s\S]*?<\/style>/;
assert.ok(approved.match(splash)&&approved.match(style));assert.equal(html.match(splash)?.[0],approved.match(splash)[0]);assert.equal(html.match(style)?.[0],approved.match(style)[0]);
console.log('MATCHTER_MUTUAL_INTEREST_BUILD_AND_SPLASH_OK');
