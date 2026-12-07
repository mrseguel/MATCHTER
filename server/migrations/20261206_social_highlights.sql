CREATE TABLE IF NOT EXISTS matchter.social_highlights (
 profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id) ON DELETE CASCADE,
 slot integer NOT NULL CHECK(slot BETWEEN 1 AND 12), title text NOT NULL CHECK(char_length(title) BETWEEN 1 AND 30), bytes bytea CHECK(bytes IS NULL OR octet_length(bytes) BETWEEN 1 AND 512000), PRIMARY KEY(profile_id,slot)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON matchter.social_highlights TO matchter_auth_app;
