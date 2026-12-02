CREATE TABLE IF NOT EXISTS matchter.swipe_customer_preferences (profile_id uuid PRIMARY KEY REFERENCES matchter.account_profiles(id), selected_project_id uuid REFERENCES matchter.swipe_public_projects(id), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT (profile_id,selected_project_id), INSERT (profile_id,selected_project_id), UPDATE (selected_project_id,updated_at) ON matchter.swipe_customer_preferences TO matchter_auth_app;
GRANT UPDATE (category,target_role,details) ON matchter.swipe_public_projects TO matchter_auth_app;
