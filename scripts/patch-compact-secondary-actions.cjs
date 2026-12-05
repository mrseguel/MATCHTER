// Exact static labels only. Keep primary confirmation/payment/contract actions untouched.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const re=/<button(?=\s)(?:(?!<\/?button\b)[\s\S])*?>\s*(?:Cerrar|Cancelar|Volver|Limpiar|Modificar calificación)\s*<\/button>/g;
function mark(s){return s.replace(re,b=>b.includes('data-mt-secondary=')?b:b.replace('<button','<button data-mt-secondary="true"'))}
assert.ok(mark('<button className="btn">Cerrar</button>').includes('data-mt-secondary="true"'));
assert.equal(mark('<button className="btn">Pagar y activar mi proyecto</button>'),'<button className="btn">Pagar y activar mi proyecto</button>');
const changed=[];
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(/\.(jsx|js)$/.test(p)&&!p.endsWith('.test.js')&&!p.endsWith('.test.jsx')){const s=fs.readFileSync(p,'utf8'),out=mark(s);if(s!==out){fs.writeFileSync(p,out);changed.push(p)}}}}
function apply(){walk('client/src');console.log('MATCHTER_COMPACT_SECONDARY_ACTIONS_OK '+JSON.stringify(changed))}
module.exports={apply,mark};
