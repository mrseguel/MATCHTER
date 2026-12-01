import {AuthError} from './identityAccounts.js'
import {contractContext} from './projectContractDemo.js'
import {readDirectStageEvents} from './directStageService.js'
import {directStageState} from './directStageTracking.js'
import {readWalletHistory} from './walletHistory.js'
import {readWalletReceipt} from './walletReceipt.js'
const fail=(status,message)=>{throw new AuthError(status,message)}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const stamp=v=>v?new Date(v).toISOString():null
const positive=v=>Number.isSafeInteger(v)&&v>0
// The purchased document scope is distinct from the contractual fee and from mediation.
export function dossierQuote(stageCount,stageNo=0){
 if(!positive(stageCount)||stageCount>50||!Number.isSafeInteger(stageNo)||stageNo<0||stageNo>stageCount)fail(400,'Etapa no válida')
 return stageNo>0||stageCount===1?4990:stageCount<=10?7990:stageCount<=20?12990:19990
}
export async function readProjectDocuments(db,actor,query,{mode,sandboxWalletProjection,downloadGrant}={}){
 if(mode!=='isolated_test'||typeof sandboxWalletProjection!=='function'||typeof downloadGrant!=='function'||process.env.CI!=='true'||process.env.MATCHTER_EPHEMERAL_QA!=='true')fail(404,'Documentos aún no disponibles')
 const {requestId,kind='index'}=query||{}
 const stageNo=query?.stageNo===undefined?0:Number(query.stageNo)
 if(!uuid.test(requestId||'')||!['index','contract','receipt','dossier'].includes(kind)||!Number.isSafeInteger(stageNo)||stageNo<0||kind!=='dossier'&&stageNo!==0)fail(400,'Documento no válido')
 const tx=await db.connect()
 try{
 await tx.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
 const guard=(await tx.query('SELECT current_database() AS db,current_user AS role')).rows[0]
 if(guard.db!=='matchter_qa'||guard.role!=='matchter_auth_app')throw Error('Ephemeral QA required')
 const {agreement,current}=await contractContext(tx,actor,requestId,false)
 if(!current||!current.clientSignedAt||!current.providerSignedAt||current.terms?.paymentMode!=='direct')fail(409,'Primero deben registrarse ambas firmas')
 const scope={requestId,agreementVersion:agreement.version,contractRevision:current.revision,digest:current.digest,ownerId:actor.id}
 const count=agreement.data.stages.length
 if(stageNo>count)fail(400,'Etapa no válida')
 const grant=async n=>{const g=await downloadGrant(tx,{...scope,stageNo:n});return g===true}
 const events=await readDirectStageEvents(tx,requestId,agreement,current)
 const tracking=directStageState(agreement,events)
 const history=await readWalletHistory(tx,actor,{sandboxWalletProjection:(a,id,c)=>sandboxWalletProjection(a,id,c,{query:tx})})
 const movements=history.movements.filter(x=>x.requestId===requestId&&x.agreementVersion===agreement.version&&x.contractRevision===current.revision)
 const contract={requestId,agreementVersion:agreement.version,contractRevision:current.revision,digest:current.digest,mode:current.mode,terms:current.terms,confirmed:{client:stamp(current.clientSignedAt),provider:stamp(current.providerSignedAt)},notaryAuthorizedAt:stamp(current.notaryDemoAuthorizedAt),demo:true,legalDocument:false}
 let result
 if(kind==='index'){
 const dossier=await Promise.all([0,...tracking.stages.map(x=>x.stageNo)].map(async n=>({stageNo:n,priceCLP:dossierQuote(count,n),downloadAllowed:await grant(n),availableForPurchase:false})))
 result={requestId,agreementVersion:agreement.version,contractRevision:current.revision,contract:{downloadAllowed:true,mode:current.mode,demo:true},receipts:movements.map(x=>({movementId:x.id,status:x.status,amountCLP:x.amountCLP,downloadAllowed:x.status==='recorded_demo'})),stages:tracking.stages.map(({history,...stage})=>stage),dossier,financialCustody:false,demo:true,realPaymentsEnabled:false}
 }else{
 if(query.agreementVersion!==String(scope.agreementVersion)&&query.agreementVersion!==scope.agreementVersion||query.contractRevision!==String(scope.contractRevision)&&query.contractRevision!==scope.contractRevision||query.digest!==scope.digest)fail(409,'La versión del contrato cambió')
 if(kind==='contract')result={format:'matchter-signed-contract-demo-v1',contract}
 if(kind==='receipt'){
 if(!movements.some(x=>x.id===query.movementId))fail(404,'Comprobante no disponible en este proyecto')
 result=await readWalletReceipt(tx,actor,query.movementId,{sandboxWalletProjection:(a,id,c)=>sandboxWalletProjection(a,id,c,{query:tx})})
 }
 if(kind==='dossier'){
 if(!await grant(stageNo))fail(403,'No tienes habilitada la descarga de este expediente')
 // Stage-specific scope; never include counterpart's receipt, private mediation, or attachment bytes.
 const stages=tracking.stages.filter(x=>stageNo===0||x.stageNo===stageNo)
 const claims=(await tx.query(`SELECT id,stage_no AS "stageNo",created_at AS "createdAt",data->>'reason' AS reason
 FROM matchter.stage_claims WHERE request_id=$1 AND agreement_version=$2 AND contract_revision=$3 AND ($4::int=0 OR stage_no=$4) ORDER BY created_at,id LIMIT 101`,[requestId,scope.agreementVersion,scope.contractRevision,stageNo])).rows
 result={format:'matchter-project-dossier-demo-v1',contract,stageNo,stages,claimReferences:claims.slice(0,100),claimsTruncated:claims.length>100,ownReceipts:movements.filter(x=>x.status==='recorded_demo'),demo:true,realPaymentsEnabled:false,financialCustody:false,limitations:'Resumen de respaldo de prueba. No incluye conversaciones de mediación, archivos originales ni comprobantes de la contraparte.'}
 }
 }
 await tx.query('COMMIT');return result
 }catch(e){try{await tx.query('ROLLBACK')}catch{}throw e}finally{tx.release()}
}
