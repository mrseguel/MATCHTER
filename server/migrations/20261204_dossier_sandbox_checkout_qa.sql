-- QA only: does not grant document access or alter existing reserved orders.
BEGIN;
CREATE TABLE IF NOT EXISTS matchter.dossier_sandbox_checkouts (
 order_id uuid PRIMARY KEY REFERENCES matchter.dossier_test_orders(id),
 merchant_id text NOT NULL CHECK(merchant_id ~ '^[0-9]{1,20}$'),
 state text NOT NULL CHECK(state IN ('creation_unknown','checkout_created')),
 checkout_id text UNIQUE,
 checkout_url text,
 payment_id text UNIQUE,
 payment_status text CHECK(payment_status IN ('pending','declined','verified_test','review')),
 created_at timestamptz NOT NULL DEFAULT now(),
 observed_at timestamptz,
 CHECK((state='creation_unknown' AND checkout_id IS NULL AND checkout_url IS NULL) OR (state='checkout_created' AND checkout_id IS NOT NULL AND checkout_url IS NOT NULL))
);
-- No grant to ordinary runtime until reviewed and explicitly configured in isolated QA.
COMMIT;
