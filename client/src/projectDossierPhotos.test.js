import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {unzipSync} from 'fflate'
import {buildProjectPdfWithPhotos,buildProjectArchive} from './features/auth/projectDossier.js'
const base64='iVBORw0KGgoAAAANSUhEUgAAAAwAAAAICAIAAABChommAAAAFElEQVR4nGOUcMxjIASYCKoY9ooA7pwA19lF4i4AAAAASUVORK5CYII='
const bytes=Buffer.from(base64,'base64')
const digest=async b=>createHash('sha256').update(b).digest('hex')
const getFile=async()=>({base64})
const record={format:'matchter-project-dossier-v1',project:{id:'qa-photo',title:'Proyecto de prueba',clientName:'Cliente',providerName:'Prestador'},scope:{kind:'project'},edition:'definitive',generatedAt:'2026-12-04T12:00:00Z',summary:{agreedTotalCLP:10000,stagesAccepted:1,stagesTotal:1,closureConfirmed:true},agreements:[],contracts:[],milestones:[],stages:[],cases:[],missingSections:[],limitations:[],files:[{id:'stage-photo-1',filename:'avance.png',category:'evidencias',stageNo:1,description:'Evidencia de prueba',author:'Prestador',createdAt:'2026-12-04T12:00:00Z',size:bytes.length,sha256:await digest(bytes)}]}
test('PDF and ZIP both include an embedded photograph and ZIP preserves original bytes',async()=>{
 const pdf=await buildProjectPdfWithPhotos(record,getFile,digest)
 assert.match(Buffer.from(pdf).toString('latin1'),/\/Subtype\s*\/Image/)
 const files=unzipSync(await buildProjectArchive(record,getFile,digest))
 assert.match(Buffer.from(files['00_Informe_integral.pdf']).toString('latin1'),/\/Subtype\s*\/Image/)
 assert.deepEqual(Buffer.from(files['Documentos/evidencias/Etapa_1/stage-photo-1-avance.png']),bytes)
})
test('PDF refuses altered evidence',async()=>{
 await assert.rejects(buildProjectPdfWithPhotos(record,getFile,async()=> 'incorrect'),/Original no coincide/)
})
