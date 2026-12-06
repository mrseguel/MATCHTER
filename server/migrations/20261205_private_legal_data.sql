-- Additive migration. No existing records are changed; no public-facing tables or grants.
BEGIN;
CREATE TABLE IF NOT EXISTS matchter.account_private_identity (
 account_id uuid PRIMARY KEY REFERENCES matchter.accounts(id),
 personal_rut text NOT NULL DEFAULT '' CHECK (char_length(personal_rut)<=12),
 phone text NOT NULL DEFAULT '' CHECK (char_length(phone)<=24),
 address text NOT NULL DEFAULT '' CHECK (char_length(address)<=250),
 birth_date text NOT NULL DEFAULT '' CHECK (char_length(birth_date)<=10),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS matchter.profile_private_business (
 profile_id uuid PRIMARY KEY REFERENCES matchter.account_profiles(id),
 business_rut text NOT NULL DEFAULT '' CHECK (char_length(business_rut)<=12),
 trade_name text NOT NULL DEFAULT '' CHECK (char_length(trade_name)<=150),
 activity text NOT NULL DEFAULT '' CHECK (char_length(activity)<=180),
 tax_address text NOT NULL DEFAULT '' CHECK (char_length(tax_address)<=250),
 representative_name text NOT NULL DEFAULT '' CHECK (char_length(representative_name)<=150),
 representative_rut text NOT NULL DEFAULT '' CHECK (char_length(representative_rut)<=12),
 business_email text NOT NULL DEFAULT '' CHECK (char_length(business_email)<=254),
 business_phone text NOT NULL DEFAULT '' CHECK (char_length(business_phone)<=24),
 updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON matchter.account_private_identity,matchter.profile_private_business FROM PUBLIC;
GRANT SELECT (account_id,personal_rut,phone,address,birth_date), INSERT (account_id,personal_rut,phone,address,birth_date), UPDATE (personal_rut,phone,address,birth_date,updated_at) ON matchter.account_private_identity TO matchter_auth_app;
GRANT SELECT (profile_id,business_rut,trade_name,activity,tax_address,representative_name,representative_rut,business_email,business_phone), INSERT (profile_id,business_rut,trade_name,activity,tax_address,representative_name,representative_rut,business_email,business_phone), UPDATE (business_rut,trade_name,activity,tax_address,representative_name,representative_rut,business_email,business_phone,updated_at) ON matchter.profile_private_business TO matchter_auth_app;
COMMIT;
