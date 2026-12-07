export const HOME_OPTIONS=Object.freeze([
 ['swipe','Swipe','Encuentra profesionales y proyectos.','layers'],
 ['play','PLAY','Explora contenido de la comunidad.','play'],
 ['works','WORKS','Descubre oportunidades laborales.','work'],
 ['projects','Mis proyectos','Gestiona tus proyectos y consulta su avance.','folder'],
 ['social','Mi perfil social','Accede directamente a tu espacio social.','users'],
 ['professional','Mi perfil profesional','Consulta tu trayectoria y portafolio.','profile'],
 ['account','Mi cuenta','Administra tus antecedentes y servicios.','gear'],
 ['last','Última sección utilizada','Continúa desde el módulo donde estabas.','history']
]);
export const WELCOME_OPTIONS=Object.freeze([
 ['find-professionals','Buscar profesionales','Encuentra a la persona ideal para tu proyecto.','swipe','swipe'],
 ['find-projects','Encontrar nuevos proyectos','Conecta con clientes que necesitan tus servicios.','swipe','folder'],
 ['find-work','Buscar oportunidades laborales','Encuentra ofertas de trabajo en construcción.','works','work'],
 ['community','Explorar la comunidad','Descubre videos, proyectos, personas y nuevas ideas.','play','community'],
 ['identity','Crear mi identidad social y profesional','Personaliza tu perfil, comparte contenido y presenta tu trayectoria.','social','identity']
]);
export const DESTINATIONS=Object.freeze(HOME_OPTIONS.map(o=>o[0]).filter(x=>x!=='last'));
export function resolveHome(preference,last,available){const enabled=new Set(available||[]),candidate=preference==='last'?last:preference;return DESTINATIONS.includes(candidate)&&enabled.has(candidate)?candidate:enabled.has('swipe')?'swipe':enabled.has('account')?'account':null;}
export function profileTabs({owner,professional}){return ['social',...(professional?['professional']:[]),...(owner?['account']:[])];}
