-- Apply only on the isolated MP QA database and branch.
DO $$ BEGIN
 IF current_database()<>'matchter_mp_qa' OR current_setting('neon.branch_id',true) IS DISTINCT FROM 'br-round-sea-b6mcx8ug' THEN
 RAISE EXCEPTION 'Mercado Pago QA scope required';
 END IF;
END $$;
CREATE TABLE IF NOT EXISTS mp_qa.contract_actor_bindings (
 contract_id text NOT NULL, side text NOT NULL,
 auth_issuer text NOT NULL CHECK (auth_issuer='https://payment-qa.invalid'),
 auth_subject text NOT NULL CHECK (auth_subject IN ('mp-qa-v1-client','mp-qa-v1-provider')),
 actor_id text NOT NULL UNIQUE CHECK (actor_id IN ('mp-qa-fixture-client','mp-qa-fixture-provider')),
 role text NOT NULL CHECK (role IN ('Cliente','Profesional')),
 request_id uuid NOT NULL CHECK (request_id='b0200000-0000-4000-8000-000000000001'),
 agreement_version integer NOT NULL CHECK (agreement_version=1),
 contract_revision integer NOT NULL CHECK (contract_revision=1),
 contract_digest text NOT NULL CHECK (contract_digest=repeat('a',64)),
 PRIMARY KEY(contract_id,side), UNIQUE(auth_issuer,auth_subject),
 FOREIGN KEY(contract_id,side) REFERENCES mp_qa.contract_fee_slots(contract_id,side),
 CHECK ((side='client' AND role='Cliente' AND auth_subject='mp-qa-v1-client' AND actor_id='mp-qa-fixture-client') OR (side='provider' AND role='Profesional' AND auth_subject='mp-qa-v1-provider' AND actor_id='mp-qa-fixture-provider'))
);
INSERT INTO mp_qa.contract_actor_bindings(contract_id,side,auth_issuer,auth_subject,actor_id,role,request_id,agreement_version,contract_revision,contract_digest) VALUES
 ('qa-mp-contract-001','client','https://payment-qa.invalid','mp-qa-v1-client','mp-qa-fixture-client','Cliente','b0200000-0000-4000-8000-000000000001',1,1,repeat('a',64)),
 ('qa-mp-contract-001','provider','https://payment-qa.invalid','mp-qa-v1-provider','mp-qa-fixture-provider','Profesional','b0200000-0000-4000-8000-000000000001',1,1,repeat('a',64))
 ON CONFLICT(contract_id,side) DO NOTHING;
GRANT SELECT ON mp_qa.contract_actor_bindings TO mp_qa_writer;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE ON mp_qa.contract_actor_bindings FROM mp_qa_writer;
