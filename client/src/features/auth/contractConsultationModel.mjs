// Mirror the server's serviceFeeReady policy for display only. Never authorizes payments or signatures.
export function formalizedContract(c,{upgrade=false}={}){
 if(!c||upgrade||!c.confirmed?.client||!c.confirmed?.provider||!c.terms||!c.digest)return false;
 if(c.mode!=='simple'&&!(c.mode==='notary'&&c.notaryDemo?.authorizedAt))return false;
 const fee=c.terms.serviceFee,paid=!!c.serviceFeePaidAt,direct=c.terms.paymentMode==='direct',bilateral=fee?.version===2;
 if(fee?.version===3)return direct&&fee.payer==='client'&&fee.amount===4990&&paid;
 if(direct)return bilateral&&paid&&c.providerFeeMode==='upfront'&&!!c.providerFeePaidAt;
 return !fee||paid&&(!bilateral||c.providerFeeMode==='deferred'||c.providerFeeMode==='upfront'&&!!c.providerFeePaidAt);
}
export const serviceConditions='Una vez completada la gestión contractual y prestados los servicios asociados, la decisión de no iniciar o continuar los trabajos acordados no dará derecho, por sí sola, a la devolución de la tarifa de servicio MATCHTER, sin perjuicio de los derechos legales aplicables. Consulta las condiciones de devolución establecidas en tu contrato.';
