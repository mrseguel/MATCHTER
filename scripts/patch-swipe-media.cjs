const fs=require('node:fs'),assert=require('node:assert/strict')
const patch=(p,fn)=>{const s=fs.readFileSync(p,'utf8');const out=fn(s);assert.notEqual(s,out,p);fs.writeFileSync(p,out)}
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'Media patch anchor: '+a);return s.replace(a,()=>b)}
patch('server/src/app.js',s=>{const re=/app\.use\(express\.json\(\{\s*limit:\s*['"]1mb['"]\s*\}\)\)/g;assert.equal([...s.matchAll(re)].length,1,'JSON parser anchor');return s.replace(re,m=>"app.use('/api/auth-preview/messages/media',express.json({limit:'3mb'}))\n"+m)})
patch('client/src/approved/visual.js',s=>{
 s="import {ChatMediaComposer,ChatMediaMessage} from '../features/auth/SwipeMedia.jsx';\n"+s;
 const start='function ChatRequestCard({m,job,real}){'
 s=once(s,start,start+"if(real&&m.kind==='media'&&m.attachment&&job?.agreementContext)return html\x60<\x24{ChatMediaMessage} m=\x24{m} context=\x24{job.agreementContext}/>\x60;");
 const anchor='<div className="row"><input type="text" value=${t} disabled=${sending}';
 s=once(s,anchor,'<div className="row">${real&&job?.sendMedia&&html\x60<${ChatMediaComposer} sendMedia=${job.sendMedia} disabled=${sending||loading}/>\x60}<input type="text" value=${t} disabled=${sending}');
 return s
})
console.log('MATCHTER_MEDIA_UI_PATCH_OK')
