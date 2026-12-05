// Provider-issued Orders redirect, validated without calling the provider or moving money.
export function validDossierMpRedirect(raw,orderId){
 if(typeof raw!=='string'||raw.length>4096||/[\r\n]/.test(raw)||typeof orderId!=='string'||!/^ORDTST[A-Z0-9]{10,50}$/.test(orderId))return false;
 try{const u=new URL(raw),params=u.searchParams;
 if(u.origin!=='https://www.mercadopago.cl'||u.pathname!=='/checkout/v1/redirect'||u.username||u.password||u.hash||params.getAll('order_id').length!==1||params.get('order_id')!==orderId)return false;
 if([...params.keys()].some(k=>!['order_id','pref_id','sandbox'].includes(k))||params.getAll('pref_id').length>1||params.getAll('sandbox').length>1)return false;
 if(params.has('pref_id')&&!/^[A-Za-z0-9_-]{1,160}$/.test(params.get('pref_id')))return false;
 if(params.has('sandbox')&&params.get('sandbox')!=='true')return false;
 return true;
 }catch{return false}
}
