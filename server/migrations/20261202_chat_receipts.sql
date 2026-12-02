CREATE TABLE IF NOT EXISTS matchter.swipe_message_receipts (
 message_id uuid PRIMARY KEY REFERENCES matchter.swipe_messages(id),
 delivered_at timestamptz NOT NULL DEFAULT now(),
 read_at timestamptz,
 CHECK (read_at IS NULL OR read_at>=delivered_at)
);
GRANT SELECT (message_id,delivered_at,read_at), INSERT (message_id,delivered_at,read_at), UPDATE (read_at) ON matchter.swipe_message_receipts TO matchter_auth_app;
