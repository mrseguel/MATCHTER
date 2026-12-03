-- T11 / T01-T04: additive foundation only. Not an activation migration.
-- Apply as migration owner on an isolated test branch before granting runtime access.
-- Existing reports, chat, contracts, payments and old claims remain untouched.
-- Service must authenticate the active profile, derive the counterparty from
-- swipe_requests, lock that request row and derive active contract status server-side.
BEGIN;
CREATE TABLE matchter.t11_claim_cases (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 request_id uuid NOT NULL REFERENCES matchter.swipe_requests(id),
 opened_by_profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 client_operation_id uuid NOT NULL,
 status text NOT NULL DEFAULT 'presentation' CHECK(status IN ('presentation','responses','evidence','preliminary','objections','resolution','closed')),
 opened_at timestamptz NOT NULL DEFAULT now(),
 closed_at timestamptz,
 CHECK ((status='closed')=(closed_at IS NOT NULL)),
 UNIQUE (opened_by_profile_id,client_operation_id)
);
CREATE UNIQUE INDEX t11_one_open_case_per_request ON matchter.t11_claim_cases(request_id) WHERE closed_at IS NULL;
CREATE TABLE matchter.t11_claim_declarations (
 case_id uuid NOT NULL REFERENCES matchter.t11_claim_cases(id),
 profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 reason text NOT NULL CHECK(reason IN ('harassment','verbal_abuse','threats','discrimination','abandonment','contract_breach','quality','payment','deadlines','incomplete_work','other')),
 facts text NOT NULL CHECK(char_length(btrim(facts)) BETWEEN 1 AND 4000),
 desired_solution text NOT NULL CHECK(char_length(btrim(desired_solution)) BETWEEN 1 AND 1000),
 attested boolean NOT NULL CHECK(attested),
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(case_id,profile_id)
);
-- Account-level protection must be enforced for every profile; do not restrict
-- historical reading or formal case access solely because a block exists.
CREATE TABLE matchter.t11_account_blocks (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 blocker_account_id uuid NOT NULL REFERENCES matchter.accounts(id),
 blocked_account_id uuid NOT NULL REFERENCES matchter.accounts(id),
 origin_request_id uuid NOT NULL REFERENCES matchter.swipe_requests(id),
 case_id uuid REFERENCES matchter.t11_claim_cases(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 lifted_at timestamptz,
 CHECK(blocker_account_id<>blocked_account_id),
 CHECK(lifted_at IS NULL OR lifted_at>=created_at)
);
CREATE UNIQUE INDEX t11_one_active_account_block ON matchter.t11_account_blocks(blocker_account_id,blocked_account_id) WHERE lifted_at IS NULL;
-- The controversy is not a cancellation, final reception or payment authorization.
-- Pauses survive case closure until an explicit, lawful disposition is recorded.
CREATE TABLE matchter.t11_project_pauses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 case_id uuid NOT NULL UNIQUE REFERENCES matchter.t11_claim_cases(id),
 request_id uuid NOT NULL REFERENCES matchter.swipe_requests(id),
 started_at timestamptz NOT NULL DEFAULT now(),
 ended_at timestamptz,
 disposition text CHECK(disposition IN ('formal_resumption','closed_by_controversy')),
 CHECK((ended_at IS NULL)=(disposition IS NULL)),
 CHECK(ended_at IS NULL OR ended_at>=started_at)
);
CREATE UNIQUE INDEX t11_one_open_pause_per_request ON matchter.t11_project_pauses(request_id) WHERE ended_at IS NULL;
CREATE TABLE matchter.t11_case_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 case_id uuid NOT NULL REFERENCES matchter.t11_claim_cases(id),
 actor_profile_id uuid REFERENCES matchter.account_profiles(id),
 event_key text NOT NULL CHECK(char_length(event_key) BETWEEN 1 AND 160),
 event_type text NOT NULL CHECK(char_length(event_type) BETWEEN 1 AND 100),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(case_id,event_key)
);
-- Durable notice outbox: no private declaration text or evidence in notifications.
CREATE TABLE matchter.t11_case_notices (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 case_id uuid NOT NULL REFERENCES matchter.t11_claim_cases(id),
 recipient_profile_id uuid NOT NULL REFERENCES matchter.account_profiles(id),
 event_key text NOT NULL CHECK(char_length(event_key) BETWEEN 1 AND 160),
 created_at timestamptz NOT NULL DEFAULT now(),
 delivered_at timestamptz,
 UNIQUE(case_id,recipient_profile_id,event_key)
);
-- No client/API role access until authenticated transactional routes and permissions
-- are implemented and tested. No changes to existing report grants.
REVOKE ALL ON matchter.t11_claim_cases,matchter.t11_claim_declarations,matchter.t11_account_blocks,matchter.t11_project_pauses,matchter.t11_case_events,matchter.t11_case_notices FROM PUBLIC,matchter_auth_app;
COMMIT;
