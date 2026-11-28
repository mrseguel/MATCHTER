-- Draft only. Do not apply to production. Service grants come from verified server-side purchases or audited disclosure decisions.
BEGIN;
CREATE TABLE IF NOT EXISTS matchter.project_document_entitlements (
 entitlement_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 request_id uuid NOT NULL REFERENCES matchter.swipe_requests(id),
 profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 kind text NOT NULL CHECK(kind IN ('premium','dossier','stage-dossier','inspection','mediation','required-disclosure')),
 scope_id text NOT NULL CHECK(length(scope_id) BETWEEN 1 AND 180),
 status text NOT NULL CHECK(status IN ('active','revoked')),
 verification_reference text NOT NULL CHECK(length(verification_reference) BETWEEN 1 AND 250),
 recorded_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(request_id,profile_id,kind,scope_id,verification_reference)
);
CREATE INDEX IF NOT EXISTS document_entitlement_history ON matchter.project_document_entitlements(request_id,profile_id,kind,scope_id,entitlement_id DESC);
-- Read model must use the latest authoritative decision per scope and verify participant membership.
-- Read-only privilege for the authenticated application, after QA review.
GRANT SELECT ON matchter.project_document_entitlements TO matchter_auth_app;
-- No INSERT, UPDATE or DELETE grants to the general application role. A separately authorized writer is pending.
COMMIT;
