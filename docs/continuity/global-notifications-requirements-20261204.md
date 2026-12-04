# MATCHTER — Notificaciones globales y ajustes · 04-12-2026

## Solicitud del usuario durante la prueba bilateral QA 01
El usuario ingresó al perfil Maestro o contratista y confirmó que la solicitud del proyecto estaba disponible; al abrir la campana de notificaciones no encontró ninguna notificación. Registrar como observación funcional, no como diagnóstico técnico confirmado. Continuar ahora la prueba de contratación y abordar este bloque posteriormente, sin interrumpirla.

## Requisitos expresos
- Mantener el logo MATCHTER, la campana de notificaciones y el icono de ajustes (engranaje) disponibles de manera consistente en todas las interfaces de la aplicación, incluidos los distintos roles y pantallas interiores. No eliminar los controles de navegación existentes ni sustituir los diseños aprobados.
- Diseñar y habilitar la interfaz que se abre al pulsar la campana. Debe recibir y mostrar los acontecimientos importantes dirigidos al usuario.
- Notificar mensajes entrantes, solicitudes recibidas, aceptaciones y respuestas de la contraparte, incluidas respuestas durante mediaciones, y avisos relevantes del sistema. Aplicar a los módulos según sus funcionalidades reales.
- No generar notificaciones de mensajes enviados por el propio usuario. La regla general es avisar de acciones relevantes de terceros o del sistema, no duplicar como notificación una acción que el usuario acaba de realizar.

## Propuesta técnica para evaluar al desarrollar (no decisiones visuales aprobadas)
Auditar primero las cabeceras y el centro de notificaciones existente; preservar marca, navegación, permisos y estilos. Considerar contador de no leídas, estado leído/no leído, fecha/hora, destino contextual autorizado, deduplicación idempotente y persistencia por destinatario, con aislamiento entre cuentas y roles. No exponer contenido privado en notificaciones sin autorización. Diferenciar notificaciones internas de push/email, que no han sido solicitados todavía. No inventar eventos de módulos deshabilitados. Probar entradas y salidas, solicitudes, aceptación, actualización automática, permisos, lectura y navegación móvil; verificar que no se notifique al emisor por su propio mensaje. Diseñar la interfaz para revisión y aprobación antes de publicación conforme a metodología vigente.

Estado: requisito documentado; sin implementación, cambios de Neon ni despliegue. No alterar el flujo QA 01 en curso.

## Ampliación aprobada por el usuario — novedades, Matchplay y Works
El usuario confirma los requisitos y la propuesta anterior («Todo tal cual») y añade:
- Avisos generales a todos los usuarios cuando se habiliten nuevas interfaces, funciones, mejoras o actualizaciones relevantes de MATCHTER. Vincular al cambio o explicación correspondiente; no anunciar funciones aún no disponibles.
- Matchplay: novedades de entretenimiento, incorporación de creadores/influencers, contenido y creadores destacados por éxito real, nuevas empresas participantes y promociones/publicidad pertinente.
- Works: oportunidades de empleo dirigidas a trabajadores cuyo perfil encaje con los requisitos de la empresa; ejemplo de mensaje «Esta empresa está buscando a alguien como tú». También oportunidades pertinentes para empresas, según su perfil y necesidades. Respetar la participación voluntaria y autorización expresa del trabajador para usar su perfil como CV; no prometer contratación ni compartir datos privados automáticamente.
- Hacer de las notificaciones un canal dinámico de oportunidades de entretenimiento, laborales y comerciales, además del registro de actividad y avisos importantes.

Salvaguardas propuestas para implementación (no decisiones de diseño adicionales aprobadas): separar avisos operativos/seguridad de novedades, recomendaciones y publicidad; categorías o filtros sin perder la vista Todas/No leídas ya aprobada, preferencias de recepción por tipo, opción de desactivar promociones y recomendaciones, límites de frecuencia y deduplicación, identificación clara de publicidad pagada y segmentación por pertinencia/consentimiento sin datos sensibles. Recomendaciones laborales basadas en competencias, modalidad, disponibilidad, ubicación o preferencias autorizadas; no discriminación ni divulgación de información de postulantes. Avisos operativos importantes siempre distinguibles; las preferencias de promoción no deben ocultar avisos esenciales. Envío global desde administración autorizada, con registro de publicación y control de audiencia. Todo queda pendiente de integración futura; mantener prueba QA 01 en curso. No publicar cambios por esta ampliación documental.
