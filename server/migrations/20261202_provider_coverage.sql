CREATE TABLE IF NOT EXISTS matchter.provider_coverage (
 profile_id uuid PRIMARY KEY REFERENCES matchter.account_profiles(id) ON DELETE CASCADE,
 radius text NOT NULL CHECK (radius IN ('10','25','50','100','200','national')),
 updated_at timestamptz NOT NULL DEFAULT now()
);
