-- Bounded beta-only media. Apply on the integration branch, not production.
CREATE TABLE IF NOT EXISTS matchter.swipe_main_photos (
 profile_id uuid PRIMARY KEY REFERENCES matchter.account_profiles(id),
 bytes bytea, sha256 text, updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (bytes IS NULL OR (octet_length(bytes) BETWEEN 1 AND 512000 AND sha256 ~ '^[0-9a-f]{64}$'))
);
CREATE TABLE IF NOT EXISTS matchter.swipe_chat_media (
 message_id uuid PRIMARY KEY REFERENCES matchter.swipe_messages(id),
 filename text NOT NULL CHECK (char_length(filename) BETWEEN 1 AND 180),
 media_type text NOT NULL CHECK (media_type IN ('image/jpeg','image/png','image/webp','video/mp4','video/webm')),
 bytes bytea NOT NULL CHECK (octet_length(bytes) BETWEEN 1 AND 2000000),
 sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
 CHECK (media_type LIKE 'video/%' OR octet_length(bytes)<=512000)
);
GRANT SELECT (profile_id,bytes,sha256,updated_at), INSERT (profile_id,bytes,sha256), UPDATE (bytes,sha256,updated_at) ON matchter.swipe_main_photos TO matchter_auth_app;
GRANT SELECT (message_id,filename,media_type,bytes,sha256), INSERT (message_id,filename,media_type,bytes,sha256) ON matchter.swipe_chat_media TO matchter_auth_app;
