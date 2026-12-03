// Read-only projection of the participant-authorized coordination API.
export function coordinationEntries(data){
 if(!data||typeof data.cards!=='object'||data.cards===null||Array.isArray(data.cards))throw Error('Registros de coordinación no válidos');
 const counters={visit:0,quote:0};
 const date=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))?Date.parse(x):null;
 const records=Object.values(data.cards).filter(x=>x&&typeof x.messageId==='string'&&['visit','quote'].includes(x.kind)).sort((a,b)=>(date(a.createdAt)??0)-(date(b.createdAt)??0)||a.messageId.localeCompare(b.messageId));
 return records.map(x=>({id:x.messageId,kind:x.kind,number:++counters[x.kind],createdAt:date(x.createdAt)!==null?x.createdAt:null,status:typeof x.status==='string'?x.status:'Estado no registrado',scheduled:x.scheduled||null,proposal:x.proposal||null,quote:x.quote&&Number.isSafeInteger(x.quote.amount)&&x.quote.amount>0?x.quote:null,reports:['client','provider'].map(side=>({side,report:x.reports?.[side]||null}))})).reverse();
}
