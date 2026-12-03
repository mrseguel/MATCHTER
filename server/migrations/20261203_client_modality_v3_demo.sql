-- QA only. Preserve the exact legacy signing/payment order; version 3 has prepaid contractual management.
ALTER TABLE matchter.project_contract_demos DROP CONSTRAINT contract_demo_service_fee_paid_check;
ALTER TABLE matchter.project_contract_demos ADD CONSTRAINT contract_demo_service_fee_paid_check CHECK (
 CASE WHEN COALESCE(terms->'serviceFee'->>'version','')='3' THEN
 COALESCE(terms->>'projectModality'='basic' AND terms->>'paymentMode'='direct' AND terms->'serviceFee'->>'payer'='client' AND terms->'serviceFee'->>'amount'='4990' AND terms->'serviceFee'->>'currency'='CLP',false)
 AND provider_fee_demo_mode IS NULL AND provider_fee_demo_paid_at IS NULL AND provider_fee_demo_stage_no IS NULL
 AND (client_signed_at IS NULL OR (service_fee_demo_paid_at IS NOT NULL AND client_signed_at>=service_fee_demo_paid_at))
 AND (provider_signed_at IS NULL OR (service_fee_demo_paid_at IS NOT NULL AND provider_signed_at>=service_fee_demo_paid_at))
 ELSE service_fee_demo_paid_at IS NULL OR (terms ? 'serviceFee' AND client_signed_at IS NOT NULL AND provider_signed_at IS NOT NULL AND service_fee_demo_paid_at>=client_signed_at AND service_fee_demo_paid_at>=provider_signed_at)
 END
);
CREATE TABLE matchter.project_premium_interest_demos (
 request_id uuid NOT NULL, agreement_version integer NOT NULL, profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(request_id,agreement_version,profile_id),
 FOREIGN KEY(request_id,agreement_version) REFERENCES matchter.project_agreement_versions(request_id,version)
);
REVOKE ALL ON matchter.project_premium_interest_demos FROM PUBLIC,matchter_auth_app;
GRANT SELECT(request_id,agreement_version,profile_id),INSERT(request_id,agreement_version,profile_id) ON matchter.project_premium_interest_demos TO matchter_auth_app;
