-- DRAFT. Requires 031; apply to isolated QA first, never directly to production.
-- Existing grants retain one legacy source. No attempt to infer historic payment sources.
BEGIN;
ALTER TABLE matchter.project_document_entitlements
 ADD COLUMN IF NOT EXISTS source_key text NOT NULL DEFAULT 'legacy',
 ADD COLUMN IF NOT EXISTS source_sequence integer;
ALTER TABLE matchter.project_document_entitlements
 ADD CONSTRAINT document_entitlement_source_check CHECK (
  (source_key='legacy' AND source_sequence IS NULL) OR
  (source_key ~ '^purchase:[0-9a-f-]{36}$' AND source_sequence IS NOT NULL AND source_sequence>0)
 );
CREATE INDEX IF NOT EXISTS document_entitlement_source_history ON matchter.project_document_entitlements(request_id,profile_id,kind,scope_id,source_key,entitlement_id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS document_entitlement_purchase_sequence ON matchter.project_document_entitlements(request_id,profile_id,kind,scope_id,source_key,source_sequence) WHERE source_sequence IS NOT NULL;
CREATE TABLE IF NOT EXISTS matchter.document_purchase_orders (
 id uuid PRIMARY KEY,
 request_id uuid NOT NULL REFERENCES matchter.swipe_requests(id),
 profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 kind text NOT NULL CHECK(kind IN ('dossier','stage-dossier')),
 scope_id text NOT NULL CHECK(length(scope_id) BETWEEN 1 AND 180),
 amount_clp integer NOT NULL CHECK(amount_clp IN (4990,7990,12990,19990)),
 project_snapshot jsonb NOT NULL CHECK(jsonb_typeof(project_snapshot)='object'),
 scope_snapshot jsonb,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS matchter.document_purchase_reconciliations (
 order_id uuid NOT NULL REFERENCES matchter.document_purchase_orders(id),
 sequence integer NOT NULL CHECK(sequence>0),
 settlements jsonb NOT NULL CHECK(jsonb_typeof(settlements)='array'),
 observed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(order_id,sequence)
);
CREATE TABLE IF NOT EXISTS matchter.document_purchase_payment_bindings (
 provider text NOT NULL CHECK(length(provider) BETWEEN 1 AND 180),
 payment_id text NOT NULL CHECK(length(payment_id) BETWEEN 1 AND 180),
 order_id uuid NOT NULL REFERENCES matchter.document_purchase_orders(id),
 PRIMARY KEY(provider,payment_id)
);
-- Do not grant the general application or sandbox writer any access to these tables.
-- Provision dedicated roles after review: order issuer INSERT immutable order; authenticated
-- reconciler SELECT/lock order and INSERT monotonically sequenced complete observations;
-- grant worker SELECT/lock order, SELECT observations, SELECT/INSERT bindings and entitlement
-- events; no UPDATE/DELETE on ledger. PostgreSQL SELECT FOR UPDATE requires a restricted
-- UPDATE privilege: use a reviewed security-definer lock function or dedicated lock table
-- instead of broad order mutation rights. No role or live integration is enabled here.
COMMIT;
