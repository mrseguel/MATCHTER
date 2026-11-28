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
