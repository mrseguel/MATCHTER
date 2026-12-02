CREATE TABLE IF NOT EXISTS matchter.provider_availability (
 profile_id uuid PRIMARY KEY REFERENCES matchter.account_profiles(id),
 status text NOT NULL CHECK(status IN ('available','limited','unavailable')),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT (profile_id,status,updated_at), INSERT (profile_id,status), UPDATE (status,updated_at) ON matchter.provider_availability TO matchter_auth_app;
