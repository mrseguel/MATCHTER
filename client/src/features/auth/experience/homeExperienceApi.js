import {HOME_OPTIONS,DESTINATIONS} from './homeExperienceModel.js';
const values=new Set(HOME_OPTIONS.map(x=>x[0]));
export async function homeRequest(client,action='get',value,fetcher=fetch){
 if(!['get','save','remember'].includes(action))throw Error('Operación no válida');
 const token=await client.getJWTToken();
 if(typeof token!=='string'||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(token))throw Error('No se pudo comprobar tu sesión');
 const body=action==='save'?{startSection:value}:action==='remember'?{lastSection:value}:null;
 if(action==='save'&&!values.has(value)||action==='remember'&&!DESTINATIONS.includes(value))throw Error('Pantalla no válida');
 const res=await fetcher('/api/auth-preview/profiles/home'+(action==='remember'?'/last':''),{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await res.json().catch(()=>null);
 if(!res.ok)throw Error(data?.message||'No se pudo consultar la pantalla de inicio');
 if(!data||!values.has(data.startSection)||!(data.lastSection===null||DESTINATIONS.includes(data.lastSection)))throw Error('Respuesta de preferencias no válida');
 return {startSection:data.startSection,lastSection:data.lastSection};
}
