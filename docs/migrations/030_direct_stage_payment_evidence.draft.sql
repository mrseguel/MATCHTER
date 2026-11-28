-- Draft only: not applied. Documentary payment history, separate from physical stages and protected payments.
BEGIN;
CREATE TABLE IF NOT EXISTS matchter.project_direct_stage_payment_events (
 event_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 request_id uuid NOT NULL,
 agreement_version integer NOT NULL,
 contract_revision integer NOT NULL,
 stage_no integer NOT NULL CHECK(stage_no BETWEEN 1 AND 50),
 actor_profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 event_key text NOT NULL,
 action text NOT NULL CHECK(action IN ('report','confirm','observe','attach')),
 payload jsonb NOT NULL CHECK(jsonb_typeof(payload)='object'),
 recorded_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(request_id,agreement_version,contract_revision) REFERENCES matchter.project_contract_demos(request_id,agreement_version,revision),
 UNIQUE(request_id,agreement_version,contract_revision,event_key)
);
CREATE INDEX IF NOT EXISTS direct_stage_payment_history ON matchter.project_direct_stage_payment_events
 (request_id,agreement_version,contract_revision,stage_no,event_id);
-- Private file records must be independently authorized and scanned before attach events.
-- No UPDATE or DELETE grants; access must go through participant-scoped services.
GRANT SELECT ON matchter.project_direct_stage_payment_events TO matchter_auth_app;
GRANT INSERT(request_id,agreement_version,contract_revision,stage_no,actor_profile_id,event_key,action,payload) ON matchter.project_direct_stage_payment_events TO matchter_auth_app;
GRANT USAGE ON SEQUENCE matchter.project_direct_stage_payment_events_event_id_seq TO matchter_auth_app;
COMMIT;
