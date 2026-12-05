-- QA only. Per-profile read receipts for server-derived project notifications.
CREATE TABLE matchter.project_notification_reads (
 profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 notice_id text NOT NULL CHECK(length(notice_id) BETWEEN 1 AND 100),
 read_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(profile_id,notice_id)
);
REVOKE ALL ON matchter.project_notification_reads FROM PUBLIC,matchter_auth_app;
GRANT SELECT ON matchter.project_notification_reads TO matchter_auth_app;
GRANT INSERT(profile_id,notice_id) ON matchter.project_notification_reads TO matchter_auth_app;
