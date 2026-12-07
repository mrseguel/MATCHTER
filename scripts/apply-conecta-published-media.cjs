// Populate existing Conecta detail routes with already published Social/Professional media.
const fs=require('node:fs'),assert=require('node:assert/strict');
const path='client/src/features/auth/SwipeRealVisual.jsx';
let s=fs.readFileSync(path,'utf8');
function once(a,b){assert.equal(s.split(a).length,2,'Expected media integration anchor: '+a.slice(0,160));s=s.replace(a,()=>b)}
s="import {PublishedAvatar,PublishedProfilePortfolio,PublishedProfileExperience} from './ConectaPublishedMedia.jsx'\n"+s;
once('function ProfilePortrait({card,onIdentity})','function ProfilePortrait({client,card,onIdentity})');
once(' const [failed,setFailed]=useState(false)\n return <div className="av sw-live-avatar"',' return <div className="av sw-live-avatar"');
once('{card.publicProfilePhotoUrl&&!failed?<img src={card.publicProfilePhotoUrl} alt="" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:initials(card.name)}','<PublishedAvatar client={client} id={card.id} legacyUrl={card.publicProfilePhotoUrl} initials={initials(card.name)}/>');
once('<ProfilePortrait key={card.id+', '<ProfilePortrait client={client} key={card.id+');
once('<div className="av sw-live-detail-avatar">{initials(card.name)}</div>','<div className="av sw-live-detail-avatar"><PublishedAvatar client={client} id={card.id} legacyUrl={card.publicProfilePhotoUrl} initials={initials(card.name)}/></div>');
once('<small>Sin fotografía publicada</small><AvailabilityBadge','<AvailabilityBadge');
const portfolioStart=s.indexOf('{portfolio?<div className="card sw-live-empty">');
assert.ok(portfolioStart>0,'Portfolio placeholder');
const portfolioEnd=s.indexOf(':<><h2>Sobre mí</h2>',portfolioStart);
assert.ok(portfolioEnd>portfolioStart);
s=s.slice(0,portfolioStart)+'{portfolio?<PublishedProfilePortfolio client={client} id={card.id}/>'+s.slice(portfolioEnd);
once('<div className="card"><div className="row sp"><b>Portafolio de proyectos</b><button type="button" className="chip" onClick={onPortfolio}>Ver portafolio</button></div><p className="mut">Contenido audiovisual aún no disponible.</p></div>','<PublishedProfileExperience client={client} id={card.id}/><PublishedProfilePortfolio client={client} id={card.id} compact onPortfolio={onPortfolio}/>');
assert.match(s,/onIdentity=\{onIdentity\}|identityActivation\(onIdentity\)/);
assert.match(s,/PublicationDetailScreen/);
assert.match(s,/SwipeRealActions/);
fs.writeFileSync(path,s);
console.log('MATCHTER_CONECTA_PUBLISHED_AVATAR_PORTFOLIO_AND_EXPERIENCE_OK');
