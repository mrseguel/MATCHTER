// Demo adapter: do not infer a plan from notary status or physical progress from payments.
export function demoProjectSummary(job,contact){
 const stages=Array.isArray(job.stages)?job.stages:[]
 const formal=job.signed===true
 const physical=typeof job.physicalProgress==='number'&&Number.isFinite(job.physicalProgress)&&job.physicalProgress>=0&&job.physicalProgress<=100?job.physicalProgress:null
 const received=Number.isInteger(job.receivedStages)&&job.receivedStages>=0&&job.receivedStages<=stages.length?job.receivedStages:null
 const final=job.receivedConforme===true&&formal&&stages.length>0&&received===stages.length
 const plan=['Básico','Premium'].includes(job.individualPlan)?job.individualPlan:null
 return {id:job.id,title:job.project||'Proyecto',person:contact?.name||'Contraparte',date:job.createdAt||null,plan,state:final?'Finalizado':formal?'En ejecución':'En formalización',progress:physical,amount:stages.length&&stages.every(s=>Number.isSafeInteger(s[2])&&s[2]>0)?stages.reduce((n,s)=>n+s[2],0):null,received,stageCount:stages.length,formal,final,scope:job.scope,stages,paid:Number.isInteger(job.paid)?job.paid:null,canDossier:false,demo:true}
}
