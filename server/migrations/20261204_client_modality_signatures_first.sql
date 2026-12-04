-- Additive interest-only persistence. Existing payment and provider constraints already enforce both signatures first and no v3 provider fee.
CREATE TABLE IF NOT EXISTS matchter.project_premium_interest_demos (
 request_id uuid NOT NULL, agreement_version integer NOT NULL, profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(request_id,agreement_version,profile_id),
 FOREIGN KEY(request_id,agreement_version) REFERENCES matchter.project_agreement_versions(request_id,version)
);
GRANT SELECT(request_id,agreement_version,profile_id),INSERT(request_id,agreement_version,profile_id) ON matchter.project_premium_interest_demos TO matchter_auth_app;
