-- Draft; apply on isolated QA branch before enabling routes.
CREATE TABLE IF NOT EXISTS matchter.account_home_preferences (
 account_id uuid PRIMARY KEY REFERENCES matchter.accounts(id) ON DELETE CASCADE,
 start_section text NOT NULL DEFAULT 'swipe' CHECK (start_section IN ('swipe','play','works','projects','social','professional','account','last')),
 last_section text CHECK (last_section IN ('swipe','play','works','projects','social','professional','account')),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT (account_id,start_section,last_section), INSERT (account_id,start_section,last_section), UPDATE (start_section,last_section,updated_at) ON matchter.account_home_preferences TO matchter_auth_app;
