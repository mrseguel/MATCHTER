-- Draft QA only: no live payment dispatch, no checkout URL, no entitlement grants.
BEGIN;
CREATE TABLE IF NOT EXISTS matchter.dossier_test_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 request_id uuid NOT NULL REFERENCES matchter.swipe_requests(id),
 profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 kind text NOT NULL CHECK(kind IN ('dossier','stage-dossier')),
 scope_id text NOT NULL CHECK(length(scope_id) BETWEEN 1 AND 180),
 amount_clp integer NOT NULL CHECK(amount_clp IN (4990,7990,12990,19990)),
 currency text NOT NULL DEFAULT 'CLP' CHECK(currency='CLP'),
 stage_count integer NOT NULL CHECK(stage_count BETWEEN 1 AND 50),
 agreement_version integer NOT NULL,
 contract_revision integer NOT NULL,
 environment text NOT NULL DEFAULT 'sandbox' CHECK(environment='sandbox'),
 state text NOT NULL DEFAULT 'reserved' CHECK(state IN ('reserved','cancelled')),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(request_id,agreement_version,contract_revision) REFERENCES matchter.project_contract_demos(request_id,agreement_version,revision),
 CHECK((kind='dossier' AND scope_id=request_id::text AND amount_clp=CASE WHEN stage_count=1 THEN 4990 WHEN stage_count<=10 THEN 7990 WHEN stage_count<=20 THEN 12990 ELSE 19990 END) OR (kind='stage-dossier' AND stage_count>1 AND amount_clp=4990 AND scope_id ~ '^stage:[1-9][0-9]*:[1-9][0-9]*:[1-9][0-9]*$'))
);
CREATE UNIQUE INDEX IF NOT EXISTS dossier_test_order_slot ON matchter.dossier_test_orders(request_id,profile_id,scope_id) WHERE state='reserved';
GRANT SELECT ON matchter.dossier_test_orders TO matchter_auth_app;
GRANT INSERT(request_id,profile_id,kind,scope_id,amount_clp,stage_count,agreement_version,contract_revision),UPDATE(state) ON matchter.dossier_test_orders TO matchter_auth_app;
-- No access to write production entitlements; no real payment credentials.
COMMIT;
