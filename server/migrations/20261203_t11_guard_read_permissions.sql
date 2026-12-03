-- QA-only, after foundation migration. No write access and no access to declarations.
BEGIN;
GRANT SELECT(blocker_account_id,blocked_account_id,lifted_at) ON matchter.t11_account_blocks TO matchter_auth_app;
GRANT SELECT(request_id,ended_at,disposition) ON matchter.t11_project_pauses TO matchter_auth_app;
COMMIT;
