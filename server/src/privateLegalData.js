import {AuthError,PROFILE_ROLES} from './identityAccounts.js'
const personal={personalRut:'personal_rut',phone:'phone',address:'address',birthDate:'birth_date'}
const business={businessRut:'business_rut',tradeName:'trade_name',activity:'activity',taxAddress:'tax_address',representativeName:'representative_name',representativeRut:'representative_rut',businessEmail:'business_email',businessPhone:'business_phone'}
const limits={personalRut:12,phone:24,address:250,birthDate:10,businessRut:12,tradeName:150,activity:180,taxAddress:250,representativeName:150,representativeRut:12,businessEmail:254,businessPhone:24}
const fail=(status,message)=>{throw new AuthError(status,message)}
const empty=fields=>Object.fromEntries(Object.keys(fields).map(k=>[k,'']))
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
export function normalizeRut(value){
 if(typeof value!=='string'||value.length>20)fail(400,'RUT no válido')
 const s=value.trim().replace(/\./g,'').replace(/\s/g,'').toUpperCase()
 if(!s)return ''
 const m=s.match(/^([1-9]\d{0,7})-?([0-9K])$/)
 if(!m)fail(400,'Ingresa un RUT válido')
 let sum=0,f=2
 for(const c of [...m[1]].reverse()){sum+=Number(c)*f;f=f===7?2:f+1}
 const d=11-sum%11,dv=d===11?'0':d===10?'K':String(d)
 if(dv!==m[2])fail(400,'El dígito verificador del RUT no coincide')
 return m[1]+'-'+dv
}
export function validateLegalGroup(group,values,now=new Date()){
 const fields=group==='personal'?personal:group==='business'?business:null
 if(!fields||!object(values)||Object.keys(values).length!==Object.keys(fields).length||Object.keys(fields).some(k=>!Object.hasOwn(values,k)))fail(400,'Antecedentes no válidos')
 const out=empty(fields)
 for(const k of Object.keys(fields)){
  const raw=values[k]
  if(typeof raw!=='string'||raw.length>Math.max(limits[k],k.endsWith('Rut')?20:limits[k])||/[\x00-\x1f\x7f]/.test(raw))fail(400,'Revisa el formato de los antecedentes')
  let v=raw.trim()
  if(k.endsWith('Rut')||k==='personalRut')v=normalizeRut(v)
  if(v&&['phone','businessPhone'].includes(k)&&(!/^\+?[0-9 ()-]+$/.test(v)||v.replace(/\D/g,'').length<7||v.replace(/\D/g,'').length>15))fail(400,'Teléfono no válido')
  if(v&&k==='businessEmail'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))fail(400,'Correo comercial no válido')
  if(v&&k==='birthDate'){const d=new Date(v+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(+d)||d.toISOString().slice(0,10)!==v||v<'1900-01-01'||d>now)fail(400,'Fecha de nacimiento no válida')}
  if(v.length>limits[k])fail(400,'Revisa la longitud de los antecedentes')
  out[k]=v
 }
 return out
}
const columns=fields=>Object.values(fields)
const projection=fields=>Object.entries(fields).map(([key,col])=>col+' AS "'+key+'"').join(',')
export function createPrivateLegalService({db,verifyIdentity}){
 async function scoped(header,role,fn){
  if(!PROFILE_ROLES.includes(role))fail(400,'Perfil no válido')
  const identity=await verifyIdentity(header)
  const q=await db.connect()
  try{
   await q.query('BEGIN')
   const row=(await q.query('SELECT a.id AS account_id,p.id AS profile_id,s.role FROM matchter.accounts a JOIN matchter.account_active_profiles s ON s.account_id=a.id JOIN matchter.account_profiles p ON p.account_id=a.id AND p.role=s.role WHERE a.auth_issuer=$1 AND a.auth_subject=$2 FOR SHARE OF s',[identity.issuer,identity.subject])).rows[0]
   if(!row)fail(404,'Perfil no disponible')
   if(row.role!==role)fail(409,'El perfil activo cambió. Actualiza la página.')
   const result=await fn(q,row)
   await q.query('COMMIT');return result
  }catch(e){try{await q.query('ROLLBACK')}catch{}if(['42P01','42501','42703'].includes(e.code))fail(503,'El almacenamiento de antecedentes aún no está habilitado');throw e}finally{q.release()}
 }
 async function read(q,table,idColumn,id,fields){return (await q.query('SELECT '+projection(fields)+' FROM matchter.'+table+' WHERE '+idColumn+'=$1',[id])).rows[0]||empty(fields)}
 async function write(q,table,idColumn,id,fields,values){
  const cols=columns(fields)
  return (await q.query('INSERT INTO matchter.'+table+'('+[idColumn,...cols].join(',')+') VALUES('+[id,...cols].map((_,i)=>'$'+(i+1)).join(',')+') ON CONFLICT('+idColumn+') DO UPDATE SET '+cols.map(c=>c+'=EXCLUDED.'+c).join(',')+',updated_at=now() RETURNING '+projection(fields),[id,...Object.keys(fields).map(k=>values[k])])).rows[0]
 }
 return Object.freeze({
  get(header,role){return scoped(header,role,async(q,a)=>({role,personal:await read(q,'account_private_identity','account_id',a.account_id,personal),business:role==='Cliente'?null:await read(q,'profile_private_business','profile_id',a.profile_id,business)}))},
  save(header,body){
   if(!object(body)||Object.keys(body).length!==3||!['personal','business'].includes(body.group)||!Object.hasOwn(body,'values')||body.group==='business'&&body.role==='Cliente')fail(400,'Solicitud no válida')
   const values=validateLegalGroup(body.group,body.values)
   return scoped(header,body.role,async(q,a)=>({role:body.role,group:body.group,values:body.group==='personal'?await write(q,'account_private_identity','account_id',a.account_id,personal,values):await write(q,'profile_private_business','profile_id',a.profile_id,business,values)}))
  }
 })
}
