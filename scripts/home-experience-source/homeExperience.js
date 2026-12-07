import {AuthError} from './identityAccounts.js';
const allowed=new Set(['swipe','play','works','projects','social','professional','account','last']);
const destinations=new Set([...allowed].filter(x=>x!=='last'));
export function createHomeExperienceService({db,verifyIdentity}){
 async function owned(header){const identity=await verifyIdentity(header);const {rows}=await db.query('SELECT id FROM matchter.accounts WHERE auth_issuer=$1 AND auth_subject=$2',[identity.issuer,identity.subject]);if(!rows[0])throw new AuthError(404,'Completa tu perfil');return rows[0].id;}
 const select='SELECT start_section AS "startSection",last_section AS "lastSection" FROM matchter.account_home_preferences WHERE account_id=$1';
 return Object.freeze({
  async get(header){const id=await owned(header);return (await db.query(select,[id])).rows[0]||{startSection:'swipe',lastSection:null};},
  async save(header,body){const id=await owned(header);if(!body||Object.keys(body).length!==1||!allowed.has(body.startSection))throw new AuthError(400,'Pantalla de inicio no válida');return (await db.query('INSERT INTO matchter.account_home_preferences(account_id,start_section) VALUES($1,$2) ON CONFLICT(account_id) DO UPDATE SET start_section=EXCLUDED.start_section,updated_at=now() RETURNING start_section AS "startSection",last_section AS "lastSection"',[id,body.startSection])).rows[0];},
  async remember(header,body){const id=await owned(header);if(!body||Object.keys(body).length!==1||!destinations.has(body.lastSection))throw new AuthError(400,'Sección no válida');return (await db.query('INSERT INTO matchter.account_home_preferences(account_id,last_section) VALUES($1,$2) ON CONFLICT(account_id) DO UPDATE SET last_section=EXCLUDED.last_section,updated_at=now() RETURNING start_section AS "startSection",last_section AS "lastSection"',[id,body.lastSection])).rows[0];}
 });
}
