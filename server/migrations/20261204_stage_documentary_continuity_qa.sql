-- Additive QA migration. Not applied automatically; feature flag stays disabled.
BEGIN;
CREATE TABLE matchter.project_continuity_notices (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 request_id uuid NOT NULL,
 agreement_version integer NOT NULL,
 contract_revision integer NOT NULL,
 stage_no integer NOT NULL CHECK(stage_no BETWEEN 1 AND 50),
 requested_by text NOT NULL CHECK(requested_by IN ('client','provider')),
 actor_profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 notified_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY(request_id,agreement_version,contract_revision) REFERENCES matchter.project_contract_demos(request_id,agreement_version,revision),
 UNIQUE(request_id,agreement_version,contract_revision,stage_no,requested_by)
);
CREATE TABLE matchter.project_continuity_responses (
 notice_id bigint PRIMARY KEY REFERENCES matchter.project_continuity_notices(id),
 actor_profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 side text NOT NULL CHECK(side IN ('client','provider')),
 action text NOT NULL CHECK(action IN ('confirm','object','update','respond')),
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE TABLE matchter.project_documentary_closures (
 notice_id bigint PRIMARY KEY REFERENCES matchter.project_continuity_notices(id),
 request_id uuid NOT NULL,
 agreement_version integer NOT NULL,
 contract_revision integer NOT NULL,
 stage_no integer NOT NULL CHECK(stage_no BETWEEN 1 AND 50),
 active_side text NOT NULL CHECK(active_side IN ('client','provider')),
 closed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY(request_id,agreement_version,contract_revision) REFERENCES matchter.project_contract_demos(request_id,agreement_version,revision),
 UNIQUE(request_id,agreement_version,contract_revision,stage_no)
);
REVOKE ALL ON matchter.project_continuity_notices,matchter.project_continuity_responses,matchter.project_documentary_closures FROM PUBLIC,matchter_auth_app;
GRANT SELECT ON matchter.project_continuity_notices,matchter.project_continuity_responses,matchter.project_documentary_closures TO matchter_auth_app;
GRANT INSERT(request_id,agreement_version,contract_revision,stage_no,requested_by,actor_profile_id) ON matchter.project_continuity_notices TO matchter_auth_app;
GRANT INSERT(notice_id,actor_profile_id,side,action) ON matchter.project_continuity_responses TO matchter_auth_app;
GRANT INSERT(notice_id,request_id,agreement_version,contract_revision,stage_no,active_side) ON matchter.project_documentary_closures TO matchter_auth_app;
GRANT USAGE ON SEQUENCE matchter.project_continuity_notices_id_seq TO matchter_auth_app;
COMMIT;
