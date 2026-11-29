import test from 'node:test'
import {dossierDownloadAction,fullDossierBenefits} from './dossierDownloadPolicy.js'
const q={available:true,agreementVersion:2,contractRevision:3,full:{download:true,zipEnabled:true,edition:'provisional'},stages:[{stageNo:1,download:true,stageExportEnabled:true,zipEnabled:true,edition:'provisional',stageStatus:'not_started',progressPercent:0},{stageNo:2,download:true,stageExportEnabled:true,zipEnabled:true,edition:'definitive',progressPercent:100},{stageNo:3,download:false,stageExportEnabled:true,edition:'provisional'}]};
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Expected '+JSON.stringify(b)+' got '+JSON.stringify(a))};
test('download exists at zero progress and after reception',()=>{eq(dossierDownloadAction(q,1).label,'Descargar antecedentes de la etapa');eq(dossierDownloadAction(q,2).label,'Descargar expediente definitivo')});
test('download scope uses exact revision',()=>eq(dossierDownloadAction(q,1).query,{stageNo:1,agreementVersion:2,contractRevision:3}));
test('no rights or stale metadata means no button',()=>{eq(dossierDownloadAction(q,3),null);eq(dossierDownloadAction({...q,agreementVersion:undefined},1),null);eq(dossierDownloadAction(null),null)});
test('full and ZIP need separate verified capabilities',()=>{eq(dossierDownloadAction(q).query,{});eq(dossierDownloadAction({...q,full:{download:true,zipEnabled:false}},'full','zip'),null);eq(dossierDownloadAction(q,1,'zip').format,'zip')});
test('downloads do not consume the grant',()=>{for(let i=0;i<100;i++)eq(dossierDownloadAction(q,2).edition,'definitive')});
test('approved copy explains progressive access and repeated downloads',()=>{eq(fullDossierBenefits[0],'Acceso a los expedientes de todas las etapas a medida que avanza tu proyecto.');eq(fullDossierBenefits[4],'Acceso permanente y descargas ilimitadas sin costo adicional.')});

test('an initiated stage at zero percent still has a provisional dossier',()=>{eq(dossierDownloadAction({...q,stages:[{...q.stages[0],stageStatus:'in_progress'}]},1).label,'Descargar expediente provisional')})
