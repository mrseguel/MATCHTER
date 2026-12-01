// Reuse the generated approved visual components, after legacy visual transforms.
const fs=require('node:fs'),assert=require('node:assert/strict');
const p='client/src/features/settings/Appearance.jsx';let s=fs.readFileSync(p,'utf8');
function once(a,b){assert.equal(s.split(a).length,2,'Appearance anchor: '+a);s=s.replace(a,b)}
once("export function IconNavigation({","export function IconNavigation({functional=false,availableTabs=[],");
once("items.map(([k,BaseIcon,baseLabel])=>{","(functional?items.map(item=>item[0]==='contratos'?['proyectos',FunctionalFolderIcon,'Mis proyectos']:item[0]==='explorar'?['explorar',FunctionalSwipeIcon,'Explorar']:item):items).map(([k,BaseIcon,baseLabel])=>{");
once("const active=!publish&&(tab===k||","const unavailable=functional&&!availableTabs.includes(k);\n const active=!publish&&(tab===k||!functional&&(");
const start=s.indexOf('const unavailable=functional'),end=s.indexOf(';',s.indexOf('const active=',start));assert.ok(start>=0&&end>start);
s=s.slice(0,end)+')'+s.slice(end);
once('aria-label={label} aria-current={active?', 'aria-label={unavailable?label+" · pendiente de integración":label} aria-disabled={unavailable||undefined} aria-current={active?');
once("if(publish){onPublish?.();return}goTab(k)","if(unavailable)return;if(publish){onPublish?.();return}goTab(k)");
once("SettingsPanel({mode,setMode,onProfile,onLogout,onWallet})","SettingsPanel({mode,setMode,onProfile,onLogout,onWallet,functional=false,walletAvailable=true})");
once("const active=title==='Mi cuenta'&&['Editar datos personales','Wallet'].includes(label);","const active=title==='Mi cuenta'&&['Editar datos personales','Wallet'].includes(label)&&(!functional||label!=='Wallet'||walletAvailable);");
s="import {FolderOpen as FunctionalFolderIcon} from 'lucide-react';\nimport {SwipeNavIcon as FunctionalSwipeIcon} from './SwipeNavIcon.jsx';\n"+s;
fs.writeFileSync(p,s);
console.log('MATCHTER_APPROVED_APPEARANCE_ADAPTER_OK');
