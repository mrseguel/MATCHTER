import test from 'node:test'
import {projectListSummary} from './myProjectsSummary.js'
const row={"id":"p","title":"Obra","peerName":"Otro","peerRole":"Profesional","createdAt":"2026-11-28"}
const actor={"id":"a"}
const workflow={"demo":true,"agreement":{"version":2,"data":{"title":"Obra","stages":[["a","x",100,25],["b","x",900,75]]},"confirmed":{"client":"x","provider":"x"}},"contract":{"agreementVersion":2,"revision":1,"digest":"hash"},"stagesAvailable":true,"complete":false,"events":[],"next":{}}
const tracking={"paymentMode":"direct","agreementVersion":2,"contractRevision":1,"digest":"hash","stages":[{"stageNo":1,"acceptedAt":"x","progressPercent":100},{"stageNo":2,"progressPercent":20}]}
const grant={"projectId":"p","profileId":"a","scopeId":"p","kind":"premium","status":"active","verified":true}
test("ponderación física, no por valor ni pagos",()=>{const p=projectListSummary({row,actor,workflow,tracking});if(p.progress!==40||p.amount!==1000||p.received!==1||p.plan!==null)throw Error(JSON.stringify(p))})
test("Premium de otro perfil no concede derechos",()=>{const p=projectListSummary({row,actor,workflow,tracking,grants:[{...grant,profileId:"b"}],dossierEnabled:true});if(p.plan!==null||p.canDossier)throw Error("Leak")})
test("Premium individual verificado habilita expediente",()=>{const p=projectListSummary({row,actor,workflow,tracking,grants:[grant],dossierEnabled:true,zipEnabled:true,grantsAvailable:true});if(p.plan!=="Premium"||!p.canDossier||!p.canZip)throw Error("Missing rights")})
test("revisión desactualizada no se mezcla",()=>{const p=projectListSummary({row,actor,workflow,tracking:{...tracking,contractRevision:9}});if(p.progress!==null||p.received!==null||p.final)throw Error("Stale")})
test("simulación de pago no representa avance físico",()=>{const p=projectListSummary({row,actor,workflow,tracking:{...tracking,paymentMode:undefined}});if(p.progress!==null||p.plan!==null||p.paymentMode!=="legacy_demo")throw Error("Wrong mode")})
test("acuerdo no confirmado no expone valor acordado",()=>{const p=projectListSummary({row,actor,workflow:{...workflow,agreement:{...workflow.agreement,confirmed:{}},stagesAvailable:false},tracking});if(p.amount!==null||p.formal||p.state!=="En formalización")throw Error("Wrong state")})
test("recepción final exige todas las etapas",()=>{const p=projectListSummary({row,actor,workflow:{...workflow,complete:true},tracking});if(p.final)throw Error("Premature closure")})
test("derecho revocado o bandera apagada no permite descarga",()=>{const p=projectListSummary({row,actor,workflow,tracking,grants:[{...grant,status:"revoked"}],dossierEnabled:true});const q=projectListSummary({row,actor,workflow,tracking,grants:[grant]});if(p.canDossier||q.canDossier)throw Error("Unauthorized")})
