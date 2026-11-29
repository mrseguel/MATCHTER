-- QA-only draft. Not applied. Do not enable real uploads before malware scanning, storage and retention controls.
BEGIN;
CREATE TABLE IF NOT EXISTS matchter.project_stage_evidence (
 id uuid PRIMARY KEY,
 request_id uuid NOT NULL,
 agreement_version integer NOT NULL,
 contract_revision integer NOT NULL,
 stage_no integer NOT NULL CHECK(stage_no BETWEEN 1 AND 50),
 uploader_profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 filename text NOT NULL CHECK(char_length(filename) BETWEEN 1 AND 180),
 media_type text NOT NULL CHECK(media_type IN ('application/pdf','image/jpeg','image/png')),
 description text NOT NULL DEFAULT '' CHECK(char_length(description)<=500),
 bytes bytea NOT NULL CHECK(octet_length(bytes) BETWEEN 1 AND 512000),
 sha256 text NOT NULL CHECK(sha256 ~ '^[a-f0-9]{64}$'),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(request_id,agreement_version,contract_revision) REFERENCES matchter.project_contract_demos(request_id,agreement_version,revision)
);
CREATE INDEX IF NOT EXISTS project_stage_evidence_scope ON matchter.project_stage_evidence(request_id,agreement_version,contract_revision,stage_no,created_at,id);
GRANT SELECT ON matchter.project_stage_evidence TO matchter_auth_app;
GRANT INSERT(id,request_id,agreement_version,contract_revision,stage_no,uploader_profile_id,filename,media_type,description,bytes,sha256) ON matchter.project_stage_evidence TO matchter_auth_app;
-- Append-only; no public object URLs.
COMMIT;
