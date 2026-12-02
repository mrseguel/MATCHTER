-- Least-privilege grants for the authenticated integration role.
GRANT SELECT (profile_id,radius,updated_at), INSERT (profile_id,radius), UPDATE (radius,updated_at) ON matchter.provider_coverage TO matchter_auth_app;
GRANT SELECT (id,owner_profile_id,category,target_role,details,published,created_at,updated_at), INSERT (owner_profile_id,category,target_role,details), UPDATE (published,updated_at) ON matchter.swipe_public_projects TO matchter_auth_app;
GRANT SELECT (owner_profile_id,project_id,saved), INSERT (owner_profile_id,project_id,saved), UPDATE (saved) ON matchter.swipe_project_favorites TO matchter_auth_app;
GRANT SELECT (initiated_by_profile_id), INSERT (initiated_by_profile_id) ON matchter.swipe_requests TO matchter_auth_app;
