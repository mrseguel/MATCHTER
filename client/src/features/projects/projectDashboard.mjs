export function projectDashboard(contracts,publications,requestedFilter='Todos'){
 const finishedIds=new Set(contracts.filter(x=>x.final&&x.publicProjectId).map(x=>x.publicProjectId));
 const hasSwipe=Array.isArray(publications),pubs=hasSwipe?publications.filter(x=>!finishedIds.has(x.id)):[];
 const filters=hasSwipe?['Todos','Swipe','En ejecución','Finalizado']:['Todos','En ejecución','Finalizado'];
 const filter=filters.includes(requestedFilter)?requestedFilter:'Todos';
 const rows=[...contracts.map(project=>({kind:'contract',project,key:'contract:'+project.id})),...pubs.map(project=>({kind:'swipe',project,key:'swipe:'+project.id}))];
 const time=({project})=>{const t=Date.parse(project.createdAt||project.date||'');return Number.isFinite(t)?t:0};
 rows.sort((a,b)=>time(b)-time(a));
 const execution=contracts.filter(x=>x.state==='En ejecución'&&!x.final).length,final=contracts.filter(x=>x.final).length;
 const stats=[{n:rows.length,label:'Total de proyectos',key:'Todos'},...(hasSwipe?[{n:pubs.length,label:'Swipe',key:'Swipe'}]:[]),{n:execution,label:'En ejecución',key:'En ejecución'},{n:final,label:'Finalizados',key:'Finalizado'}];
 const list=rows.filter(({kind,project:p})=>filter==='Todos'||(filter==='Swipe'?kind==='swipe':kind==='contract'&&(filter==='Finalizado'?p.final:p.state==='En ejecución'&&!p.final)));
 return {filters,stats,list};
}
