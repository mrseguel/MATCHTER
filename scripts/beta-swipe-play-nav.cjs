// Apply to an already assembled visual beta, after its existing navigation patches.
// Deliberately change only the first icon and import; leave all other items, tooltip,
// pointer handlers and the center publish button as assembled in the approved build.
const fs=require('node:fs');
const p='client/src/features/settings/Appearance.jsx';
let s=fs.readFileSync(p,'utf8');
const old="['explorar',Compass,'Explorar']",next="['explorar',SwipeNavIcon,'SWIPE']";
if(!s.includes(next)){
 if(s.split(old).length!==2)throw Error('No se encontró el icono Explorar de la beta aprobada');
 s=s.replace(old,next);
}
const line="import {SwipeNavIcon} from './SwipeNavIcon.jsx';";
if(!s.includes(line))s=line+'\n'+s;
fs.writeFileSync(p,s);
console.log('SWIPE original (3 s) y destello de contorno Play: parche acotado, demás elementos intactos.');
