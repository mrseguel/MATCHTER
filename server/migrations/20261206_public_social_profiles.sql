CREATE TABLE IF NOT EXISTS matchter.public_social_profiles (
 profile_id uuid PRIMARY KEY REFERENCES matchter.account_profiles(id) ON DELETE CASCADE,
 display_name text NOT NULL DEFAULT '', handle text NOT NULL DEFAULT '', city text NOT NULL DEFAULT '', bio text NOT NULL DEFAULT '', specialty text NOT NULL DEFAULT '', experience text NOT NULL DEFAULT '', years integer CHECK(years BETWEEN 0 AND 80), training text NOT NULL DEFAULT '', published boolean NOT NULL DEFAULT false, show_projects boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS matchter.social_profile_photos (
 profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id) ON DELETE CASCADE,
 slot text NOT NULL CHECK(slot IN ('avatar','cover','work1','work2','work3','work4','work5','work6')),
 bytes bytea NOT NULL CHECK(octet_length(bytes) BETWEEN 1 AND 512000), PRIMARY KEY(profile_id,slot)
);
CREATE TABLE IF NOT EXISTS matchter.social_follows (
 follower_id uuid NOT NULL REFERENCES matchter.account_profiles(id) ON DELETE CASCADE,
 target_id uuid NOT NULL REFERENCES matchter.account_profiles(id) ON DELETE CASCADE,
 following boolean NOT NULL DEFAULT true, PRIMARY KEY(follower_id,target_id), CHECK(follower_id<>target_id)
);
GRANT SELECT, INSERT, UPDATE ON matchter.public_social_profiles,matchter.social_profile_photos,matchter.social_follows TO matchter_auth_app;
GRANT DELETE ON matchter.social_profile_photos TO matchter_auth_app;
