-- Local ephemeral integration QA only. Not a production migration.
BEGIN;
ALTER TABLE matchter.sandbox_notification_inbox DROP CONSTRAINT sandbox_notification_inbox_resource_id_check;
ALTER TABLE matchter.sandbox_notification_inbox ADD CONSTRAINT sandbox_notification_inbox_resource_id_check
 CHECK((provider='khipu' AND resource_id ~ '^[a-zA-Z0-9]{12}$') OR
 (provider='mercadopago' AND (resource_id ~ '^[0-9]{1,20}$' OR resource_id ~ '^ORDTST[A-Z0-9]{10,50}$')));
COMMIT;
