export function validPaymentCommand(b){
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
 const keys=['role','requestId','action','agreementVersion','contractRevision','digest','stageNo','eventId','method','reportId','observation','attachment'];
 if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).some(k=>!keys.includes(k))||!['report','confirm','observe','attach'].includes(b.action)||!Number.isSafeInteger(b.agreementVersion)||b.agreementVersion<1||!Number.isSafeInteger(b.contractRevision)||b.contractRevision<1||typeof b.digest!=='string'||!/^[a-f0-9]{64}$/.test(b.digest)||!Number.isInteger(b.stageNo)||b.stageNo<1||b.stageNo>50||typeof b.eventId!=='string'||!uuid.test(b.eventId))return false;
 const required={report:['method'],confirm:['reportId'],observe:['reportId','observation'],attach:['attachment']}[b.action];
 return ['method','reportId','observation','attachment'].every(k=>required.includes(k)?b[k]!==undefined:b[k]===undefined);
}
