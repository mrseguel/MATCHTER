import {ROLE_DISPLAY} from '../../profileRoles.js'
export const privateLegalFields=Object.freeze({personal:['personalRut','phone','address','birthDate'],business:['businessRut','tradeName','activity','taxAddress','representativeName','representativeRut','businessEmail','businessPhone']})
const valid=(v,group)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===privateLegalFields[group].length&&privateLegalFields[group].every(k=>typeof v[k]==='string')
export async function legalRequest(client,role,change,fetcher=fetch){
 if(!Object.hasOwn(ROLE_DISPLAY,role))throw Error('Perfil no válido')
 const token=await client.getJWTToken()
 if(typeof token!=='string'||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(token))throw Error('No se pudo comprobar tu sesión')
 const saving=change!==undefined,url='/api/auth-preview/profiles/legal-details'+(saving?'':'?role='+encodeURIComponent(role))
 const response=await fetcher(url,{method:saving?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+token,...(saving?{'Content-Type':'application/json'}:{})},...(saving?{body:JSON.stringify({role,...change})}:{})})
 const data=await response.json().catch(()=>null)
 if(!response.ok)throw Error(data?.message||'No se pudieron consultar los antecedentes')
 if(data?.role!==role||(saving?data.group!==change.group||!valid(data.values,change.group):!valid(data.personal,'personal')||(role==='Cliente'?data.business!==null:!valid(data.business,'business'))))throw Error('Respuesta de antecedentes no válida')
 return data
}
