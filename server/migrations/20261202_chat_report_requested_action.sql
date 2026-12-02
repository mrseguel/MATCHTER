-- Keep the requested remedy separate from any actual moderation decision.
ALTER TABLE matchter.swipe_chat_reports ADD COLUMN IF NOT EXISTS requested_action text NOT NULL DEFAULT 'review' CHECK(requested_action IN ('warning','block','formal_channel','account_review','record_only','review','other'));
GRANT INSERT(requested_action) ON matchter.swipe_chat_reports TO matchter_auth_app;
