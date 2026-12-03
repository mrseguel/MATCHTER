// Only project-scoped, server-confirmed records enter this projection.
// Never infer payment, approval, or completion from a message's prose.
const knownDate=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))?v:null
const chronological=(a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||''))||a.id.localeCompare(b.id)
const requestKinds={visit:{title:'Visita técnica',icon:'visit'},quote:{title:'Cotización',icon:'quote'}}
export function requestMilestone(m,c,fresh=false){
 const kind=c?.kind||m?.kind,base=requestKinds[kind];if(!base)return null
 const id=m?.id||c?.messageId;if(!id)return null
 const state=c?.status
 const done=kind==='visit'&&state==='Visita realizada'||kind==='quote'&&c?.approval?.status==='accepted'
 const rejected=typeof state==='string'&&(state.startsWith('Solicitud cerrada sin')||state==='Incidencia de visita registrada')||c?.approval?.status==='rejected'
 const sent=fresh&&!done&&!rejected&&!c?.revision
 const status=done?(kind==='quote'?'Cotización aprobada':'Visita realizada'):rejected?(c?.approval?.status==='rejected'?'Cotización rechazada':state):sent?'Solicitud enviada':kind==='quote'&&c?.quote?'Cotización recibida · pendiente de aprobación':state||'Pendiente de respuesta'
 return {id,createdAt:knownDate(m?.createdAt)||knownDate(c?.createdAt),...base,state:done?'complete':rejected?'closed':sent?'sent':'pending',status,kind,record:m||null}
}
function workflowMeta(m){
 const e=m.event||{},id=m.id;let match
 if(e.milestoneKey&&e.milestoneState)return {key:e.milestoneKey,title:e.milestoneTitle||e.title||m.body,icon:e.milestoneIcon||'document',state:e.milestoneState,status:e.milestoneStatus||e.title||m.body}
 if((match=/^workflow:a:(\d+):both$/.exec(id)))return {key:'agreement:'+match[1],title:'Acuerdo',icon:'agreement',state:'complete',status:e.title||m.body}
 if((match=/^workflow:c:(\d+):(\d+):(both|accepted|authorized|service-fee|provider-fee)$/.exec(id))){
  const [,a,r,k]=match,group=k==='both'?'contract':k==='accepted'||k==='authorized'?'notary':k
  return {key:group+':'+a+':'+r,title:group==='contract'?'Contrato':group==='notary'?'Trámite notarial':'Tarifa MATCHTER',icon:group==='notary'?'document':group==='contract'?'contract':'payment',state:k==='accepted'?'pending':'complete',status:e.title||m.body}
 }
 if((match=/^workflow:s:(\d+):(\d+):(\d+):(funded|released)$/.exec(id)))return {key:'stage:'+match[1]+':'+match[2]+':'+match[3],title:'Etapa '+match[3],icon:'stage',state:match[4]==='released'?'complete':'pending',status:e.title||m.body}
 if(e.type==='stage-payment')return {key:id,title:'Pago de etapa '+e.stageNo,icon:'payment',state:e.status==='confirmed'||e.status==='released'&&e.bankVerified===true?'complete':e.status==='observed'?'closed':'pending',status:e.title||m.body}
 if(id.startsWith('workflow:review:'))return {key:id,title:'Calificación',icon:'review',state:'complete',status:e.title||m.body}
 return {key:id,title:e.title||m.body||'Hito del proyecto',icon:'document',state:'pending',status:e.title||m.body||'Registro disponible'}
}
export function projectChatMilestones(messages=[],workflow={},coordination={},freshIds=[]){
 const known=new Map(),visible=new Map(),fresh=new Set(freshIds);
 for(const [id,c] of Object.entries(coordination?.cards||{})){const item=requestMilestone(null,{...c,messageId:id},fresh.has(id));if(item)known.set(id,item)}
 for(const m of messages){if(!m?.id)continue;const item=requestMilestone(m,coordination?.cards?.[m.id],fresh.has(m.id));if(item){known.set(m.id,item);visible.set(m.id,item)}}
 const groups=new Map();
 for(const m of [...(workflow?.chatMilestoneSeeds||[]),...(workflow?.events||[])].filter(x=>x?.kind==='workflow'&&typeof x.id==='string'&&knownDate(x.createdAt)).sort(chronological)){
  const meta=workflowMeta(m),g=groups.get(meta.key)||{first:m,latest:m,meta,history:[],createdAt:m.createdAt};
  if(!g.history.some(x=>x.id===m.id))g.history.push(m)
  // Seeds describe the actual beginning, events describe subsequent persisted transitions.
  if(!m.event?.milestoneSeed||g.history.length===1){g.latest=m;g.meta=meta}
  groups.set(meta.key,g)
 }
 const events=[];
 for(const [key,g] of groups){
  const id='milestone:'+key,info={id,createdAt:g.createdAt,title:g.meta.title,icon:g.meta.icon,state:g.meta.state,status:g.meta.status,kind:'workflow',history:g.history};
  known.set(id,info);visible.set(id,info);events.push({...g.latest,id,createdAt:g.createdAt,milestone:info})
 }
 return {messages:[...messages,...events].sort(chronological),index:[...known.values()].sort(chronological),visible}
}
