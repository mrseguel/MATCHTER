// Match the exact server-authorized stage identity; never infer from timestamps or stage number alone.
export function matchesDossierStage(row,scope){return !!scope&&row?.stageNo===scope.stageNo&&row.agreementVersion===scope.agreementVersion&&row.contractRevision===scope.contractRevision}
export function parseDossierStageQuery(query={}){
 const fields=['stageNo','agreementVersion','contractRevision'];if(fields.every(k=>query[k]===undefined))return null;
 const values=fields.map(k=>{const v=query[k];return typeof v==='string'&&/^[1-9][0-9]{0,8}$/.test(v)?Number(v):null});
 if(values.some(v=>!Number.isSafeInteger(v))||values[0]>50)throw Object.assign(new Error('Selección de etapa no válida'),{status:400});
 return Object.fromEntries(fields.map((k,i)=>[k,values[i]]))
}
