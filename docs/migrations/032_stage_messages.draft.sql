-- Draft only; apply to isolated QA database before enabling stage messages.
BEGIN;
ALTER TABLE matchter.swipe_messages ADD COLUMN IF NOT EXISTS agreement_version integer, ADD COLUMN IF NOT EXISTS contract_revision integer, ADD COLUMN IF NOT EXISTS stage_no integer;
ALTER TABLE matchter.swipe_messages ADD CONSTRAINT swipe_messages_stage_scope CHECK ((agreement_version IS NULL AND contract_revision IS NULL AND stage_no IS NULL) OR (agreement_version IS NOT NULL AND agreement_version>0 AND contract_revision IS NOT NULL AND contract_revision>0 AND stage_no IS NOT NULL AND stage_no BETWEEN 1 AND 50));
ALTER TABLE matchter.swipe_messages ADD CONSTRAINT swipe_messages_stage_contract_fk FOREIGN KEY(request_id,agreement_version,contract_revision) REFERENCES matchter.project_contract_demos(request_id,agreement_version,revision);
CREATE INDEX IF NOT EXISTS swipe_messages_stage_idx ON matchter.swipe_messages(request_id,agreement_version,contract_revision,stage_no,created_at,id) WHERE stage_no IS NOT NULL;
GRANT SELECT(agreement_version,contract_revision,stage_no),INSERT(agreement_version,contract_revision,stage_no) ON matchter.swipe_messages TO matchter_auth_app;
COMMIT;
