-- QA only; existing reservations remain valid. No live orders, provider dispatch or grants.
BEGIN;
ALTER TABLE matchter.dossier_test_orders ADD COLUMN selected_provider text CHECK(selected_provider IN ('khipu','mercadopago'));
GRANT UPDATE(selected_provider) ON matchter.dossier_test_orders TO matchter_auth_app;
COMMIT;
