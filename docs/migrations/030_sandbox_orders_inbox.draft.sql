-- Local ephemeral integration QA only. Not a production migration.
BEGIN;
DO $$
DECLARE constraints text[];
BEGIN
 IF current_database()<>'matchter_qa' OR current_user<>'postgres' THEN RAISE EXCEPTION 'Ephemeral QA database required'; END IF;
 SELECT array_agg(conname) INTO constraints FROM pg_constraint WHERE conrelid='matchter.sandbox_notification_inbox'::regclass AND contype='c' AND pg_get_constraintdef(oid) LIKE '%resource_id%' AND pg_get_constraintdef(oid) LIKE '%provider%';
 IF cardinality(constraints) IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'Unexpected resource constraint'; END IF;
 EXECUTE format('ALTER TABLE matchter.sandbox_notification_inbox DROP CONSTRAINT %I',constraints[1]);
END $$;
ALTER TABLE matchter.sandbox_notification_inbox ADD CONSTRAINT sandbox_notification_inbox_resource_id_check
 CHECK((provider='khipu' AND resource_id ~ '^[a-zA-Z0-9]{12}$') OR
 (provider='mercadopago' AND (resource_id ~ '^[0-9]{1,20}$' OR resource_id ~ '^ORDTST[A-Z0-9]{10,50}$')));
COMMIT;
