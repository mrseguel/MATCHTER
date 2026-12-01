-- Isolated database only; no real contract, user, or production updates.
DO $$ BEGIN
 IF current_database()<>'matchter_mp_qa' OR current_setting('neon.branch_id',true) IS DISTINCT FROM 'br-round-sea-b6mcx8ug' THEN
 RAISE EXCEPTION 'Mercado Pago QA database scope required';
 END IF;
END $$;
CREATE TABLE IF NOT EXISTS mp_qa.contract_fee_slots (
 contract_id text NOT NULL CHECK (contract_id='qa-mp-contract-001'),
 side text NOT NULL CHECK (side IN ('client','provider')),
 order_id text UNIQUE CHECK (order_id IS NULL OR order_id ~ '^ORDTST[A-Z0-9]{10,50}$'),
 external_reference text UNIQUE CHECK (external_reference IS NULL OR external_reference ~ '^matchter-qa-[a-z0-9-]+$'),
 amount_clp integer NOT NULL CHECK (amount_clp=4990),
 PRIMARY KEY(contract_id,side),
 CHECK ((order_id IS NULL)=(external_reference IS NULL))
);
INSERT INTO mp_qa.contract_fee_slots(contract_id,side,order_id,external_reference,amount_clp) VALUES
 ('qa-mp-contract-001','client','ORDTST01M8N6B2PAACBR1K5ST32V8M0Q','matchter-qa-contract-4990-20261129-01',4990),
 ('qa-mp-contract-001','provider',NULL,NULL,4990)
 ON CONFLICT(contract_id,side) DO NOTHING;
CREATE OR REPLACE VIEW mp_qa.contract_fee_receipts AS
 SELECT s.contract_id,s.side,p.provider,p.environment,p.order_id,p.external_reference,p.amount_clp,p.currency,p.first_verified_at,
 'DEMO-MP-'||p.order_id AS receipt_reference,
 'Comprobante de simulación. No acredita un pago real ni constituye documento tributario.'::text AS notice,
 false AS real_payment,false AS tax_document
 FROM mp_qa.contract_fee_slots s JOIN mp_qa.verified_payments p
 ON p.order_id=s.order_id AND p.external_reference=s.external_reference AND p.amount_clp=s.amount_clp
 WHERE p.provider='mercadopago' AND p.environment='sandbox' AND p.currency='CLP' AND p.status='accredited';
CREATE OR REPLACE VIEW mp_qa.contract_fee_chat_events AS
 SELECT contract_id,side,'qa-contract-fee:'||order_id AS event_id,'contract_service_fee'::text AS event_type,
 'verified_test'::text AS status,amount_clp,currency,receipt_reference,first_verified_at,false AS real_payment
 FROM mp_qa.contract_fee_receipts;
CREATE OR REPLACE VIEW mp_qa.contract_fee_state AS
 SELECT s.contract_id,
 CASE WHEN count(*) FILTER(WHERE s.side='client' AND r.order_id IS NOT NULL)=1 THEN 'verified_test' ELSE 'pending' END AS client_fee_status,
 CASE WHEN count(*) FILTER(WHERE s.side='provider' AND r.order_id IS NOT NULL)=1 THEN 'verified_test' ELSE 'pending' END AS provider_fee_status,
 count(r.order_id)=2 AND count(*)=2 AS both_fees_verified,
 false AS contract_formalized_by_payment,false AS stage_progress_changed
 FROM mp_qa.contract_fee_slots s LEFT JOIN mp_qa.contract_fee_receipts r ON r.contract_id=s.contract_id AND r.side=s.side
 GROUP BY s.contract_id;
GRANT SELECT ON mp_qa.contract_fee_slots,mp_qa.contract_fee_receipts,mp_qa.contract_fee_chat_events,mp_qa.contract_fee_state TO mp_qa_writer;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE ON mp_qa.contract_fee_slots FROM mp_qa_writer;
