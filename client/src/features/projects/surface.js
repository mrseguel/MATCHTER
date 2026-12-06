// Superficie de publicaciones: las nuevas entradas siempre se expresan en m².
// Los textos históricos no numéricos se conservan sin atribuirles una unidad falsa.
export function surfaceInput(value){
 const raw=String(value??'').trim();
 const match=raw.match(/^([0-9]+(?:[.,][0-9]+)?)\s*(?:m[²2]|metros cuadrados)?$/i);
 return match?match[1].replace(',', '.'):'';
}
export function surfaceLabel(value){
 const raw=String(value??'').trim(), numeric=surfaceInput(raw);
 if(!numeric)return raw;
 return Number(numeric)>0?numeric.replace('.', ',')+' m²':raw;
}
export function surfaceValue(value){
 const numeric=surfaceInput(value);
 if(!numeric||!Number.isFinite(Number(numeric))||Number(numeric)<=0)return '';
 return numeric+' m²';
}
