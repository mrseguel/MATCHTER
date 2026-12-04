-- Additive beta schema for direct work tracking, independent estimates, and evidence.
-- No changes to previous contracts, payment constraints, or protected-fund records.
CREATE TABLE IF NOT EXISTS matchter.project_direct_stage_events (
 event_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 request_id uuid NOT NULL, agreement_version integer NOT NULL, contract_revision integer NOT NULL,
 stage_no integer NOT NULL CHECK(stage_no BETWEEN 1 AND 50),
 action text NOT NULL CHECK(action IN ('start','progress','deliver','accept')),
 actor_profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 progress_percent numeric(5,2), recorded_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((action='progress' AND progress_percent IS NOT NULL AND progress_percent BETWEEN 0 AND 100) OR (action<>'progress' AND progress_percent IS NULL)),
 FOREIGN KEY(request_id,agreement_version,contract_revision) REFERENCES matchter.project_contract_demos(request_id,agreement_version,revision)
);
CREATE UNIQUE INDEX IF NOT EXISTS direct_stage_once ON matchter.project_direct_stage_events(request_id,agreement_version,contract_revision,stage_no,action) WHERE action<>'progress';
CREATE INDEX IF NOT EXISTS project_direct_stage_events_scope_idx ON matchter.project_direct_stage_events(request_id,agreement_version,contract_revision,event_id);
GRANT SELECT, INSERT ON matchter.project_direct_stage_events TO matchter_auth_app;
GRANT USAGE, SELECT ON SEQUENCE matchter.project_direct_stage_events_event_id_seq TO matchter_auth_app;
CREATE TABLE IF NOT EXISTS matchter.project_stage_progress_entries (
 id uuid PRIMARY KEY,
 entry_no bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
 request_id uuid NOT NULL, agreement_version integer NOT NULL, contract_revision integer NOT NULL,
 stage_no integer NOT NULL CHECK(stage_no BETWEEN 1 AND 50),
 actor_profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 side text NOT NULL CHECK(side IN ('client','provider')),
 progress_percent numeric(5,2) NOT NULL CHECK(progress_percent BETWEEN 0 AND 100),
 previous_id uuid REFERENCES matchter.project_stage_progress_entries(id),
 previous_percent numeric(5,2) CHECK(previous_percent BETWEEN 0 AND 100),
 comment text NOT NULL DEFAULT '' CHECK(char_length(comment)<=1500),
 reason text NOT NULL DEFAULT '' CHECK(char_length(reason)<=1500),
 payload_hash text NOT NULL CHECK(payload_hash ~ '^[a-f0-9]{64}$'),
 recorded_at timestamptz NOT NULL DEFAULT now(),
 CHECK(previous_percent IS NULL OR progress_percent>=previous_percent OR char_length(btrim(reason))>0),
 FOREIGN KEY(request_id,agreement_version,contract_revision) REFERENCES matchter.project_contract_demos(request_id,agreement_version,revision),
 UNIQUE(id,request_id,agreement_version,contract_revision,stage_no,actor_profile_id)
);
CREATE INDEX IF NOT EXISTS project_stage_progress_scope_idx ON matchter.project_stage_progress_entries(request_id,agreement_version,contract_revision,entry_no);
GRANT SELECT, INSERT ON matchter.project_stage_progress_entries TO matchter_auth_app;
GRANT USAGE, SELECT ON SEQUENCE matchter.project_stage_progress_entries_entry_no_seq TO matchter_auth_app;
CREATE TABLE IF NOT EXISTS matchter.project_stage_evidence (
 id uuid PRIMARY KEY,
 request_id uuid NOT NULL, agreement_version integer NOT NULL, contract_revision integer NOT NULL,
 stage_no integer NOT NULL CHECK(stage_no BETWEEN 1 AND 50),
 uploader_profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 filename text NOT NULL CHECK(char_length(filename) BETWEEN 1 AND 180),
 media_type text NOT NULL CHECK(media_type IN ('image/jpeg','image/png','application/pdf')),
 description text NOT NULL DEFAULT '' CHECK(char_length(description)<=500),
 bytes bytea NOT NULL CHECK(octet_length(bytes) BETWEEN 1 AND 512000),
 sha256 text NOT NULL CHECK(sha256 ~ '^[a-f0-9]{64}$'),
 created_at timestamptz NOT NULL DEFAULT now(),
 progress_entry_id uuid,
 FOREIGN KEY(request_id,agreement_version,contract_revision) REFERENCES matchter.project_contract_demos(request_id,agreement_version,revision),
 FOREIGN KEY(progress_entry_id,request_id,agreement_version,contract_revision,stage_no,uploader_profile_id) REFERENCES matchter.project_stage_progress_entries(id,request_id,agreement_version,contract_revision,stage_no,actor_profile_id)
);
CREATE INDEX IF NOT EXISTS project_stage_evidence_scope_idx ON matchter.project_stage_evidence(request_id,agreement_version,contract_revision,stage_no,created_at);
GRANT SELECT, INSERT ON matchter.project_stage_evidence TO matchter_auth_app;
