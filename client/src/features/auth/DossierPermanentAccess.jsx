import React,{useEffect,useRef,useState} from 'react'
import {Download,FolderCheck,Check,ShieldCheck} from 'lucide-react'
import {messagesRequest} from './messagesApi.js'
import {fullDossierBenefits,dossierDownloadAction,dossierSelection,dossierDownloadNotice} from './dossierDownloadPolicy.js'
import {DossierDownloadNotice} from './DossierOfferCards.jsx'
import {downloadAuthorizedDossier} from './dossierDownload.js'
export function useDossierAccess({client,role,requestId,enabled,agreementVersion,contractRevision,refreshKey}){
 const [offers,setOffers]=useState(null),[error,setError]=useState(''),[reload,setReload]=useState(0);
 useEffect(()=>{let live=true;setOffers(null);setError('');if(enabled)messagesRequest(client,'dossier/offers',role,undefined,{requestId}).then(q=>{if(!live)return;if(q.available&&agreementVersion!==undefined&&(q.agreementVersion!==agreementVersion||q.contractRevision!==contractRevision))throw Error('La revisión contractual cambió');setOffers(q)}).catch(e=>{if(live)setError(e.message)});return()=>{live=false}},[client,role,requestId,enabled,agreementVersion,contractRevision,refreshKey,reload]);
 return {offers,error,refresh:()=>setReload(n=>n+1)};
}
export function FullDossierOffer({offers,onAcquire,nested=false}){
 if(!dossierSelection(offers,'full')||offers.full?.download===true)return null;
 return <section className="mp-dossier" style={{margin:'12px 0'}}><div className="row"><FolderCheck size={30} color="#e88821"/><div><h3>{nested?'Respaldo completo de tu obra':'Expediente integral de respaldo'}</h3><p className="mut">Toda la historia de tu proyecto en un solo lugar.</p></div></div><div className="row sp"><b style={{fontSize:24}}>{'$'+offers.full.amountCLP.toLocaleString('es-CL')}</b><small>Pago único · {offers.stageCount} {offers.stageCount===1?'etapa':'etapas'}</small></div>{fullDossierBenefits.map(text=><div key={text} className="row" style={{alignItems:'flex-start',gap:7,margin:'6px 0'}}><Check size={17} color="#16934a" style={{flexShrink:0}}/><span>{text}</span></div>)}<button type="button" className="btn" style={{background:'#13202d',color:'#fff'}} onClick={onAcquire}>{offers.checkoutEnabled||offers.reservationEnabled?'Adquirir expediente':'Consultar expediente integral'}</button><small style={{display:'flex',gap:6,alignItems:'center',color:'#a65200'}}><ShieldCheck size={17}/> Incluido en MATCHTER Premium</small>{!offers.checkoutEnabled&&<small className="mut">El cobro real aún no está habilitado.</small>}</section>
}
export function DossierDownloadButtons({client,role,requestId,offers,selection='full'}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[pending,setPending]=useState(null);const running=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 const action=dossierDownloadAction(offers,selection);if(!action)return null;
 async function download(format,confirmed=false){if(running.current||!dossierDownloadAction(offers,selection,format))return;if(!confirmed&&dossierDownloadNotice(offers,selection,format)){setPending({format,selection,agreementVersion:offers.agreementVersion,contractRevision:offers.contractRevision});return}setPending(null);running.current=true;setBusy(true);setError('');try{await downloadAuthorizedDossier({client,role,requestId,offers,selection,format})}catch(e){if(alive.current)setError(e.message)}finally{running.current=false;if(alive.current)setBusy(false)}}
 return <div style={{display:'grid',gap:6,margin:'6px 0 10px'}}><button type="button" className="btn out" disabled={busy} onClick={()=>download('pdf')}><Download size={17}/> {busy?'Preparando expediente…':action.label} · PDF</button>{dossierDownloadAction(offers,selection,'zip')&&<button type="button" className="btn out" disabled={busy} onClick={()=>download('zip')}>Expediente y originales · ZIP</button>}{error&&<small role="alert">{error}</small>}{pending&&pending.selection===selection&&pending.agreementVersion===offers.agreementVersion&&pending.contractRevision===offers.contractRevision&&dossierDownloadNotice(offers,selection,pending.format)&&<DossierDownloadNotice notice={dossierDownloadNotice(offers,selection,pending.format)} onClose={()=>setPending(null)} onDownload={()=>download(pending.format,true)}/>}</div>
}
export function ProjectStageDownloads({client,role,requestId,enabled}){
 const {offers,error,refresh}=useDossierAccess({client,role,requestId,enabled});
 if(!enabled)return null;
 if(error)return <div><small role="alert">{error}</small><button type="button" className="chip" onClick={refresh}>Actualizar expedientes</button></div>;
 if(!offers?.available)return null;
 return <>{offers.stages.filter(s=>offers.stageCount>1&&dossierDownloadAction(offers,s.stageNo)).map(s=><div key={s.stageNo}><div className="mp-docrow"><FolderCheck size={17}/><div>Etapa {s.stageNo} · {s.title}<small>{s.edition==='definitive'?'Recepción conforme':s.stageStatus==='not_started'?'Pendiente de inicio · antecedentes acordados':'Antecedentes disponibles a la fecha'}</small></div></div><DossierDownloadButtons client={client} role={role} requestId={requestId} offers={offers} selection={s.stageNo}/></div>)}<DossierDownloadButtons client={client} role={role} requestId={requestId} offers={offers}/></>
}
