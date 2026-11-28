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
-- QA-only private receipt storage. Byte validation and malware scanning are separate;
-- do not activate uploads in production before the scanner and retention policy exist.
CREATE TABLE IF NOT EXISTS matchter.project_direct_stage_receipts (
 id uuid PRIMARY KEY,
 request_id uuid NOT NULL,
 agreement_version integer NOT NULL,
 contract_revision integer NOT NULL,
 stage_no integer NOT NULL CHECK(stage_no BETWEEN 1 AND 50),
 uploader_profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 filename text NOT NULL CHECK(char_length(filename) BETWEEN 1 AND 180),
 media_type text NOT NULL CHECK(media_type IN ('application/pdf','image/jpeg','image/png')),
 bytes bytea NOT NULL CHECK(octet_length(bytes) BETWEEN 1 AND 512000),
 sha256 text NOT NULL CHECK(sha256 ~ '^[a-f0-9]{64}
-- No UPDATE or DELETE grants; access must go through participant-scoped services.
GRANT SELECT ON matchter.project_direct_stage_payment_events TO matchter_auth_app;
GRANT INSERT(request_id,agreement_version,contract_revision,stage_no,actor_profile_id,event_key,action,payload) ON matchter.project_direct_stage_payment_events TO matchter_auth_app;
GRANT USAGE ON SEQUENCE matchter.project_direct_stage_payment_events_event_id_seq TO matchter_auth_app;
COMMIT;
),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(request_id,agreement_version,contract_revision) REFERENCES matchter.project_contract_demos(request_id,agreement_version,revision),
 UNIQUE(request_id,agreement_version,contract_revision,stage_no,sha256)
);
CREATE INDEX IF NOT EXISTS direct_stage_receipt_scope ON matchter.project_direct_stage_receipts(request_id,agreement_version,contract_revision,stage_no);
GRANT SELECT ON matchter.project_direct_stage_receipts TO matchter_auth_app;
GRANT INSERT(id,request_id,agreement_version,contract_revision,stage_no,uploader_profile_id,filename,media_type,bytes,sha256) ON matchter.project_direct_stage_receipts TO matchter_auth_app;
-- Only an authenticated participant can read via the scoped API; no public file URL.
-- No UPDATE or DELETE grants; access must go through participant-scoped services.
GRANT SELECT ON matchter.project_direct_stage_payment_events TO matchter_auth_app;
GRANT INSERT(request_id,agreement_version,contract_revision,stage_no,actor_profile_id,event_key,action,payload) ON matchter.project_direct_stage_payment_events TO matchter_auth_app;
GRANT USAGE ON SEQUENCE matchter.project_direct_stage_payment_events_event_id_seq TO matchter_auth_app;
COMMIT;
