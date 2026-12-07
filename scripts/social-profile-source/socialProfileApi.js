export async function socialRequest(client,action='',body,query={}){
 if(client?.publicVisitor===true){if(body||!['','photo'].includes(action))throw Error('Inicia sesión para participar.');const params=new URLSearchParams(Object.entries(query).filter(([,v])=>v!=null));const r=await fetch('/api/auth-preview/profiles/social/public'+(action?'/'+action:'')+'?'+params);const d=await r.json().catch(()=>null);if(!r.ok||!d)throw Error(d?.message||'Perfil no disponible');return d}
 const token=await client.getJWTToken();if(typeof token!=='string'||!/^[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+\.[-_A-Za-z0-9]+$/.test(token))throw Error('Sesión no válida');
 const params=new URLSearchParams(Object.entries(query).filter(([,v])=>v!=null));
 const r=await fetch('/api/auth-preview/profiles/social'+(action?'/'+action:'')+(params.size?'?'+params:''),{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const d=await r.json().catch(()=>null);if(!r.ok||!d)throw Error(d?.message||'No se pudo consultar el perfil');return d;
}
