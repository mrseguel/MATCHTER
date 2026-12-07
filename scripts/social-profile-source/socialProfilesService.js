import {AuthError} from './identityAccounts.js';
import {validateSwipeMedia} from './swipeMediaService.js';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const fail=(status,message)=>{throw new AuthError(status,message)};
const slots=['avatar','cover','work1','work2','work3','work4','work5','work6'];
const limits={displayName:150,handle:32,city:100,bio:600,specialty:150,experience:3000,training:1500};
const fields=Object.keys(limits);
const defaults={displayName:'',handle:'',city:'',bio:'',specialty:'',experience:'',training:'',years:null,published:false,showProjects:false};
const columns='s.display_name AS "displayName",s.handle,s.city,s.bio,s.specialty,s.experience,s.years,s.training,s.published,s.show_projects AS "showProjects"';
export function cleanSocial(body,role){
 if(!body||Array.isArray(body)||Object.keys(body).some(k=>![...fields,'years','published','showProjects'].includes(k)))fail(400,'Solicitud no válida');
 const out={...defaults};
 for(const k of fields){if(typeof body[k]!=='string'||body[k].length>limits[k])fail(400,'Revisa los antecedentes del perfil');out[k]=body[k].trim()}
 if(out.handle&&!/^[a-zA-Z0-9._]{3,32}$/.test(out.handle))fail(400,'Nombre de usuario no válido');
 if(body.years!==null&&(!Number.isInteger(body.years)||body.years<0||body.years>80))fail(400,'Años de experiencia no válidos');
 if(typeof body.published!=='boolean'||typeof body.showProjects!=='boolean'||body.published&&!out.displayName)fail(400,'Completa el nombre y la visibilidad del perfil');
 out.years=body.years;out.published=body.published;out.showProjects=role==='Cliente'&&body.showProjects;
 if(role==='Cliente'){out.specialty='';out.experience='';out.training='';out.years=null}
 return out;
}
export function createSocialProfilesService({db,verifyIdentity}){
 async function actor(header){const identity=await verifyIdentity(header);const row=(await db.query('SELECT p.id,p.role FROM matchter.accounts a JOIN matchter.account_active_profiles ap ON ap.account_id=a.id JOIN matchter.account_profiles p ON p.account_id=a.id AND p.role=ap.role WHERE a.auth_issuer=$1 AND a.auth_subject=$2',[identity.issuer,identity.subject])).rows[0];if(!row)fail(404,'Perfil no disponible');return row}
 async function profile(a,target){if(target!==undefined&&target!==null&&(typeof target!=='string'||!uuid.test(target)))fail(400,'Perfil no válido');const id=target||a.id,own=id===a.id;
 const row=(await db.query('SELECT p.id,p.role,'+columns+',c.display_name AS "swipeName",c.city AS "swipeCity",c.specialty AS "swipeSpecialty",c.bio AS "swipeBio",c.published AS "swipePublished" FROM matchter.account_profiles p LEFT JOIN matchter.public_social_profiles s ON s.profile_id=p.id LEFT JOIN matchter.swipe_cards c ON c.profile_id=p.id WHERE p.id=$1',[id])).rows[0];
 if(!row||!own&&!row.published&&!row.swipePublished)fail(404,'Este perfil aún no está disponible públicamente');
 const published=row.published===true,custom=own||published;
 const d={...defaults};for(const k of Object.keys(defaults))if(custom&&row[k]!=null)d[k]=row[k];
 if(row.swipePublished){if(!d.displayName)d.displayName=row.swipeName||'';if(!d.city)d.city=row.swipeCity||'';if(!d.specialty)d.specialty=row.swipeSpecialty||'';if(!d.bio)d.bio=row.swipeBio||''}
 const photos=custom?(await db.query('SELECT slot FROM matchter.social_profile_photos WHERE profile_id=$1 ORDER BY slot',[id])).rows.map(x=>x.slot):[];
 const counts=(await db.query('SELECT (SELECT count(*)::int FROM matchter.social_follows WHERE target_id=$1 AND following=true) AS followers,(SELECT count(*)::int FROM matchter.social_follows WHERE follower_id=$1 AND following=true) AS following,EXISTS(SELECT 1 FROM matchter.social_follows WHERE follower_id=$2 AND target_id=$1 AND following=true) AS followed',[id,a.id])).rows[0];
 const projects=row.role==='Cliente'&&(own||published&&d.showProjects)?(await db.query("SELECT id,details->>'projectTitle' AS title,details->>'description' AS description,reference_photo IS NOT NULL AS \"hasPhoto\" FROM matchter.swipe_public_projects WHERE owner_profile_id=$1 AND published=true ORDER BY created_at DESC LIMIT 20",[id])).rows.map(x=>({id:x.id,title:String(x.title||'Proyecto').slice(0,150),description:String(x.description||'').slice(0,500),hasPhoto:x.hasPhoto===true})):[];
 const highlights=custom?(await db.query('SELECT slot,title,description,bytes IS NOT NULL AS "hasPhoto", (CASE WHEN bytes IS NULL THEN 0 ELSE 1 END+cardinality(extra_photos)) AS "photoCount" FROM matchter.social_highlights WHERE profile_id=$1 ORDER BY slot',[id])).rows:[];
 return {id,role:row.role,own,published,details:d,photos,projects,highlights,followers:counts?.followers??0,following:counts?.following??0,followed:counts?.followed===true,videoCount:null,score:null,completed:null};
 }
 async function readPhoto(a,query){const p=await profile(a,query.profileId);let row;
 if(query.projectId!==undefined){if(!p.projects.some(x=>x.id===query.projectId&&x.hasPhoto))fail(404,'Fotografía no disponible');row=(await db.query("SELECT reference_photo AS bytes FROM matchter.swipe_public_projects WHERE id=$1 AND owner_profile_id=$2 AND published=true AND ($2=$3 OR EXISTS(SELECT 1 FROM matchter.public_social_profiles WHERE profile_id=$2 AND published=true AND show_projects=true))",[query.projectId,p.id,a.id])).rows[0]}
 else if(typeof query.slot==='string'&&/^highlight(?:[1-9]|1[0-2])$/.test(query.slot)){const slot=Number(query.slot.slice(9)),index=query.index===undefined?0:Number(query.index),h=p.highlights.find(x=>x.slot===slot);if(!h||!Number.isInteger(index)||index<0||index>=Number(h.photoCount||0))fail(404,'Fotografía no disponible');row=(await db.query('SELECT CASE WHEN $4::int=0 THEN h.bytes ELSE h.extra_photos[$4::int] END AS bytes FROM matchter.social_highlights h LEFT JOIN matchter.public_social_profiles s ON s.profile_id=h.profile_id WHERE h.profile_id=$1 AND h.slot=$2 AND (h.profile_id=$3 OR s.published=true)',[p.id,slot,a.id,index])).rows[0]}
 else {if(!slots.includes(query.slot)||!p.photos.includes(query.slot))fail(404,'Fotografía no disponible');row=(await db.query('SELECT f.bytes FROM matchter.social_profile_photos f LEFT JOIN matchter.public_social_profiles s ON s.profile_id=f.profile_id WHERE f.profile_id=$1 AND f.slot=$2 AND (f.profile_id=$3 OR s.published=true)',[p.id,query.slot,a.id])).rows[0]}
 return {photo:row?.bytes?{mediaType:'image/jpeg',base64:Buffer.from(row.bytes).toString('base64')}:null}
 }
 return Object.freeze({
 async get(header,target){return profile(await actor(header),target)},
 async search(header,query){await actor(header);if(typeof query!=='string'||!query.trim()||query.length>100)fail(400,'Escribe un término de búsqueda válido');const term=query.trim().replace(/^@/,'');if(!term)fail(400,'Escribe un término de búsqueda válido');const rows=(await db.query(`SELECT p.id,p.role,CASE WHEN s.published THEN s.display_name ELSE c.display_name END AS name,CASE WHEN s.published THEN s.handle ELSE '' END AS handle FROM matchter.account_profiles p LEFT JOIN matchter.public_social_profiles s ON s.profile_id=p.id LEFT JOIN matchter.swipe_cards c ON c.profile_id=p.id WHERE (s.published=true OR c.published=true) AND ((s.published=true AND (strpos(lower(concat_ws(' ',s.display_name,s.handle,s.bio,s.specialty,s.city)),lower($1))>0)) OR (c.published=true AND strpos(lower(concat_ws(' ',c.display_name,c.bio,c.specialty,c.city)),lower($1))>0)) ORDER BY p.id LIMIT 30`,[term])).rows;return {profiles:rows.map(r=>({id:r.id,role:r.role,name:r.name||'Perfil MATCHTER',handle:r.handle||''}))}},

 async save(header,body){const a=await actor(header),d=cleanSocial(body,a.role);await db.query('INSERT INTO matchter.public_social_profiles(profile_id,display_name,handle,city,bio,specialty,experience,years,training,published,show_projects) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT(profile_id) DO UPDATE SET display_name=EXCLUDED.display_name,handle=EXCLUDED.handle,city=EXCLUDED.city,bio=EXCLUDED.bio,specialty=EXCLUDED.specialty,experience=EXCLUDED.experience,years=EXCLUDED.years,training=EXCLUDED.training,published=EXCLUDED.published,show_projects=EXCLUDED.show_projects,updated_at=now()',[a.id,d.displayName,d.handle,d.city,d.bio,d.specialty,d.experience,d.years,d.training,d.published,d.showProjects]);return profile(a)},
 async photo(header,query){return readPhoto(await actor(header),query)},
 async publicGet(target){if(typeof target!=='string'||!uuid.test(target))fail(404,'Perfil no disponible');const p=await profile({id:null},target);if(!p.published)fail(404,'Este perfil no está publicado');return p},
 async publicPhoto(query){if(typeof query.profileId!=='string'||!uuid.test(query.profileId))fail(404,'Perfil no disponible');const p=await profile({id:null},query.profileId);if(!p.published)fail(404,'Este perfil no está publicado');return readPhoto({id:null},query)},
 async savePhoto(header,body){const a=await actor(header);if(!body||!slots.includes(body.slot)||a.role==='Cliente'&&body.slot.startsWith('work')||Object.keys(body).some(k=>!['slot','file','remove','consent'].includes(k)))fail(400,'Fotografía no válida');if(body.remove===true){await db.query('DELETE FROM matchter.social_profile_photos WHERE profile_id=$1 AND slot=$2',[a.id,body.slot]);return profile(a)}if(body.consent!==true)fail(400,'Confirma la autorización de publicación');const f=validateSwipeMedia(body.file,true);await db.query('INSERT INTO matchter.social_profile_photos(profile_id,slot,bytes) VALUES($1,$2,$3) ON CONFLICT(profile_id,slot) DO UPDATE SET bytes=EXCLUDED.bytes',[a.id,body.slot,f.bytes]);return profile(a)},
 async saveHighlight(header,body){const a=await actor(header);
 if(!body||!Number.isInteger(body.slot)||body.slot<1||body.slot>12||Object.keys(body).some(k=>!['slot','title','file','files','description','consent','remove'].includes(k)))fail(400,'Proyecto destacado no válido');
 if(body.remove===true){await db.query('DELETE FROM matchter.social_highlights WHERE profile_id=$1 AND slot=$2',[a.id,body.slot]);return profile(a)}
 if(typeof body.title!=='string'||!body.title.trim()||body.title.trim().length>30||body.consent!==true)fail(400,'Indica un nombre y autoriza la publicación');
 if(body.description!==undefined&&(typeof body.description!=='string'||body.description.length>500))fail(400,'Descripción no válida');
 if(body.files!==undefined&&(!Array.isArray(body.files)||body.files.length<1||body.files.length>5||body.file!=null))fail(400,'Selecciona entre una y cinco fotografías');
 const photos=body.files?.map(f=>validateSwipeMedia(f,true).bytes),bytes=photos?photos[0]:body.file?validateSwipeMedia(body.file,true).bytes:null;
 await db.query("INSERT INTO matchter.social_highlights(profile_id,slot,title,bytes,description,extra_photos) VALUES($1,$2,$3,$4,COALESCE($5::text,''),COALESCE($6::bytea[],'{}'::bytea[])) ON CONFLICT(profile_id,slot) DO UPDATE SET title=EXCLUDED.title,bytes=COALESCE(EXCLUDED.bytes,matchter.social_highlights.bytes),description=COALESCE($5::text,matchter.social_highlights.description),extra_photos=COALESCE($6::bytea[],matchter.social_highlights.extra_photos)",[a.id,body.slot,body.title.trim(),bytes,body.description?.trim()??null,photos?photos.slice(1):null]);return profile(a)
 },
 async follow(header,body){const a=await actor(header);if(!body||Object.keys(body).length!==2||typeof body.following!=='boolean'||typeof body.targetId!=='string'||!uuid.test(body.targetId))fail(400,'Solicitud no válida');const p=await profile(a,body.targetId);if(p.own)fail(400,'No puedes seguir tu propio perfil');await db.query('INSERT INTO matchter.social_follows(follower_id,target_id,following) VALUES($1,$2,$3) ON CONFLICT(follower_id,target_id) DO UPDATE SET following=EXCLUDED.following',[a.id,p.id,body.following]);return profile(a,p.id)}
 });
}
