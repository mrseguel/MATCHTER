import {purchaseGrantDecisions} from './purchaseGrantDecisions.js'
// Trusted immutable order snapshot, not request fields or webhook data.
// Source-specific event keys survive repeated reconciliation without consuming rights.
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export function dossierGrantEvent({order,project,scope,settlements,sequence,previous}={}){
 if(!uuid.test(order?.id||'')||!['dossier','stage-dossier'].includes(order.kind)||!Number.isSafeInteger(sequence)||sequence<1)throw Error('Invalid documentary settlement');
 const decision=purchaseGrantDecisions({order,project,scope,settlements});
 if(decision.grants.length!==1)throw Error('Expected individual purchase');
 const grant=decision.grants[0];
 if(previous&&(!Number.isSafeInteger(previous.sequence)||previous.sequence<1||previous.sequence>sequence||!['active','revoked'].includes(previous.status)))throw Error('Stale settlement');
 if(previous?.sequence===sequence&&previous.status!==grant.status)throw Error('Conflicting reconciliation');
 return {...grant,sourceKey:'purchase:'+order.id,verificationReference:'purchase:'+order.id+':'+sequence,sequence,unchanged:previous?.sequence===sequence,covered:decision.covered};
}
