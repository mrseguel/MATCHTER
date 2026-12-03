-- Ensure the table exists even if migrations are applied in lexical order.
CREATE TABLE IF NOT EXISTS matchter.swipe_chat_reports(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 request_id uuid NOT NULL REFERENCES matchter.swipe_requests(id),
 reporter_profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 message_id uuid REFERENCES matchter.swipe_messages(id),
 reason text NOT NULL CHECK(reason IN ('harassment','threats','verbal_abuse','discrimination','sexual_harassment','fraud','privacy','spam','inappropriate_content','other')),
 details text NOT NULL DEFAULT '' CHECK(char_length(details)<=2000),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT(request_id,reporter_profile_id,message_id,reason,details),SELECT(id,created_at) ON matchter.swipe_chat_reports TO matchter_auth_app;

-- Keep the requested remedy separate from any actual moderation decision.
ALTER TABLE matchter.swipe_chat_reports ADD COLUMN IF NOT EXISTS requested_action text NOT NULL DEFAULT 'review' CHECK(requested_action IN ('warning','block','formal_channel','account_review','record_only','review','other'));
GRANT INSERT(requested_action) ON matchter.swipe_chat_reports TO matchter_auth_app;
