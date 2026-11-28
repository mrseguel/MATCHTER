export const providerRoles=['Maestro o contratista','Profesional','Empresa'];
export function showProviderIntro({role,side,signed=false,notaryOnly=false,seen=false}={}) {
 return (providerRoles.includes(role)||(!role&&side==='provider'))&&!signed&&!notaryOnly&&!seen;
}
export const benefits=[
 ['Tu pago, por escrito','Deja respaldados los montos, fechas y condiciones de pago que acordaste con el cliente.'],
 ['Protege el alcance de tu trabajo','Define qué incluye tu presupuesto y registra los cambios o trabajos adicionales acordados.'],
 ['Respaldo ante diferencias','Conserva antecedentes para responder a descuentos, retenciones o exigencias que no correspondan a lo acordado.'],
 ['No enfrentes un conflicto solo','Accede a reclamos formales y, según el plan y las condiciones aplicables, mediación e inspección técnica.']
];
