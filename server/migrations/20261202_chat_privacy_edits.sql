CREATE TABLE IF NOT EXISTS matchter.swipe_chat_privacy(profile_id uuid PRIMARY KEY REFERENCES matchter.account_profiles(id),read_enabled boolean NOT NULL DEFAULT true);
CREATE TABLE IF NOT EXISTS matchter.swipe_message_edits(message_id uuid PRIMARY KEY REFERENCES matchter.swipe_messages(id),body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 3000),edited_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT (profile_id,read_enabled),INSERT (profile_id,read_enabled),UPDATE (read_enabled) ON matchter.swipe_chat_privacy TO matchter_auth_app;
GRANT SELECT (message_id,body,edited_at),INSERT (message_id,body) ON matchter.swipe_message_edits TO matchter_auth_app;
