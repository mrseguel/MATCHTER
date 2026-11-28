# Mis proyectos — propuesta de interfaz y navegación

Propuesta solicitada por el usuario, pendiente de aprobación visual. Disponible para Cliente, Maestro o contratista, Profesional y Empresa, con datos restringidos al perfil activo. Complementa mensajes y no reemplaza el descubrimiento de proyectos públicos ni el portafolio. Acceso directo desde Mi perfil/navegación privada; ubicación definitiva pendiente de aprobación. Reutilizar los componentes existentes de contratos, seguimiento, reclamos, mediación y expediente integral; no duplicar registros ni lógica.

## Pantalla general
- Título Mis proyectos, filtros Todos / En ejecución / Finalizados; incluir también En formalización y Con incidencias como estados o filtros complementarios si corresponde. No confundir un match sin acuerdo con una obra en ejecución. Estado de obra y estado de controversia separados.
- Tarjeta por proyecto: título, contraparte, estado, fecha, valor acordado si existe, avance físico real informado (ponderado por porcentajes acordados, no por montos), etapas recibidas y modalidad individual Básico (azul) o Premium (naranjo). Si el usuario no tiene Premium pero el proyecto tiene fondos protegidos, distinguir "Tu modalidad: Básico" de "Pago del proyecto: protegido"; nunca otorgar Premium por el modo de pago global.
- Botones Ver proyecto, Contrato, y Expediente integral cuando corresponda. Accesos directos a documentos individuales según derechos de compra, sin obligar a entrar al chat. Si no tiene derecho al expediente, mostrar opción comercial solo si se habilita su contratación; no revelar contenido del expediente consolidado. 
- Historial de proyectos finalizados conservado; paginación del servidor, no limitar a la lista de últimos chats. Estados de carga, vacío, error y reintento.

## Ficha de proyecto
- Resumen: contraparte, valor, avance físico, etapas, fechas, modalidad individual, modalidad financiera y estado de ejecución.
- Secciones desplegables: Antecedentes contractuales; Visitas y cotizaciones; Etapas, avances y evidencias; Pagos y comprobantes; Reclamos y mediaciones; Inspecciones técnicas; Conversaciones y comunicaciones; Recepción y cierre. Mostrar solamente registros reales, estados pendientes explícitos, no inventar archivos ni informes.
- Botones directos a funciones existentes, previsualización y descarga según autorización; documentos firmados que obligan a ambas partes descargables por ambas. Informe técnico/mediación compartido visible para ambas, exportación comercial según compra individual o Premium. Expediente integral PDF/ZIP visible y descargable solo para titular activo. Mantener excepciones legales y de defensa.
- No repetir archivos: cada referencia resuelve el mismo original autorizado. Usar permisos de servidor para lista, previsualización, descarga y exportación; la presentación no es una barrera de seguridad.
- Atajo Abrir conversación; permitir regresar a ficha o listado sin perder filtros. La ejecución y pagos permanecen separados. No modificar recuadros aprobados de selección de planes ni chat actual.

## Implementación
La rama cuenta con RealMessages, RealStageDemo, RealContractDemo, StageClaimsPanel, MediationPanel y ProjectDossierPanel. Se propone reutilizar sus vistas vía navegación de proyecto en lugar de replicar módulos. El listado privado requiere API de resumen paginado y permisos por proyecto; las conversaciones actuales no equivalen a listado de proyectos formalizados. Se necesita conectar derechos individuales verificados y probar casos de ambos perfiles y proyectos finalizados. No activar en producción. Este documento registra el diseño; no implica implementación o despliegue.
