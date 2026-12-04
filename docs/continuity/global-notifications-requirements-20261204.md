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
