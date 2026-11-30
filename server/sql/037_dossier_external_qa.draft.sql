-- Isolated matchter_payment_qa database only. No live grants or payment ledger.
DO $$ BEGIN IF current_database() <> 'matchter_payment_qa' THEN RAISE EXCEPTION 'QA database required'; END IF; END $$;
CREATE TABLE IF NOT EXISTS matchter.dossier_external_qa (
 reference uuid PRIMARY KEY,
 provider text NOT NULL CHECK(provider IN ('khipu','mercadopago')),
 merchant_id text NOT NULL CHECK(merchant_id ~ '^[0-9]{1,20}$'),
 kind text NOT NULL CHECK(kind IN ('dossier','stage-dossier')),
 amount_clp integer NOT NULL CHECK(amount_clp IN (4990,7990,12990,19990)),
 scope_id text NOT NULL,
 environment text NOT NULL DEFAULT 'sandbox' CHECK(environment='sandbox'),
 state text NOT NULL DEFAULT 'reserved' CHECK(state IN ('reserved','creation_unknown','checkout_created')),
 checkout_id text,
 checkout_url text,
 status text CHECK(status IN ('pending','verified_test','declined','review')),
 payment_id text,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(provider,kind,scope_id),
 UNIQUE(provider,merchant_id,checkout_id),
 UNIQUE(provider,merchant_id,payment_id),
 CHECK((state='checkout_created')=(checkout_id IS NOT NULL AND checkout_url IS NOT NULL)),
 CHECK(status IS NULL OR state='checkout_created')
);
REVOKE ALL ON matchter.dossier_external_qa FROM PUBLIC;
GRANT SELECT,INSERT ON matchter.dossier_external_qa TO matchter_payment_qa_app;
GRANT UPDATE(state,checkout_id,checkout_url,status,payment_id) ON matchter.dossier_external_qa TO matchter_payment_qa_app;
