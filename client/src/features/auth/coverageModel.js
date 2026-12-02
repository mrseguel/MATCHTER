import {LOCALITY_POINTS} from './localityPoints.js'
import {referenceLocality,localityDistance} from './localityDistance.js'
export const COVERAGE_OPTIONS=Object.freeze([10,25,50,100,200,'national'])
export const validCoverage=v=>COVERAGE_OPTIONS.includes(v)
export const coverageLabel=v=>v==='national'?'Todo Chile':validCoverage(v)?v+' km':'Sin indicar'
export function coverageRelation(reference,city,radius){
 if(!validCoverage(radius)||!referenceLocality(reference)||!referenceLocality(city))return null
 return radius==='national'||localityDistance(reference,city)<=radius
}
export function mapGeometry(city,radius,zoomOffset=0){
 const locality=referenceLocality(city);if(!locality)return null
 const [lat,lon]=LOCALITY_POINTS[locality],national=radius==='national'
 const zoom=Math.max(2,Math.min(15,(national?3:radius===200?6:radius===100?7:radius===50?8:radius===25?9:radius===10?10:12)+zoomOffset))
 const n=2**zoom,world=256*n,w=320,h=220
 const project=(a,b)=>[(b+180)/360*world,(1-Math.asinh(Math.tan(a*Math.PI/180))/Math.PI)/2*world]
 const [cx,cy]=project(national?-36:lat,national?-71:lon),[px,py]=project(lat,lon),left=cx-w/2,top=cy-h/2
 const tiles=[]
 for(let x=Math.floor(left/256);x<=Math.floor((left+w)/256);x++)for(let y=Math.floor(top/256);y<=Math.floor((top+h)/256);y++)if(y>=0&&y<n)tiles.push({x:x*256-left,y:y*256-top,url:'https://tile.openstreetmap.org/'+zoom+'/'+((x%n+n)%n)+'/'+y+'.png'})
 const radiusPx=typeof radius==='number'&&validCoverage(radius)?radius*1000/(40075016.686*Math.cos(lat*Math.PI/180)/world):0
 return {tiles,markerX:px-left,markerY:py-top,radiusPx,zoom}
}
