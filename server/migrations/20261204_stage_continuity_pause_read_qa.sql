-- Apply only in an isolated QA database after T11 foundation exists.
-- Tracking guard and continuity service read only the minimum pause columns.
GRANT SELECT (request_id,ended_at,disposition) ON matchter.t11_project_pauses TO matchter_auth_app;
