import {LOCALITY_POINTS} from './localityPoints.js'
const normalized=v=>typeof v==='string'?v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase():''
const names=new Map(Object.keys(LOCALITY_POINTS).map(city=>[normalized(city),city]))
export function referenceLocality(value){return names.get(normalized(value))||null}
export function localityDistance(from,to){
 const a=referenceLocality(from),b=referenceLocality(to)
 if(!a||!b)return null
 if(a===b)return 0
 const [lat1,lon1]=LOCALITY_POINTS[a],[lat2,lon2]=LOCALITY_POINTS[b],rad=Math.PI/180
 const h=Math.sin((lat2-lat1)*rad/2)**2+Math.cos(lat1*rad)*Math.cos(lat2*rad)*Math.sin((lon2-lon1)*rad/2)**2
 return 6371.0088*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))))
}
export function distanceLabel(km){
 if(!Number.isFinite(km)||km<0)return ''
 if(km===0)return 'En tu localidad'
 if(km<1)return 'A menos de 1 km de ti'
 return 'A '+Math.round(km).toLocaleString('es-CL')+' km de ti'
}
export function withinRadius(from,to,radius){
 if(radius===null||!referenceLocality(from))return true
 const km=localityDistance(from,to)
 return km!==null&&km<=radius
}
