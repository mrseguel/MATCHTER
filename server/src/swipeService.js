import {visiblePublication} from './swipePublicationLifecycle.js'
import {attachQaReputations} from './qaReputation.js'
import {createHash} from 'node:crypto'
import {AuthError,PROFILE_ROLES} from './identityAccounts.js'
import {validateDetails} from './profileDetails.js'
import {validateSwipeMedia,withSwipeMediaTransaction,checkSwipeMediaQuota} from './swipeMediaService.js'
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const isProvider=role=>PROFILE_ROLES.includes(role)&&role!=='Cliente'
const shape=(body,allowed)=>{if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!allowed.includes(k)))throw new AuthError(400,'Solicitud no válida')}
const str=(v,n,required=false)=>{if(typeof v!=='string'||v.length>n||required&&!v.trim())throw new AuthError(400,'Completa los campos requeridos y revisa su longitud');return v.trim()}
const id=v=>{if(typeof v!=='string'||!uuid.test(v))throw new AuthError(400,'Identificador no válido');return v}
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase()
export function validateInvitation(body){
 shape(body,['projectTitle','description','specifications','location','budget','antecedents'])
 const d={projectTitle:str(body.projectTitle,150,true),description:str(body.description,2000,true),specifications:str(body.specifications??'',1500),location:str(body.location,120,true),budget:body.budget??null,antecedents:str(body.antecedents??'',1000)}
 if(d.budget!==null&&(!Number.isSafeInteger(d.budget)||d.budget<0||d.budget>100000000000))throw new AuthError(400,'Presupuesto no válido')
 const dedupe=createHash('sha256').update(JSON.stringify(Object.values(d).map(norm))).digest('hex')
 return {d,dedupe}
}
export function validateCard(role,body){
 if(!isProvider(role))throw new AuthError(403,'Solo los perfiles proveedores pueden publicar')
 shape(body,['displayName','city','specialty','bio','workMode'])
 const displayName=str(body.displayName,150,true)
 const d=validateDetails(role,{city:str(body.city,100,true),specialty:str(body.specialty,120,true),bio:str(body.bio??'',600),workMode:body.workMode??''})
 if(role==='Maestro o contratista'&&!d.workMode)throw new AuthError(400,'Selecciona tu modalidad de trabajo')
 return {displayName,city:d.city,specialty:d.specialty,bio:d.bio,workMode:d.workMode}
}
const coverageOptions=[10,25,50,100,200,'national']
const parseCoverage=v=>v==='national'?v:coverageOptions.includes(Number(v))?Number(v):null
export const PROJECT_CATEGORIES=['Obra gruesa','Electricidad','Gasfitería','Pintura','Carpintería','Techumbres','Remodelación','Arquitectura','Ingeniería','Otros']
const projectModes=['Independiente','Con equipo','Contratista']
export function validatePublicProject(body){
 shape(body,['title','description','specifications','city','budget','category','targetRole','targetWorkMode','area','timeline','referencePhoto'])
 const city=validateDetails('Cliente',{city:str(body.city,100,true)}).city
 const category=body.category??'Otros',targetRole=body.targetRole??'Todos',targetWorkMode=body.targetWorkMode??''
 if(!PROJECT_CATEGORIES.includes(category)||!['Todos',...PROFILE_ROLES.filter(isProvider)].includes(targetRole)||targetWorkMode&&(!projectModes.includes(targetWorkMode)||targetRole!=='Maestro o contratista'))throw new AuthError(400,'Selecciona una categoría y tipo de perfil válidos')
 const budget=body.budget??null
 if(budget!==null&&(!Number.isSafeInteger(budget)||budget<1||budget>100000000000))throw new AuthError(400,'Presupuesto no válido')
 return {category,targetRole,...(body.referencePhoto!==undefined?{referencePhoto:body.referencePhoto===null?null:validateSwipeMedia(body.referencePhoto,true)}:{}),details:{projectTitle:str(body.title,150,true),description:str(body.description,2000,true),specifications:str(body.specifications??'',1500),location:city,budget,...(targetWorkMode?{targetWorkMode}:{}),area:str(body.area??'',100),timeline:str(body.timeline??'',150),antecedents:''}}
}
const projectColumns='p.id,p.category,p.target_role AS "targetRole",p.details,p.published,p.created_at AS "createdAt",p.reference_photo IS NOT NULL AS "hasReferencePhoto"'
const availabilityStates=['available','limited','unavailable']
const validAvailability=v=>availabilityStates.includes(v)
// Curated search stems for publicly declared specialties; never search private profile fields.
const quickSpecialtyPatterns=Object.freeze({"electricidad":"electric|electromecan","gasfiteria":"gasfit|plomer|fontaner|sanitari","albanileria":"albanil|mamposter","enfierradura":"enfierr|armadur|fierr","soldadura":"soldad|solda|metalurg","carpinteria":"carpinter|ebanist","pintura":"pintor|pintur","techumbres":"techumbr|techador|cubierta","obra-gruesa":"obra gruesa|hormigon|fundacion","remodelacion":"remodel|reform","arquitectura":"arquitect","ingenieria":"ingenier","ceramica":"ceram|porcelanat|alicat","yeso":"yeso|tabiquer|drywall","climatizacion":"climatiz|aire acondicionado|calefaccion"})
const cardColumns='c.profile_id AS id,p.role,c.display_name AS "displayName",c.city,c.specialty,c.bio,c.work_mode AS "workMode",av.status AS availability,CASE WHEN cv.radius=\'national\' THEN to_jsonb(cv.radius) ELSE to_jsonb(cv.radius::integer) END AS "coverageRadius"'
const requestColumns='r.id,r.sender_profile_id AS "senderId",r.recipient_profile_id AS "recipientId",r.details,r.status,r.created_at AS "createdAt",r.responded_at AS "respondedAt"'
export function createSwipeService({db,verifyIdentity}){
 async function actor(header,expected){
  const identity=await verifyIdentity(header)
  if(!PROFILE_ROLES.includes(expected))throw new AuthError(400,'Perfil no válido')
  const a=(await db.query('SELECT p.id,p.account_id AS "accountId",p.role FROM matchter.accounts a JOIN matchter.account_active_profiles s ON s.account_id=a.id JOIN matchter.account_profiles p ON p.account_id=a.id AND p.role=s.role WHERE a.auth_issuer=$1 AND a.auth_subject=$2',[identity.issuer,identity.subject])).rows[0]
  if(!a)throw new AuthError(404,'Completa tu perfil')
  if(a.role!==expected)throw new AuthError(409,'El perfil activo cambió. Actualiza la página.')
  return a
 }
 const customer=a=>{if(a.role!=='Cliente')throw new AuthError(403,'Cambia al perfil Cliente para contratar servicios')}
 async function target(a,v){const targetId=id(v)
  const row=(await db.query('SELECT p.id FROM matchter.swipe_cards c JOIN matchter.account_profiles p ON p.id=c.profile_id WHERE c.profile_id=$1 AND c.published=true AND p.account_id<>$2 AND p.role<>$3',[targetId,a.accountId,'Cliente'])).rows[0]
  if(!row)throw new AuthError(404,'Tarjeta no disponible')
  return targetId
 }
 async function openProject(projectId){const p=(await db.query('SELECT '+projectColumns+',p.owner_profile_id AS "ownerId",ap.account_id AS "ownerAccount" FROM matchter.swipe_public_projects p JOIN matchter.account_profiles ap ON ap.id=p.owner_profile_id WHERE p.id=$1 AND p.published=true AND ap.role=\'Cliente\' AND '+visiblePublication,[id(projectId)])).rows[0];if(!p)throw new AuthError(404,'Proyecto público no disponible');return p}
 async function checkProjectProvider(a,p){
  if(p.ownerAccount===a.accountId||p.targetRole!=='Todos'&&p.targetRole!==a.role)throw new AuthError(404,'Proyecto no disponible')
  if(p.details.targetWorkMode){const match=(await db.query('SELECT profile_id FROM matchter.swipe_cards WHERE profile_id=$1 AND work_mode=$2',[a.id,p.details.targetWorkMode])).rows[0];if(!match)throw new AuthError(404,'Proyecto no disponible para esta modalidad')}
 }
 async function saveProjectPhoto(q,a,p,projectId){
  if(p.referencePhoto===undefined)return
  const old=(await q.query('SELECT COALESCE(octet_length(reference_photo),0) AS size FROM matchter.swipe_public_projects WHERE id=$1 AND owner_profile_id=$2',[projectId,a.id])).rows[0]
  if(!old)throw new AuthError(404,'Proyecto no disponible')
  if(p.referencePhoto)await checkSwipeMediaQuota(q,a,p.referencePhoto.bytes.length,Number(old.size))
  await q.query('UPDATE matchter.swipe_public_projects SET reference_photo=$3,reference_sha256=$4 WHERE id=$1 AND owner_profile_id=$2',[projectId,a.id,p.referencePhoto?.bytes??null,p.referencePhoto?.sha256??null])
 }
 async function projectRequest(a,p,providerId,initiator,extra={}){
  const dedupe=createHash('sha256').update('public-project:'+p.id).digest('hex')
  const details={...p.details,category:p.category,publicProjectId:p.id,...extra}
  const row=(await db.query('INSERT INTO matchter.swipe_requests(sender_profile_id,recipient_profile_id,dedupe_key,details,initiated_by_profile_id) SELECT p.owner_profile_id,$2,$3,$4::jsonb,$5 FROM matchter.swipe_public_projects p JOIN matchter.account_profiles pp ON pp.id=$2 JOIN matchter.account_profiles cp ON cp.id=p.owner_profile_id WHERE p.id=$1 AND p.published=true AND '+visiblePublication+' AND cp.account_id<>pp.account_id AND pp.role<>\'Cliente\' AND (p.target_role=\'Todos\' OR p.target_role=pp.role) AND (COALESCE(p.details->>\'targetWorkMode\',\'\')=\'\' OR EXISTS(SELECT 1 FROM matchter.swipe_cards c WHERE c.profile_id=pp.id AND c.work_mode=p.details->>\'targetWorkMode\')) ON CONFLICT(sender_profile_id,recipient_profile_id,dedupe_key) DO NOTHING RETURNING id,status',[p.id,providerId,dedupe,JSON.stringify(details),initiator])).rows[0]
  if(row)return {request:row,duplicate:false}
  const existing=(await db.query('SELECT id,status FROM matchter.swipe_requests WHERE sender_profile_id=$1 AND recipient_profile_id=$2 AND dedupe_key=$3',[p.ownerId,providerId,dedupe])).rows[0]
  if(!existing)throw new AuthError(404,'Proyecto o perfil no disponible')
  return {request:existing,duplicate:true}
 }
 return Object.freeze({
  async publicProjects(header,role){const a=await actor(header,role);customer(a);const projects=(await db.query('SELECT '+projectColumns+' FROM matchter.swipe_public_projects p WHERE p.owner_profile_id=$1 AND '+visiblePublication+' ORDER BY p.created_at DESC LIMIT 100',[a.id])).rows;const pref=(await db.query('SELECT selected_project_id AS "selectedProjectId" FROM matchter.swipe_customer_preferences WHERE profile_id=$1',[a.id])).rows[0];return {projects,welcomeSeen:!!pref||projects.length>0,selectedProjectId:pref?(projects.some(p=>p.published&&p.id===pref.selectedProjectId)?pref.selectedProjectId:null):(projects.find(p=>p.published)?.id??null)}},
  async selectProject(header,body){shape(body,['role','projectId']);const a=await actor(header,body.role);customer(a);const projectId=body.projectId===null?null:id(body.projectId);const row=(await db.query('INSERT INTO matchter.swipe_customer_preferences(profile_id,selected_project_id) SELECT $1,$2::uuid WHERE $2::uuid IS NULL OR EXISTS(SELECT 1 FROM matchter.swipe_public_projects p WHERE p.id=$2 AND p.owner_profile_id=$1 AND p.published=true AND '+visiblePublication+') ON CONFLICT(profile_id) DO UPDATE SET selected_project_id=EXCLUDED.selected_project_id,updated_at=now() RETURNING selected_project_id AS "selectedProjectId"',[a.id,projectId])).rows[0];if(!row)throw new AuthError(404,'Proyecto no disponible');return {welcomeSeen:true,selectedProjectId:row.selectedProjectId}},
  async publishProject(header,body){shape(body,['role','project']);const a=await actor(header,body.role);customer(a);const p=validatePublicProject(body.project);const write=async q=>{const row=(await q.query('WITH created AS (INSERT INTO matchter.swipe_public_projects(owner_profile_id,category,target_role,details) VALUES ($1,$2,$3,$4::jsonb) RETURNING id,category,target_role AS "targetRole",details,published,created_at AS "createdAt"), selected AS (INSERT INTO matchter.swipe_customer_preferences(profile_id,selected_project_id) SELECT $1,id FROM created ON CONFLICT(profile_id) DO UPDATE SET selected_project_id=EXCLUDED.selected_project_id,updated_at=now() RETURNING selected_project_id) SELECT created.id,created.category,created."targetRole",created.details,created.published,created."createdAt",false AS "hasReferencePhoto" FROM created JOIN selected ON selected.selected_project_id=created.id',[a.id,p.category,p.targetRole,JSON.stringify(p.details)])).rows[0];await saveProjectPhoto(q,a,p,row.id);if(p.referencePhoto!==undefined)row.hasReferencePhoto=!!p.referencePhoto;return {project:row,welcomeSeen:true,selectedProjectId:row.id}};return p.referencePhoto!==undefined?withSwipeMediaTransaction(db,write):write(db)},
  async editProject(header,body){shape(body,['role','projectId','project']);const a=await actor(header,body.role);customer(a);const p=validatePublicProject(body.project);const write=async q=>{const row=(await q.query('UPDATE matchter.swipe_public_projects p SET category=$3,target_role=$4,details=$5::jsonb,updated_at=now() WHERE id=$1 AND owner_profile_id=$2 AND published=true AND '+visiblePublication+' RETURNING id,category,target_role AS "targetRole",details,published,created_at AS "createdAt",reference_photo IS NOT NULL AS "hasReferencePhoto"',[id(body.projectId),a.id,p.category,p.targetRole,JSON.stringify(p.details)])).rows[0];if(!row)throw new AuthError(404,'Proyecto no disponible');await saveProjectPhoto(q,a,p,row.id);if(p.referencePhoto!==undefined)row.hasReferencePhoto=!!p.referencePhoto;return {project:row}};return p.referencePhoto!==undefined?withSwipeMediaTransaction(db,write):write(db)},
  async closeProject(header,body){shape(body,['role','projectId']);const a=await actor(header,body.role);customer(a);const row=(await db.query('UPDATE matchter.swipe_public_projects SET published=false,updated_at=now() WHERE id=$1 AND owner_profile_id=$2 RETURNING id,published',[id(body.projectId),a.id])).rows[0];if(!row)throw new AuthError(404,'Proyecto no disponible');return {project:row}},
  async projectCards(header,query,savedOnly=false){const a=await actor(header,query.role);if(!isProvider(a.role))throw new AuthError(403,'Solo perfiles profesionales');const search=str(query.search??'',120),city=str(query.city??'',100),category=str(query.category??'',120);if(category&&!PROJECT_CATEGORIES.includes(category))throw new AuthError(400,'Categoría no válida');
   const rows=(await db.query('SELECT '+projectColumns+',COALESCE(f.saved,false) AS saved FROM matchter.swipe_public_projects p JOIN matchter.account_profiles ap ON ap.id=p.owner_profile_id LEFT JOIN matchter.swipe_project_favorites f ON f.project_id=p.id AND f.owner_profile_id=$1 WHERE p.published=true AND '+visiblePublication+' AND ap.role=\'Cliente\' AND ap.account_id<>$2 AND (p.target_role=\'Todos\' OR p.target_role=$3) AND (COALESCE(p.details->>\'targetWorkMode\',\'\')=\'\' OR EXISTS(SELECT 1 FROM matchter.swipe_cards c WHERE c.profile_id=$1 AND c.work_mode=p.details->>\'targetWorkMode\')) AND ($4=\'\' OR strpos(lower(p.details->>\'projectTitle\'||\' \'||p.category),lower($4))>0) AND ($5=\'\' OR p.details->>\'location\'=$5) AND ($6=\'\' OR p.category=$6) AND (NOT $7::boolean OR f.saved=true) ORDER BY p.created_at DESC LIMIT 100',[a.id,a.accountId,a.role,search,city,category,savedOnly])).rows
   return {projects:rows}
  },
  async projectFavorite(header,body){shape(body,['role','projectId','saved']);const a=await actor(header,body.role);if(!isProvider(a.role))throw new AuthError(403,'Solo perfiles profesionales');if(typeof body.saved!=='boolean')throw new AuthError(400,'Selección no válida');const pid=id(body.projectId);if(body.saved){const p=await openProject(pid);await checkProjectProvider(a,p);await db.query('INSERT INTO matchter.swipe_project_favorites(owner_profile_id,project_id,saved) VALUES ($1,$2,true) ON CONFLICT(owner_profile_id,project_id) DO UPDATE SET saved=true',[a.id,pid])}else await db.query('UPDATE matchter.swipe_project_favorites SET saved=false WHERE owner_profile_id=$1 AND project_id=$2',[a.id,pid]);return {projectId:pid,saved:body.saved}},
  async projectInterest(header,body){shape(body,['role','projectId','message','budget','antecedents']);const a=await actor(header,body.role);if(!isProvider(a.role))throw new AuthError(403,'Solo perfiles profesionales');const p=await openProject(body.projectId);await checkProjectProvider(a,p);const message=str(body.message,1000,true),antecedents=str(body.antecedents??'',1000),budget=body.budget??null;if(budget!==null&&(!Number.isSafeInteger(budget)||budget<0||budget>100000000000))throw new AuthError(400,'Presupuesto propuesto no válido');return projectRequest(a,p,a.id,a.id,{interestMessage:message,proposedBudget:budget,interestAntecedents:antecedents})},
  async projectInvite(header,body){shape(body,['role','projectId','targetId']);const a=await actor(header,body.role);customer(a);const p=await openProject(body.projectId);if(p.ownerId!==a.id)throw new AuthError(404,'Proyecto no disponible');const t=await target(a,body.targetId);return projectRequest(a,p,t,a.id)},

  async browse(header,query){const a=await actor(header,query.role);customer(a)
   const search=str(query.search??'',120),city=str(query.city??'',100),kind=query.kind??'',availability=query.availability??'',specialtyFilter=query.specialtyFilter??''
   if(typeof specialtyFilter!=='string'||specialtyFilter&&!Object.hasOwn(quickSpecialtyPatterns,specialtyFilter))throw new AuthError(400,'Especialidad no válida')
   const specialtyPattern=specialtyFilter?quickSpecialtyPatterns[specialtyFilter]:''
   const workMode=query.workMode??'';if(workMode&&(!projectModes.includes(workMode)||kind!=='Maestro o contratista'))throw new AuthError(400,'Modalidad no válida')
   if(!['','available','available_limited'].includes(availability))throw new AuthError(400,'Filtro de disponibilidad no válido')
   if(kind&&!isProvider(kind))throw new AuthError(400,'Categoría no válida')
   const rows=(await db.query('SELECT '+cardColumns+',COALESCE(f.saved,false) AS saved FROM matchter.swipe_cards c JOIN matchter.account_profiles p ON p.id=c.profile_id LEFT JOIN matchter.provider_availability av ON av.profile_id=c.profile_id LEFT JOIN matchter.provider_coverage cv ON cv.profile_id=c.profile_id LEFT JOIN matchter.swipe_favorites f ON f.target_profile_id=c.profile_id AND f.owner_profile_id=$1 WHERE c.published=true AND p.account_id<>$2 AND p.role<>\'Cliente\' AND ($3=\'\' OR strpos(lower(c.specialty||\' \'||c.display_name),lower($3))>0) AND ($4=\'\' OR c.city=$4) AND ($5=\'\' OR p.role=$5) AND ($6=\'\' OR av.status=\'available\' OR ($6=\'available_limited\' AND av.status=\'limited\')) AND ($7=\'\' OR translate(lower(c.specialty),\'áéíóúüñ\',\'aeiouun\') ~ $7) AND ($8=\'\' OR c.work_mode=$8) ORDER BY c.updated_at DESC,c.profile_id LIMIT 100',[a.id,a.accountId,search,city,kind,availability,specialtyPattern,workMode])).rows
   return {cards:await attachQaReputations(db,a,rows)}
  },
  async availability(header,role){const a=await actor(header,role);if(!isProvider(a.role))throw new AuthError(403,'Solo proveedores')
   const row=(await db.query('SELECT status FROM matchter.provider_availability WHERE profile_id=$1',[a.id])).rows[0]
   return {role:a.role,status:row?.status||null}
  },
  async setAvailability(header,body){shape(body,['role','status']);const a=await actor(header,body.role);if(!isProvider(a.role))throw new AuthError(403,'Solo proveedores')
   if(!validAvailability(body.status))throw new AuthError(400,'Disponibilidad no válida')
   const row=(await db.query('INSERT INTO matchter.provider_availability(profile_id,status) VALUES ($1,$2) ON CONFLICT(profile_id) DO UPDATE SET status=EXCLUDED.status,updated_at=now() RETURNING status',[a.id,body.status])).rows[0]
   return {role:a.role,status:row.status}
  },
  async coverage(header,role){const a=await actor(header,role);if(!isProvider(a.role))throw new AuthError(403,'Solo proveedores')
   const row=(await db.query('SELECT COALESCE(NULLIF(c.city,\'\'),d.city,\'\') AS city,cv.radius FROM matchter.account_profiles p LEFT JOIN matchter.swipe_cards c ON c.profile_id=p.id LEFT JOIN matchter.profile_details d ON d.profile_id=p.id LEFT JOIN matchter.provider_coverage cv ON cv.profile_id=p.id WHERE p.id=$1',[a.id])).rows[0]
   return {role:a.role,city:row?.city||'',radius:parseCoverage(row?.radius)}
  },
  async setCoverage(header,body){shape(body,['role','radius']);const a=await actor(header,body.role);if(!isProvider(a.role))throw new AuthError(403,'Solo proveedores')
   if(!coverageOptions.includes(body.radius))throw new AuthError(400,'Radio de cobertura no válido')
   const row=(await db.query('SELECT COALESCE(NULLIF(c.city,\'\'),d.city,\'\') AS city FROM matchter.account_profiles p LEFT JOIN matchter.swipe_cards c ON c.profile_id=p.id LEFT JOIN matchter.profile_details d ON d.profile_id=p.id WHERE p.id=$1',[a.id])).rows[0]
   if(!row?.city)throw new AuthError(400,'Indica una localidad de referencia')
   const saved=(await db.query('INSERT INTO matchter.provider_coverage(profile_id,radius) VALUES ($1,$2) ON CONFLICT(profile_id) DO UPDATE SET radius=EXCLUDED.radius,updated_at=now() RETURNING radius',[a.id,String(body.radius)])).rows[0]
   return {role:a.role,city:row.city,radius:parseCoverage(saved.radius)}
  },
  async own(header,role){const a=await actor(header,role);if(!isProvider(a.role))throw new AuthError(403,'Solo proveedores')
   const row=(await db.query('SELECT display_name AS "displayName",city,specialty,bio,work_mode AS "workMode",published FROM matchter.swipe_cards WHERE profile_id=$1',[a.id])).rows[0]
   return {card:row||null}
  },
  async publish(header,body){shape(body,['role','card']);const a=await actor(header,body.role),d=validateCard(a.role,body.card)
   const row=(await db.query('INSERT INTO matchter.swipe_cards(profile_id,display_name,city,specialty,bio,work_mode,published) VALUES ($1,$2,$3,$4,$5,$6,true) ON CONFLICT(profile_id) DO UPDATE SET display_name=EXCLUDED.display_name,city=EXCLUDED.city,specialty=EXCLUDED.specialty,bio=EXCLUDED.bio,work_mode=EXCLUDED.work_mode,published=true,updated_at=now() RETURNING display_name AS "displayName",city,specialty,bio,work_mode AS "workMode",published',[a.id,d.displayName,d.city,d.specialty,d.bio,d.workMode])).rows[0]
   return {card:row}
  },
  async hide(header,body){shape(body,['role']);const a=await actor(header,body.role);if(!isProvider(a.role))throw new AuthError(403,'Solo proveedores')
   await db.query('UPDATE matchter.swipe_cards SET published=false,updated_at=now() WHERE profile_id=$1',[a.id]);return {published:false}
  },
  async favorite(header,body){shape(body,['role','targetId','saved']);const a=await actor(header,body.role);customer(a)
   if(typeof body.saved!=='boolean')throw new AuthError(400,'Selección no válida')
   const t=body.saved?await target(a,body.targetId):id(body.targetId)
   if(body.saved)await db.query('INSERT INTO matchter.swipe_favorites(owner_profile_id,target_profile_id,saved) VALUES ($1,$2,true) ON CONFLICT(owner_profile_id,target_profile_id) DO UPDATE SET saved=true',[a.id,t])
   else await db.query('UPDATE matchter.swipe_favorites SET saved=false WHERE owner_profile_id=$1 AND target_profile_id=$2',[a.id,t])
   return {targetId:t,saved:body.saved}
  },
  async favorites(header,role){const a=await actor(header,role);customer(a)
   const rows=(await db.query('SELECT '+cardColumns+',true AS saved FROM matchter.swipe_favorites f JOIN matchter.swipe_cards c ON c.profile_id=f.target_profile_id JOIN matchter.account_profiles p ON p.id=c.profile_id LEFT JOIN matchter.provider_availability av ON av.profile_id=c.profile_id LEFT JOIN matchter.provider_coverage cv ON cv.profile_id=c.profile_id WHERE f.owner_profile_id=$1 AND f.saved=true AND c.published=true AND p.account_id<>$2 ORDER BY c.display_name LIMIT 100',[a.id,a.accountId])).rows
   return {cards:await attachQaReputations(db,a,rows)}
  },
  async invite(header,body){shape(body,['role','targetId','details']);const a=await actor(header,body.role);customer(a);const t=await target(a,body.targetId),{d,dedupe}=validateInvitation(body.details)
   const r=(await db.query('INSERT INTO matchter.swipe_requests(sender_profile_id,recipient_profile_id,dedupe_key,details) SELECT $1,c.profile_id,$3,$4::jsonb FROM matchter.swipe_cards c JOIN matchter.account_profiles p ON p.id=c.profile_id WHERE c.profile_id=$2 AND c.published=true AND p.account_id<>$5 AND p.role<>\'Cliente\' ON CONFLICT(sender_profile_id,recipient_profile_id,dedupe_key) DO NOTHING RETURNING id,status',[a.id,t,dedupe,JSON.stringify(d),a.accountId])).rows[0]
   if(r)return {request:r,duplicate:false}
   const existing=(await db.query('SELECT id,status FROM matchter.swipe_requests WHERE sender_profile_id=$1 AND recipient_profile_id=$2 AND dedupe_key=$3',[a.id,t,dedupe])).rows[0]
   if(!existing)throw new AuthError(404,'Tarjeta no disponible')
   return {request:existing,duplicate:true}
  },
  async requests(header,role){const a=await actor(header,role)
   const rows=(await db.query('SELECT '+requestColumns+',CASE WHEN COALESCE(r.initiated_by_profile_id,r.sender_profile_id)=$1 THEN \'outgoing\' ELSE \'incoming\' END AS direction,COALESCE(c.display_name,\'Cliente\') AS "providerName" FROM matchter.swipe_requests r LEFT JOIN matchter.swipe_cards c ON c.profile_id=r.recipient_profile_id WHERE r.sender_profile_id=$1 OR r.recipient_profile_id=$1 ORDER BY r.created_at DESC LIMIT 100',[a.id])).rows
   return {requests:rows}
  },
  async respond(header,body){shape(body,['role','requestId','decision']);const a=await actor(header,body.role),rid=id(body.requestId)
   if(!['accepted','rejected'].includes(body.decision))throw new AuthError(400,'Decisión no válida')
   const row=(await db.query('UPDATE matchter.swipe_requests SET status=$3,responded_at=now() WHERE id=$1 AND (CASE WHEN COALESCE(initiated_by_profile_id,sender_profile_id)=sender_profile_id THEN recipient_profile_id ELSE sender_profile_id END)=$2 AND status=\'pending\' RETURNING id,status,responded_at AS "respondedAt"',[rid,a.id,body.decision])).rows[0]
   if(!row)throw new AuthError(409,'Solicitud no disponible o ya respondida')
   return {request:row,match:row.status==='accepted'?{id:row.id,requestId:row.id}:null}
  }
 })
}
