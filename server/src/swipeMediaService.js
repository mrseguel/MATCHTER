import {guardT11Write} from './t11WriteGuards.js'
import {createHash} from 'node:crypto'
import {AuthError,PROFILE_ROLES} from './identityAccounts.js'
export const MEDIA_PREFIX='MATCHTER_MEDIA_V1:'
export const PHOTO_MAX=512000,VIDEO_MAX=2000000
const TOTAL_MAX=50000000,PROFILE_MAX=10000000
const PDF='application/pdf',DOCX='application/vnd.openxmlformats-officedocument.wordprocessingml.document',XLSX='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const documentTypes=[PDF,DOCX,XLSX]
const mediaTypes=['image/jpeg','image/png','image/webp','video/mp4','video/webm',...documentTypes]
// Inspect ZIP metadata without inflating untrusted files.
function officeZip(bytes,kind){
 try{
  if(bytes.length<22||bytes.readUInt32LE(0)!==0x04034b50)return false
  let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--){if(bytes.readUInt32LE(i)===0x06054b50&&i+22+bytes.readUInt16LE(i+20)===bytes.length){end=i;break}}
  if(end<0||bytes.readUInt16LE(end+4)||bytes.readUInt16LE(end+6))return false
  const count=bytes.readUInt16LE(end+10),size=bytes.readUInt32LE(end+12),start=bytes.readUInt32LE(end+16)
  if(!count||count>2000||count!==bytes.readUInt16LE(end+8)||start+size!==end)return false
  let off=start,total=0;const names=new Set()
  for(let i=0;i<count;i++){
   if(off+46>end||bytes.readUInt32LE(off)!==0x02014b50)return false
   const flags=bytes.readUInt16LE(off+8),method=bytes.readUInt16LE(off+10),packed=bytes.readUInt32LE(off+20),unpacked=bytes.readUInt32LE(off+24),n=bytes.readUInt16LE(off+28),extra=bytes.readUInt16LE(off+30),comment=bytes.readUInt16LE(off+32),local=bytes.readUInt32LE(off+42)
   if(flags&1||![0,8].includes(method)||!n||off+46+n+extra+comment>end||local+30>start||bytes.readUInt32LE(local)!==0x04034b50||bytes.readUInt16LE(local+6)!==flags||bytes.readUInt16LE(local+8)!==method)return false
   const name=bytes.subarray(off+46,off+46+n).toString('utf8'),ln=bytes.readUInt16LE(local+26),lx=bytes.readUInt16LE(local+28)
   if(!name||name.includes('\\')||name.includes('\u0000')||name.startsWith('/')||name.split('/').includes('..')||/vbaProject|activeX|embeddings\//i.test(name)||names.has(name)||ln!==n||!bytes.subarray(local+30,local+30+ln).equals(bytes.subarray(off+46,off+46+n))||local+30+ln+lx+packed>start)return false
   names.add(name);total+=unpacked;if(total>30000000)return false
   off+=46+n+extra+comment
  }
  return off===end&&names.has('[Content_Types].xml')&&names.has('_rels/.rels')&&names.has(kind==='docx'?'word/document.xml':'xl/workbook.xml')
 }catch{return false}
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const fail=(status,message)=>{throw new AuthError(status,message)}
const id=v=>{if(typeof v!=='string'||!uuid.test(v))fail(400,'Identificador no válido');return v}
const shape=(v,keys)=>{if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))fail(400,'Solicitud no válida')}
const hash=b=>createHash('sha256').update(b).digest('hex')
export function validateSwipeMedia(file,photoOnly=false){
 shape(file,['filename','mediaType','base64'])
 const {filename,mediaType,base64}=file
 if(typeof filename!=='string'||!filename.trim()||filename.length>180||/[\\/\x00-\x1f\x7f]/.test(filename))fail(400,'Nombre de archivo no válido')
 const limit=mediaType==='video/mp4'||mediaType==='video/webm'||documentTypes.includes(mediaType)?VIDEO_MAX:PHOTO_MAX
 if(typeof base64!=='string'||!base64.length||base64.length>Math.ceil(limit/3)*4||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64))fail(400,'Archivo no válido o demasiado grande')
 const bytes=Buffer.from(base64,'base64'),ext=filename.toLowerCase().split('.').at(-1)
 if(!bytes.length||bytes.length>limit||bytes.toString('base64')!==base64)fail(400,'Archivo no válido o demasiado grande')
 const jpeg=mediaType==='image/jpeg'&&['jpg','jpeg'].includes(ext)&&bytes.subarray(0,3).equals(Buffer.from([255,216,255]))&&bytes.subarray(-2).equals(Buffer.from([255,217]))
 const png=mediaType==='image/png'&&ext==='png'&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
 const webp=mediaType==='image/webp'&&ext==='webp'&&bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP'
 const mp4=mediaType==='video/mp4'&&ext==='mp4'&&bytes.length>=16&&bytes.subarray(4,8).toString()==='ftyp'
 const webm=mediaType==='video/webm'&&ext==='webm'&&bytes.subarray(0,4).equals(Buffer.from([26,69,223,163]))
 const pdf=mediaType===PDF&&ext==='pdf'&&bytes.subarray(0,5).toString()==='%PDF-'&&bytes.subarray(-2048).includes(Buffer.from('%%EOF'))
 const office=mediaType===DOCX&&ext==='docx'&&officeZip(bytes,'docx')||mediaType===XLSX&&ext==='xlsx'&&officeZip(bytes,'xlsx')
 if(photoOnly?!jpeg:!(jpeg||png||webp||mp4||webm||pdf||office))fail(400,'Formato de archivo no admitido')
 return {filename:filename.trim(),mediaType,bytes,sha256:hash(bytes)}
}
export function mediaMessage(row){
 if(typeof row?.body!=='string'||!row.body.startsWith(MEDIA_PREFIX))return null
 try{const m=JSON.parse(row.body.slice(MEDIA_PREFIX.length));if(typeof m.filename!=='string'||m.filename.length>180||!mediaTypes.includes(m.mediaType)||!Number.isSafeInteger(m.size)||m.size<1||m.size>VIDEO_MAX)return null;return {...row,body:m.mediaType.startsWith('image/')?'Fotografía adjunta':m.mediaType.startsWith('video/')?'Video adjunto':'Archivo adjunto',kind:'media',attachment:{filename:m.filename,mediaType:m.mediaType,size:m.size,caption:typeof m.caption==='string'?m.caption:''}}}catch{return null}
}
export async function withSwipeMediaTransaction(db,fn){
  const q=await db.connect()
  try{await q.query('BEGIN');await q.query('SELECT pg_advisory_xact_lock(109721311,117007)');const result=await fn(q);await q.query('COMMIT');return result}
  catch(e){try{await q.query('ROLLBACK')}catch{}throw e}finally{q.release()}
 }
export async function checkSwipeMediaQuota(q,a,bytes,replacing=0){
  const row=(await q.query("SELECT COALESCE((SELECT sum(octet_length(bytes)) FROM matchter.swipe_main_photos),0)+COALESCE((SELECT sum(octet_length(bytes)) FROM matchter.swipe_chat_media),0) +COALESCE((SELECT sum(octet_length(reference_photo)) FROM matchter.swipe_public_projects),0) AS total,COALESCE((SELECT sum(octet_length(bytes)) FROM matchter.swipe_main_photos WHERE profile_id=$1),0)+COALESCE((SELECT sum(octet_length(f.bytes)) FROM matchter.swipe_chat_media f JOIN matchter.swipe_messages m ON m.id=f.message_id WHERE m.sender_profile_id=$1),0) +COALESCE((SELECT sum(octet_length(reference_photo)) FROM matchter.swipe_public_projects WHERE owner_profile_id=$1),0) AS owned",[a.id])).rows[0]
  if(Number(row.total)+bytes-replacing>TOTAL_MAX||Number(row.owned)+bytes-replacing>PROFILE_MAX)fail(409,'Límite de almacenamiento de la beta alcanzado')
 }

export function createSwipeMediaService({db,verifyIdentity,t11GuardsEnabled=false}){
 async function actor(header,role){
  const identity=await verifyIdentity(header)
  if(!PROFILE_ROLES.includes(role))fail(400,'Perfil no válido')
  const a=(await db.query('SELECT p.id,p.role FROM matchter.accounts a JOIN matchter.account_active_profiles s ON s.account_id=a.id JOIN matchter.account_profiles p ON p.account_id=a.id AND p.role=s.role WHERE a.auth_issuer=$1 AND a.auth_subject=$2',[identity.issuer,identity.subject])).rows[0]
  if(!a)fail(404,'Completa tu perfil')
  if(a.role!==role)fail(409,'El perfil activo cambió. Actualiza la página.')
  return a
 }
 async function match(q,a,rid){
  const row=(await q.query("SELECT id FROM matchter.swipe_requests WHERE id=$1 AND status='accepted' AND (sender_profile_id=$2 OR recipient_profile_id=$2)",[id(rid),a.id])).rows[0]
  if(!row)fail(404,'Conversación no disponible')
 }
 const fileResult=(row,mediaType)=>{if(!Buffer.isBuffer(row.bytes)||!row.bytes.length||row.sha256!==hash(row.bytes))fail(409,'No se pudo comprobar la integridad del archivo');return {filename:row.filename||'foto-principal.jpg',mediaType:row.mediaType||mediaType,size:row.bytes.length,base64:row.bytes.toString('base64')}}
 return Object.freeze({
  async projectReference(header,query){
   const a=await actor(header,query.role),projectId=id(query.projectId)
   const row=(await db.query("SELECT p.reference_photo AS bytes,p.reference_sha256 AS sha256 FROM matchter.swipe_public_projects p JOIN matchter.account_profiles owner ON owner.id=p.owner_profile_id JOIN matchter.account_profiles viewer ON viewer.id=$2 WHERE p.id=$1 AND p.reference_photo IS NOT NULL AND (p.owner_profile_id=$2 OR (p.published=true AND viewer.role<>'Cliente' AND owner.account_id<>viewer.account_id AND (p.target_role='Todos' OR p.target_role=viewer.role) AND (COALESCE(p.details->>'targetWorkMode','')='' OR EXISTS(SELECT 1 FROM matchter.swipe_cards c WHERE c.profile_id=$2 AND c.work_mode=p.details->>'targetWorkMode'))))",[projectId,a.id])).rows[0]
   return {photo:row?fileResult(row,'image/jpeg'):null}
  },
  async photo(header,query){
   const a=await actor(header,query.role),target=query.profileId?id(query.profileId):a.id
   if(target!==a.id){
    if(a.role!=='Cliente')fail(404,'Fotografía no disponible')
    const row=(await db.query('SELECT f.bytes,f.sha256 FROM matchter.swipe_main_photos f JOIN matchter.swipe_cards c ON c.profile_id=f.profile_id AND c.published=true WHERE f.profile_id=$1 AND f.bytes IS NOT NULL',[target])).rows[0]
    return {photo:row?fileResult(row,'image/jpeg'):null}
   }
   if(a.role==='Cliente')fail(403,'Solo los prestadores pueden editar su tarjeta')
   const row=(await db.query('SELECT bytes,sha256 FROM matchter.swipe_main_photos WHERE profile_id=$1 AND bytes IS NOT NULL',[a.id])).rows[0]
   return {photo:row?fileResult(row,'image/jpeg'):null}
  },
  async savePhoto(header,body){
   shape(body,['role','file','consent','remove']);const a=await actor(header,body.role)
   if(a.role==='Cliente')fail(403,'Solo los prestadores pueden editar su tarjeta')
   if(body.remove===true){if(body.file!==undefined)fail(400,'Solicitud no válida');return withSwipeMediaTransaction(db,async q=>{await q.query('UPDATE matchter.swipe_main_photos SET bytes=NULL,sha256=NULL,updated_at=now() WHERE profile_id=$1',[a.id]);return {photo:null}})}
   if(body.consent!==true)fail(400,'Confirma la publicación de la fotografía en Swipe')
   const file=validateSwipeMedia(body.file,true)
   return withSwipeMediaTransaction(db,async q=>{const old=(await q.query('SELECT COALESCE(octet_length(bytes),0) AS size FROM matchter.swipe_main_photos WHERE profile_id=$1',[a.id])).rows[0];await checkSwipeMediaQuota(q,a,file.bytes.length,Number(old?.size||0));await q.query('INSERT INTO matchter.swipe_main_photos(profile_id,bytes,sha256) VALUES($1,$2,$3) ON CONFLICT(profile_id) DO UPDATE SET bytes=EXCLUDED.bytes,sha256=EXCLUDED.sha256,updated_at=now()',[a.id,file.bytes,file.sha256]);return {photo:fileResult(file,'image/jpeg')}})
  },
  async send(header,body){
   shape(body,['role','requestId','clientMessageId','file','caption']);const a=await actor(header,body.role),rid=id(body.requestId),key=id(body.clientMessageId),file=validateSwipeMedia(body.file)
   const caption=body.caption??''
   if(typeof caption!=='string'||caption.length>1000)fail(400,'El texto del adjunto debe tener hasta 1000 caracteres')
   const encoded=MEDIA_PREFIX+JSON.stringify({filename:file.filename,mediaType:file.mediaType,size:file.bytes.length,...(caption.trim()?{caption:caption.trim()}:{})})
   if(encoded.length>3000)fail(400,'El texto del adjunto es demasiado largo')
   return withSwipeMediaTransaction(db,async q=>{
    await guardT11Write(q,a,rid,t11GuardsEnabled,{communication:true})
    await match(q,a,rid)
    const saved=(await q.query('SELECT m.id,m.body,m.created_at AS "createdAt",true AS me,f.sha256 FROM matchter.swipe_messages m LEFT JOIN matchter.swipe_chat_media f ON f.message_id=m.id WHERE m.request_id=$1 AND m.sender_profile_id=$2 AND m.client_message_id=$3',[rid,a.id,key])).rows[0]
    if(saved){if(saved.body!==encoded||saved.sha256!==file.sha256)fail(409,'El identificador corresponde a otro mensaje');const {sha256,...row}=saved;return {message:mediaMessage(row)}}
    await checkSwipeMediaQuota(q,a,file.bytes.length)
    const row=(await q.query("INSERT INTO matchter.swipe_messages(request_id,sender_profile_id,client_message_id,body) SELECT r.id,$2,$3,$4 FROM matchter.swipe_requests r WHERE r.id=$1 AND r.status='accepted' AND (r.sender_profile_id=$2 OR r.recipient_profile_id=$2) ON CONFLICT(request_id,sender_profile_id,client_message_id) DO NOTHING RETURNING id,body,created_at AS \"createdAt\",true AS me",[rid,a.id,key,encoded])).rows[0]
    if(!row)fail(409,'No se pudo confirmar el mensaje')
    await q.query('INSERT INTO matchter.swipe_chat_media(message_id,filename,media_type,bytes,sha256) VALUES($1,$2,$3,$4,$5)',[row.id,file.filename,file.mediaType,file.bytes,file.sha256])
    return {message:mediaMessage(row)}
   })
  },
  async file(header,query){
   const a=await actor(header,query.role),rid=id(query.requestId),mid=id(query.messageId)
   await match(db,a,rid)
   const row=(await db.query('SELECT f.filename,f.media_type AS "mediaType",f.bytes,f.sha256 FROM matchter.swipe_chat_media f JOIN matchter.swipe_messages m ON m.id=f.message_id JOIN matchter.swipe_requests r ON r.id=m.request_id WHERE m.id=$1 AND m.request_id=$2 AND r.status=\'accepted\' AND (r.sender_profile_id=$3 OR r.recipient_profile_id=$3)',[mid,rid,a.id])).rows[0]
   if(!row)fail(404,'Archivo no disponible')
   return {file:fileResult(row)}
  }
 })
}
