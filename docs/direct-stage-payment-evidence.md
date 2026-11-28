# Registro de pagos externos por etapa — diseño aprobado

En MATCHTER Básico se mantienen separados el avance físico, la recepción conforme y el registro del pago. No se mueve dinero ni se certifica una transferencia.

- En la tarjeta existente de cada etapa: registro del pago, monto pactado, medio, estado, comprobantes.
- Cliente informa el pago; prestador confirma la recepción u observa el registro. La falta de confirmación mantiene el estado informado, no pagado confirmado.
- Ambas partes pueden adjuntar varios comprobantes y consultarlos desde la misma etapa.
- PDF, JPG, PNG; límite técnico inicial propuesto 10 MiB por archivo, pendiente de validar con el servicio de almacenamiento. Comprobantes privados, validación de contenido real, análisis de archivos, hash, URLs temporales autorizadas; nunca una URL pública.
- Registro ligado a solicitud, versión del acuerdo, revisión y digest del contrato firmado, número de etapa y participante autenticado. Confirmación identifica el informe exacto. Historial de solo adición.
- Incluir referencias en expediente integral de respaldo con autorización. Una factura por sí sola no prueba el pago.
- Esta primera base admite un pago por el monto contractual de la etapa; pagos parciales y anticipos requieren una regla posterior antes de habilitarlos.
- Pendiente: API transaccional con comprobación de participante y contrato, almacenamiento privado, migración en QA, interfaz DirectStagePanel, avisos a contraparte y expediente, pruebas de extremo a extremo. No desplegar ni activar en producción antes de validarlos.

## Tarjeta automática de pago en chat — criterio complementario

Básico: al persistir el registro informativo del pago se proyecta una tarjeta automática visible para ambos participantes; el comprobante adjunto queda ligado a la misma etapa y se referencia desde la tarjeta. El prestador puede confirmar recepción u observar, sin bloquear el registro ni el avance físico. No se valida bancariamente un pago externo. Una tarjeta por etapa y revisión de contrato; actualizar estado y referencias, conservar historial documental.

Premium: solamente una liberación efectivamente confirmada y conciliada por la futura entidad financiera genera la tarjeta real "Pago liberado al prestador de servicios". La recepción conforme y la solicitud de liberación no equivalen a liquidación. El comprobante de la entidad debe persistirse privadamente y asociarse a la etapa; la tarjeta remite al mismo documento. La proyección futura exige referencias verificadas de etapa, monto, moneda y contrato. Las simulaciones deben seguir identificadas como tales. Si la entidad no suministra comprobante o demora su confirmación, mostrar estado pendiente sin inventar documentos. No existe integración financiera operativa todavía.

La proyección inicial y pruebas unitarias se encuentran en stagePaymentCards.js y stagePaymentCards.test.js. Pendiente conectar con API, persistencia, frontend, notificaciones y pruebas reales. No modificar producción.

## Persistencia privada y API de prueba

Migración 030 ampliada (no aplicada): recibos privados bytea de 1 a 512000 bytes, PDF/JPG/PNG, SHA-256, vínculo a contrato y etapa; inserción de bytes y evento en la misma transacción. Máximo provisional de diez por etapa, ajustado al JSON de 1 MB existente (sustituye la propuesta inicial de 10 MiB durante QA). Lectura y descarga autenticada, solo participantes del contrato directo vigente, exacta revisión/digest en escrituras; identificador UUID idempotente y hash para duplicados. Las tarjetas automáticas se proyectan en workflow tras el registro, con estado informado/confirmado/observado y sin certificar bancos. No hay movimiento de dinero. Bandera MATCHTER_DIRECT_STAGE_PAYMENTS_QA_ENABLED apagada, únicamente para entorno aislado y archivos sintéticos hasta integrar análisis antimalware y política de retención; validación de cabecera MIME no equivale a escaneo. Siete pruebas de validación puras ejecutadas antes de commit; pendiente pruebas de integración SQL y Node, panel de etapa, visual de tarjeta, descarga y expediente, seguridad y migración QA. No habilitar en producción.
