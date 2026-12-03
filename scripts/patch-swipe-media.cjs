const fs=require('node:fs'),assert=require('node:assert/strict')
const patch=(p,fn)=>{const s=fs.readFileSync(p,'utf8');const out=fn(s);assert.notEqual(s,out,p);fs.writeFileSync(p,out)}
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'Media patch anchor: '+a);return s.replace(a,()=>b)}
patch('server/src/app.js',s=>{const re=/app\.use\(express\.json\(\{\s*limit:\s*['"]1mb['"]\s*\}\)\)/g;assert.equal([...s.matchAll(re)].length,1,'JSON parser anchor');return s.replace(re,m=>"app.use('/api/auth-preview/messages/media',express.json({limit:'3mb'}))\n"+m)})
patch('client/src/approved/visual.js',s=>{
 s="import {ChatMilestoneCard,ChatMilestoneIndex} from '../features/auth/ChatMilestones.jsx';\n"+s;
 s="import {ChatMediaComposer,ChatMediaMessage,ChatMessageFrame,ChatOptions,ChatPrivacyNotice} from '../features/auth/SwipeMedia.jsx';\n"+s;
 const start='function ChatRequestCard({m,job,real}){'
 s=once(s,start,start+"if(real&&m.kind==='media'&&m.attachment&&job?.agreementContext)return html\x60<\x24{ChatMediaMessage} m=\x24{m} context=\x24{job.agreementContext}/>\x60;");
 const anchor="<div className=\"row\"><input type=\"text\" value=${t} disabled=${sending} maxLength=${real?3000:undefined} placeholder=\"Escribe un mensaje…\" onChange=${e=>setT(e.target.value)} onKeyDown=${e=>e.key==='Enter'&&!e.nativeEvent?.isComposing&&go()}/><button className=\"btn sm\" disabled=${sending} onClick=${go}>${sending?'Enviando…':'Enviar'}</button></div>";
 s=once(s,anchor,"${real&&job?.sendMedia?html`<${ChatMediaComposer} sendMedia=${job.sendMedia} sendText=${body=>send(p.id,body)} disabled=${sending||loading}/>`:html`<div className=\"row\"><input type=\"text\" value=${t} disabled=${sending} maxLength=${real?3000:undefined} placeholder=\"Escribe un mensaje…\" onChange=${e=>setT(e.target.value)} onKeyDown=${e=>e.key==='Enter'&&!e.nativeEvent?.isComposing&&go()}/><button className=\"btn sm\" disabled=${sending} onClick=${go}>${sending?'Enviando…':'Enviar'}</button></div>`}");
 const refresh='<button type="button" className="chip" disabled=${loading} onClick=${onRefresh}>Actualizar mensajes</button>';
 s=once(s,refresh,'');
 const wrap='function ChatRequestCard({m,job,real}){';
 s=once(s,wrap,"function ChatRequestCard({m,job,real}){return real?html`<${ChatMessageFrame} m=${m} onRead=${job?.markRead} onEdit=${job?.editMessage} onReport=${job?.reportChat}><${ChatMilestoneCard} m=${m} job=${job}><${ChatRequestContent} m=${m} job=${job} real=${real}/><//><//>`:html`<${ChatRequestContent} m=${m} job=${job} real=${real}/>`}\nfunction ChatRequestContent({m,job,real}){");
 const header="</div></div></div><${ChatAgreement}";
 const headerWithOptions="</div></div>${real&&html\x60<${ChatOptions} job=${job}/>\x60}</div>${real&&html\x60<${ChatMilestoneIndex} job=${job}/>\x60}${real&&html\x60<${ChatPrivacyNotice}/>\x60}<${ChatAgreement}";
 s=once(s,header,headerWithOptions);
 return s
})
console.log('MATCHTER_MEDIA_UI_PATCH_OK')
