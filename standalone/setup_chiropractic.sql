-- Patient Financial Report Generator: CHIROPRACTIC clinic installer. Run in a NEW buyer-owned project SQL editor.
-- Safe to rerun; does not replace existing buyer data or alter authentication settings.
BEGIN;
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
DO $$ BEGIN CREATE TYPE public.signature_status AS ENUM ('pending','sent','signed','expired'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 email text, full_name text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.practice_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
 practice_name text NOT NULL DEFAULT 'Your Clinic Name',
 tagline text NOT NULL DEFAULT 'Personalized care. Clear benefits.',
 address text NOT NULL DEFAULT '123 Wellness Way, Your City, ST 00000',
 phone text NOT NULL DEFAULT '(555) 010-0000', contact_email text NOT NULL DEFAULT 'hello@example.com',
 website_url text NOT NULL DEFAULT 'https://example.com', email_signature text NOT NULL DEFAULT '',
 email_signature_enabled boolean NOT NULL DEFAULT true, logo_url text NOT NULL DEFAULT '',
 public_app_url text NOT NULL DEFAULT '', updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.practice_settings (id) VALUES (true) ON CONFLICT (id) DO NOTHING;
CREATE TABLE IF NOT EXISTS public.procedures (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, cpt_code text NOT NULL,
 baseline_cost numeric DEFAULT NULL CHECK (baseline_cost >= 0),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.insurance_companies (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, phone text,
 default_covered_exams boolean, default_covered_xrays boolean, default_covered_therapies boolean,
 default_covered_massage boolean, default_covered_spinal_adjustment boolean,
 default_covered_extraspinal_adjustment boolean, default_covered_acupuncture boolean,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.fee_schedules (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 insurance_company_id uuid NOT NULL REFERENCES public.insurance_companies(id) ON DELETE CASCADE,
 procedure_id uuid NOT NULL REFERENCES public.procedures(id) ON DELETE CASCADE,
 is_covered boolean NOT NULL DEFAULT false, fee_amount numeric CHECK (fee_amount >= 0),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (insurance_company_id, procedure_id)
);
CREATE TABLE IF NOT EXISTS public.disclosures (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL, content text NOT NULL,
 is_active boolean NOT NULL DEFAULT true, is_default boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.verifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id),
 patient_name text NOT NULL, patient_email text, verification_date date NOT NULL DEFAULT CURRENT_DATE,
 insurance_company_id uuid REFERENCES public.insurance_companies(id) ON DELETE SET NULL,
 individual_deductible_total numeric,
 individual_deductible_remaining numeric,
 family_deductible_total numeric,
 family_deductible_remaining numeric,
 individual_oop_max_total numeric,
 individual_oop_max_remaining numeric,
 family_oop_max_total numeric,
 family_oop_max_remaining numeric,
 acupuncture_deductible_total numeric,
 acupuncture_deductible_remaining numeric,
 acupuncture_oop_max_total numeric,
 acupuncture_oop_max_remaining numeric,
 coinsurance_percentage integer CHECK (coinsurance_percentage BETWEEN 0 AND 100), copay_amount numeric,
 acupuncture_coinsurance_percentage integer CHECK (acupuncture_coinsurance_percentage BETWEEN 0 AND 100), acupuncture_copay_amount numeric,
 visit_limitations text, max_dollar_coverage text, coverage_period text DEFAULT 'year',
 acupuncture_visit_limitations text, acupuncture_max_dollar_coverage text, acupuncture_coverage_period text DEFAULT 'year',
 additional_comments text, selected_disclosure_ids uuid[] DEFAULT '{}',
 covered_exams boolean, covered_xrays boolean, covered_therapies boolean, covered_massage boolean,
 covered_spinal_adjustment boolean, covered_extraspinal_adjustment boolean, covered_acupuncture boolean,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.treatment_plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), verification_id uuid NOT NULL REFERENCES public.verifications(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES public.profiles(id), weeks integer NOT NULL DEFAULT 0 CHECK (weeks >= 0),
 visits_per_week numeric NOT NULL DEFAULT 0 CHECK (visits_per_week >= 0), total_visits integer NOT NULL DEFAULT 0 CHECK (total_visits >= 0), notes text,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.treatment_plan_procedures (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), treatment_plan_id uuid NOT NULL REFERENCES public.treatment_plans(id) ON DELETE CASCADE,
 procedure_id uuid NOT NULL REFERENCES public.procedures(id), visit_count integer NOT NULL DEFAULT 0 CHECK (visit_count >= 0), sort_order integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.verification_signatures (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), verification_id uuid NOT NULL UNIQUE REFERENCES public.verifications(id) ON DELETE CASCADE,
 token_hash text NOT NULL CHECK (token_hash ~ '^[a-f0-9]{64}$'), token_expires_at timestamptz NOT NULL DEFAULT (now() + interval '48 hours'),
 signing_payload jsonb NOT NULL, status public.signature_status NOT NULL DEFAULT 'pending',
 signature_data text, disclosure_initials jsonb, signed_at timestamptz, signer_user_agent text,
 signer_ip_address inet, email_sent_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.shared_report_snapshots (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id),
 verification_id uuid NOT NULL REFERENCES public.verifications(id) ON DELETE CASCADE,
 treatment_plan_id uuid REFERENCES public.treatment_plans(id) ON DELETE CASCADE,
 report_type text NOT NULL CHECK (report_type IN ('verification','estimate')), token_hash text NOT NULL UNIQUE CHECK (token_hash ~ '^[a-f0-9]{64}$'),
 html text NOT NULL CHECK (octet_length(html) BETWEEN 1 AND 2000000),
 created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT (now() + interval '90 days'), revoked_at timestamptz
);

-- Upgrade-safe columns for Good Faith Estimates and payment options.
ALTER TABLE public.treatment_plans ADD COLUMN IF NOT EXISTS is_good_faith_estimate boolean NOT NULL DEFAULT false;
ALTER TABLE public.treatment_plans ADD COLUMN IF NOT EXISTS include_payment_options boolean NOT NULL DEFAULT false;
ALTER TABLE public.treatment_plans ADD COLUMN IF NOT EXISTS pay_in_full_discount_percent numeric NOT NULL DEFAULT 10 CHECK (pay_in_full_discount_percent >= 0 AND pay_in_full_discount_percent <= 100);
ALTER TABLE public.treatment_plans ADD COLUMN IF NOT EXISTS installment_count integer NOT NULL DEFAULT 3 CHECK (installment_count >= 1 AND installment_count <= 24);
ALTER TABLE public.practice_settings ADD COLUMN IF NOT EXISTS email_subject_template text NOT NULL DEFAULT '';
ALTER TABLE public.practice_settings ADD COLUMN IF NOT EXISTS email_body_template text NOT NULL DEFAULT '';
ALTER TABLE public.practice_settings ADD COLUMN IF NOT EXISTS default_gfe_disclaimer text NOT NULL DEFAULT '';

-- Upgrade-safe columns for Privacy Mode and data retention (0 = manual only).
ALTER TABLE public.practice_settings ADD COLUMN IF NOT EXISTS privacy_mode boolean NOT NULL DEFAULT false;
ALTER TABLE public.practice_settings ADD COLUMN IF NOT EXISTS retention_days integer NOT NULL DEFAULT 0;
ALTER TABLE public.practice_settings DROP CONSTRAINT IF EXISTS practice_settings_retention_days_check;
ALTER TABLE public.practice_settings ADD CONSTRAINT practice_settings_retention_days_check CHECK (retention_days IN (0,7,30,60,90));

-- Explicit Data API grants, followed by RLS and policies below.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA extensions TO anon, authenticated, service_role;
REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT ALL ON public.profiles TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.practice_settings FROM anon, authenticated;
GRANT ALL ON public.practice_settings TO service_role;
GRANT SELECT, UPDATE ON public.practice_settings TO authenticated;
ALTER TABLE public.practice_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.procedures FROM anon, authenticated;
GRANT ALL ON public.procedures TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.procedures TO authenticated;
ALTER TABLE public.procedures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.insurance_companies FROM anon, authenticated;
GRANT ALL ON public.insurance_companies TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.insurance_companies TO authenticated;
ALTER TABLE public.insurance_companies ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fee_schedules FROM anon, authenticated;
GRANT ALL ON public.fee_schedules TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fee_schedules TO authenticated;
ALTER TABLE public.fee_schedules ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.disclosures FROM anon, authenticated;
GRANT ALL ON public.disclosures TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.disclosures TO authenticated;
ALTER TABLE public.disclosures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.verifications FROM anon, authenticated;
GRANT ALL ON public.verifications TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.verifications TO authenticated;
ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.treatment_plans FROM anon, authenticated;
GRANT ALL ON public.treatment_plans TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.treatment_plans TO authenticated;
ALTER TABLE public.treatment_plans ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.treatment_plan_procedures FROM anon, authenticated;
GRANT ALL ON public.treatment_plan_procedures TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.treatment_plan_procedures TO authenticated;
ALTER TABLE public.treatment_plan_procedures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.verification_signatures FROM anon, authenticated;
GRANT ALL ON public.verification_signatures TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.verification_signatures TO authenticated;
ALTER TABLE public.verification_signatures ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.shared_report_snapshots FROM anon, authenticated;
GRANT ALL ON public.shared_report_snapshots TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shared_report_snapshots TO authenticated;
ALTER TABLE public.shared_report_snapshots ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.practice_settings TO anon;
GRANT SELECT (id, signing_payload, status, token_expires_at) ON public.verification_signatures TO anon;
GRANT UPDATE (signature_data, disclosure_initials, signer_user_agent) ON public.verification_signatures TO anon;
GRANT SELECT (html) ON public.shared_report_snapshots TO anon;

-- Exact token verification reads a request header set by PostgREST, not query filters.
CREATE OR REPLACE FUNCTION public.patient_token_hash() RETURNS text LANGUAGE sql STABLE SET search_path = pg_catalog, public, extensions AS $$
 SELECT CASE WHEN (coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb ->> 'x-patient-token') ~ '^[a-f0-9]{64}$'
 THEN encode(extensions.digest(coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb ->> 'x-patient-token', 'sha256'), 'hex') ELSE NULL END
$$;
REVOKE ALL ON FUNCTION public.patient_token_hash() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.patient_token_hash() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
CREATE OR REPLACE FUNCTION public.create_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN INSERT INTO public.profiles(id,email,full_name) VALUES (NEW.id,NEW.email,NEW.raw_user_meta_data->>'full_name') ON CONFLICT (id) DO NOTHING; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.create_profile() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS pfrg_create_profile ON auth.users;
CREATE TRIGGER pfrg_create_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_profile();
INSERT INTO public.profiles(id,email,full_name) SELECT id,email,raw_user_meta_data->>'full_name' FROM auth.users ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.validate_signing_record() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
DECLARE d jsonb;
BEGIN
 IF TG_OP = 'UPDATE' AND OLD.status = 'signed' THEN RAISE EXCEPTION 'Signed documents are immutable'; END IF;
 IF current_user = 'anon' THEN
  IF TG_OP <> 'UPDATE' OR OLD.token_hash IS DISTINCT FROM public.patient_token_hash() OR OLD.token_expires_at <= now() THEN RAISE EXCEPTION 'Invalid signing request'; END IF;
  IF (to_jsonb(NEW) - ARRAY['signature_data','disclosure_initials','signer_user_agent','signed_at','status','updated_at']) IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['signature_data','disclosure_initials','signer_user_agent','signed_at','status','updated_at']) THEN RAISE EXCEPTION 'Protected signing fields'; END IF;
  IF NEW.signature_data IS NULL OR NEW.signature_data !~ '^data:image/png;base64,[A-Za-z0-9+/=]+$' OR length(NEW.signature_data) NOT BETWEEN 100 AND 1000000 THEN RAISE EXCEPTION 'Signature required'; END IF;
  IF jsonb_typeof(NEW.disclosure_initials) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Initials required'; END IF;
  FOR d IN SELECT value FROM jsonb_array_elements(OLD.signing_payload->'disclosures') LOOP
   IF coalesce(NEW.disclosure_initials->>(d->>'id'),'') !~ '^[A-Z]{2,5}$' THEN RAISE EXCEPTION 'Initial every disclosure'; END IF;
  END LOOP;
  IF octet_length(NEW.disclosure_initials::text) > 10000 OR length(coalesce(NEW.signer_user_agent,'')) > 1000 THEN RAISE EXCEPTION 'Submission too large'; END IF;
  NEW.signed_at=now(); NEW.status='signed'; NEW.signer_ip_address=NULL;
 ELSE
  IF NEW.signature_data IS NOT NULL OR NEW.signed_at IS NOT NULL OR NEW.status <> 'pending' THEN RAISE EXCEPTION 'Use the patient signing portal'; END IF;
  IF jsonb_typeof(NEW.signing_payload) IS DISTINCT FROM 'object' OR jsonb_typeof(NEW.signing_payload->'disclosures') IS DISTINCT FROM 'array'
   OR coalesce(octet_length(NEW.signing_payload->>'html'),0) NOT BETWEEN 1 AND 2000000 THEN RAISE EXCEPTION 'Invalid signing payload'; END IF;
  IF jsonb_array_length(NEW.signing_payload->'disclosures') > 100 THEN RAISE EXCEPTION 'Too many disclosures'; END IF;
  FOR d IN SELECT value FROM jsonb_array_elements(NEW.signing_payload->'disclosures') LOOP
   IF coalesce(d->>'id','') !~ '^[a-f0-9-]{36}$' OR d->>'title' IS NULL OR d->>'content' IS NULL THEN RAISE EXCEPTION 'Invalid disclosure'; END IF;
  END LOOP;
  NEW.token_expires_at=now()+interval '48 hours'; NEW.disclosure_initials=NULL; NEW.signer_user_agent=NULL; NEW.signer_ip_address=NULL;
  IF TG_OP='UPDATE' THEN NEW.id=OLD.id; NEW.verification_id=OLD.verification_id; NEW.created_at=OLD.created_at; END IF;
 END IF;
 NEW.updated_at=now(); RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS validate_signing ON public.verification_signatures;
CREATE TRIGGER validate_signing BEFORE INSERT OR UPDATE ON public.verification_signatures FOR EACH ROW EXECUTE FUNCTION public.validate_signing_record();

CREATE OR REPLACE FUNCTION public.validate_snapshot() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
 IF TG_OP='INSERT' THEN NEW.created_at=now(); NEW.expires_at=now()+interval '90 days'; NEW.revoked_at=NULL;
 ELSE
  IF (to_jsonb(NEW)-'revoked_at') IS DISTINCT FROM (to_jsonb(OLD)-'revoked_at') THEN RAISE EXCEPTION 'Snapshots are immutable'; END IF;
  IF OLD.revoked_at IS NOT NULL THEN RAISE EXCEPTION 'Revocation is permanent'; END IF;
  IF NEW.revoked_at IS NULL THEN RAISE EXCEPTION 'Only revocation is allowed'; END IF;
  NEW.revoked_at=now();
 END IF; RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS validate_snapshot ON public.shared_report_snapshots;
CREATE TRIGGER validate_snapshot BEFORE INSERT OR UPDATE ON public.shared_report_snapshots FOR EACH ROW EXECUTE FUNCTION public.validate_snapshot();
DROP TRIGGER IF EXISTS set_updated_at ON public.profiles;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS set_updated_at ON public.practice_settings;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.practice_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS set_updated_at ON public.procedures;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.procedures FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS set_updated_at ON public.insurance_companies;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.insurance_companies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS set_updated_at ON public.fee_schedules;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.fee_schedules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS set_updated_at ON public.disclosures;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.disclosures FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS set_updated_at ON public.verifications;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.verifications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS set_updated_at ON public.treatment_plans;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.treatment_plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "Staff manage reference data" ON public.procedures;
CREATE POLICY "Staff manage reference data" ON public.procedures FOR ALL TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Staff manage reference data" ON public.insurance_companies;
CREATE POLICY "Staff manage reference data" ON public.insurance_companies FOR ALL TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Staff manage reference data" ON public.fee_schedules;
CREATE POLICY "Staff manage reference data" ON public.fee_schedules FOR ALL TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Staff manage reference data" ON public.disclosures;
CREATE POLICY "Staff manage reference data" ON public.disclosures FOR ALL TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Read clinic branding" ON public.practice_settings;
CREATE POLICY "Read clinic branding" ON public.practice_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Staff update clinic branding" ON public.practice_settings;
CREATE POLICY "Staff update clinic branding" ON public.practice_settings FOR UPDATE TO authenticated USING (id=true) WITH CHECK (id=true);
DROP POLICY IF EXISTS "Own profile SELECT" ON public.profiles;
CREATE POLICY "Own profile SELECT" ON public.profiles FOR SELECT TO authenticated USING (id=(select auth.uid()));
DROP POLICY IF EXISTS "Own profile INSERT" ON public.profiles;
CREATE POLICY "Own profile INSERT" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id=(select auth.uid()));
DROP POLICY IF EXISTS "Own profile UPDATE" ON public.profiles;
CREATE POLICY "Own profile UPDATE" ON public.profiles FOR UPDATE TO authenticated USING (id=(select auth.uid())) WITH CHECK (id=(select auth.uid()));
-- Patient records are shared across the clinic: every signed-in staff member can view, edit and delete
-- all of them (new rows still record who created them). Earlier per-login policies are removed on upgrade.
DO $$ DECLARE r record; BEGIN
 FOR r IN SELECT policyname, tablename FROM pg_policies WHERE schemaname='public' AND policyname LIKE 'Own %'
  AND tablename IN ('verifications','treatment_plans','treatment_plan_procedures','verification_signatures','shared_report_snapshots')
 LOOP EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename); END LOOP;
END $$;
DROP POLICY IF EXISTS "Staff verification SELECT" ON public.verifications;
CREATE POLICY "Staff verification SELECT" ON public.verifications FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Staff verification INSERT" ON public.verifications;
CREATE POLICY "Staff verification INSERT" ON public.verifications FOR INSERT TO authenticated WITH CHECK (user_id=(select auth.uid()));
DROP POLICY IF EXISTS "Staff verification UPDATE" ON public.verifications;
CREATE POLICY "Staff verification UPDATE" ON public.verifications FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Staff verification DELETE" ON public.verifications;
CREATE POLICY "Staff verification DELETE" ON public.verifications FOR DELETE TO authenticated USING (true);
DROP POLICY IF EXISTS "Staff plan SELECT" ON public.treatment_plans;
CREATE POLICY "Staff plan SELECT" ON public.treatment_plans FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Staff plan INSERT" ON public.treatment_plans;
CREATE POLICY "Staff plan INSERT" ON public.treatment_plans FOR INSERT TO authenticated WITH CHECK (user_id=(select auth.uid()));
DROP POLICY IF EXISTS "Staff plan UPDATE" ON public.treatment_plans;
CREATE POLICY "Staff plan UPDATE" ON public.treatment_plans FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Staff plan DELETE" ON public.treatment_plans;
CREATE POLICY "Staff plan DELETE" ON public.treatment_plans FOR DELETE TO authenticated USING (true);
DROP POLICY IF EXISTS "Staff plan items" ON public.treatment_plan_procedures;
CREATE POLICY "Staff plan items" ON public.treatment_plan_procedures FOR ALL TO authenticated USING (true) WITH CHECK (true);
-- Treatment plan templates: clinic-wide reusable plan durations and checked procedures. Holds no patient data.
CREATE TABLE IF NOT EXISTS public.treatment_plan_templates (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
 weeks integer NOT NULL DEFAULT 0 CHECK (weeks >= 0), visits_per_week numeric NOT NULL DEFAULT 0 CHECK (visits_per_week >= 0),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS treatment_plan_templates_name_key ON public.treatment_plan_templates (lower(btrim(name)));
CREATE TABLE IF NOT EXISTS public.treatment_plan_template_procedures (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), template_id uuid NOT NULL REFERENCES public.treatment_plan_templates(id) ON DELETE CASCADE,
 procedure_id uuid NOT NULL REFERENCES public.procedures(id) ON DELETE CASCADE, visit_count integer NOT NULL DEFAULT 0 CHECK (visit_count >= 0),
 sort_order integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (template_id, procedure_id)
);
CREATE INDEX IF NOT EXISTS treatment_plan_template_procedures_procedure_id_idx ON public.treatment_plan_template_procedures(procedure_id);
REVOKE ALL ON public.treatment_plan_templates, public.treatment_plan_template_procedures FROM anon, authenticated;
GRANT ALL ON public.treatment_plan_templates, public.treatment_plan_template_procedures TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.treatment_plan_templates, public.treatment_plan_template_procedures TO authenticated;
ALTER TABLE public.treatment_plan_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.treatment_plan_template_procedures ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff manage plan templates" ON public.treatment_plan_templates;
CREATE POLICY "Staff manage plan templates" ON public.treatment_plan_templates FOR ALL TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Staff manage plan template procedures" ON public.treatment_plan_template_procedures;
CREATE POLICY "Staff manage plan template procedures" ON public.treatment_plan_template_procedures FOR ALL TO authenticated USING (true) WITH CHECK (true);
DROP TRIGGER IF EXISTS set_updated_at ON public.treatment_plan_templates;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.treatment_plan_templates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP POLICY IF EXISTS "Staff signing record SELECT" ON public.verification_signatures;
CREATE POLICY "Staff signing record SELECT" ON public.verification_signatures FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Staff signing record INSERT" ON public.verification_signatures;
CREATE POLICY "Staff signing record INSERT" ON public.verification_signatures FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Staff signing record UPDATE" ON public.verification_signatures;
CREATE POLICY "Staff signing record UPDATE" ON public.verification_signatures FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Staff snapshot SELECT" ON public.shared_report_snapshots;
CREATE POLICY "Staff snapshot SELECT" ON public.shared_report_snapshots FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Staff snapshot INSERT" ON public.shared_report_snapshots;
CREATE POLICY "Staff snapshot INSERT" ON public.shared_report_snapshots FOR INSERT TO authenticated WITH CHECK (user_id=(select auth.uid()) AND ((treatment_plan_id IS NULL AND report_type='verification') OR (report_type='estimate' AND treatment_plan_id IN (SELECT id FROM public.treatment_plans WHERE verification_id=shared_report_snapshots.verification_id))));
DROP POLICY IF EXISTS "Staff snapshot UPDATE" ON public.shared_report_snapshots;
CREATE POLICY "Staff snapshot UPDATE" ON public.shared_report_snapshots FOR UPDATE TO authenticated USING (true) WITH CHECK (((treatment_plan_id IS NULL AND report_type='verification') OR (report_type='estimate' AND treatment_plan_id IN (SELECT id FROM public.treatment_plans WHERE verification_id=shared_report_snapshots.verification_id))));
DROP POLICY IF EXISTS "Staff snapshot DELETE" ON public.shared_report_snapshots;
CREATE POLICY "Staff snapshot DELETE" ON public.shared_report_snapshots FOR DELETE TO authenticated USING (true);
DROP POLICY IF EXISTS "Read exact signing token" ON public.verification_signatures;
CREATE POLICY "Read exact signing token" ON public.verification_signatures FOR SELECT TO anon USING (token_hash=(select public.patient_token_hash()) AND token_expires_at>now());
DROP POLICY IF EXISTS "Sign exact token once" ON public.verification_signatures;
CREATE POLICY "Sign exact token once" ON public.verification_signatures FOR UPDATE TO anon USING (token_hash=(select public.patient_token_hash()) AND token_expires_at>now() AND status='pending') WITH CHECK (token_hash=(select public.patient_token_hash()) AND token_expires_at>now() AND status='signed');
DROP POLICY IF EXISTS "Read exact snapshot token" ON public.shared_report_snapshots;
CREATE POLICY "Read exact snapshot token" ON public.shared_report_snapshots FOR SELECT TO anon USING (token_hash=(select public.patient_token_hash()) AND expires_at>now() AND revoked_at IS NULL);
CREATE INDEX IF NOT EXISTS fee_schedules_procedure_id_idx ON public.fee_schedules(procedure_id);
CREATE INDEX IF NOT EXISTS verifications_insurance_company_id_idx ON public.verifications(insurance_company_id);
CREATE INDEX IF NOT EXISTS treatment_plans_verification_id_idx ON public.treatment_plans(verification_id);
CREATE INDEX IF NOT EXISTS treatment_plan_procedures_treatment_plan_id_idx ON public.treatment_plan_procedures(treatment_plan_id);
CREATE INDEX IF NOT EXISTS treatment_plan_procedures_procedure_id_idx ON public.treatment_plan_procedures(procedure_id);
CREATE INDEX IF NOT EXISTS shared_report_snapshots_verification_id_idx ON public.shared_report_snapshots(verification_id);
CREATE INDEX IF NOT EXISTS shared_report_snapshots_treatment_plan_id_idx ON public.shared_report_snapshots(treatment_plan_id);
CREATE INDEX IF NOT EXISTS verifications_owner_created_idx ON public.verifications(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS treatment_plans_owner_created_idx ON public.treatment_plans(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS shared_report_snapshots_owner_created_idx ON public.shared_report_snapshots(user_id,created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS verification_signatures_token_idx ON public.verification_signatures(token_hash);

-- Standalone installer only: storage API schema already exists in the buyer's project.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 VALUES ('practice-logos','practice-logos',true,5242880,ARRAY['image/png','image/jpeg','image/webp']) ON CONFLICT (id) DO NOTHING;
DROP POLICY IF EXISTS "Staff practice logos SELECT" ON storage.objects;
CREATE POLICY "Staff practice logos SELECT" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='practice-logos');
-- Patients are not signed in: logos must load on signing pages and shared report links.
DROP POLICY IF EXISTS "Public practice logos SELECT" ON storage.objects;
CREATE POLICY "Public practice logos SELECT" ON storage.objects FOR SELECT TO anon USING (bucket_id='practice-logos');
DROP POLICY IF EXISTS "Staff practice logos INSERT" ON storage.objects;
CREATE POLICY "Staff practice logos INSERT" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='practice-logos');
DROP POLICY IF EXISTS "Staff practice logos UPDATE" ON storage.objects;
CREATE POLICY "Staff practice logos UPDATE" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id='practice-logos') WITH CHECK (bucket_id='practice-logos');
DROP POLICY IF EXISTS "Staff practice logos DELETE" ON storage.objects;
CREATE POLICY "Staff practice logos DELETE" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='practice-logos');
-- Clinic name placeholder: earlier installers used a sample clinic name; unedited copies switch to the neutral placeholder.
ALTER TABLE public.practice_settings ALTER COLUMN practice_name SET DEFAULT 'Your Clinic Name';
UPDATE public.practice_settings SET practice_name = 'Your Clinic Name' WHERE practice_name = 'Integrative Health & Chiropractic';
ALTER TABLE public.procedures ALTER COLUMN baseline_cost DROP NOT NULL;
ALTER TABLE public.procedures ALTER COLUMN baseline_cost SET DEFAULT NULL;
-- Dynamic service catalog and historical coverage snapshots. Existing flags stay for compatibility.
CREATE TABLE IF NOT EXISTS public.covered_services (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z][a-z0-9_]*$'),
 name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80), sort_order integer NOT NULL DEFAULT 0,
 is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.covered_services TO authenticated;
GRANT ALL ON public.covered_services TO service_role;
ALTER TABLE public.covered_services ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff manage covered services" ON public.covered_services;
CREATE POLICY "Staff manage covered services" ON public.covered_services FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS covered_services_order_idx ON public.covered_services(sort_order, id);
ALTER TABLE public.insurance_companies ADD COLUMN IF NOT EXISTS default_covered_services jsonb;
ALTER TABLE public.verifications ADD COLUMN IF NOT EXISTS covered_services_snapshot jsonb;
UPDATE public.verifications SET covered_services_snapshot = jsonb_build_array(
 jsonb_build_object('slug','exams','name','Exams','covered',covered_exams),
 jsonb_build_object('slug','xrays','name','X-Rays','covered',covered_xrays),
 jsonb_build_object('slug','therapies','name','Therapies','covered',covered_therapies),
 jsonb_build_object('slug','massage','name','Massage','covered',covered_massage),
 jsonb_build_object('slug','adjustments','name','Spinal Adj.','covered',covered_spinal_adjustment),
 jsonb_build_object('slug','extremity_adjustments','name','Extra-spinal','covered',covered_extraspinal_adjustment),
 jsonb_build_object('slug','acupuncture','name','Acupuncture','covered',covered_acupuncture)) WHERE covered_services_snapshot IS NULL;
-- ===== Chiropractic starter data (safe to re-run: only adds rows that are missing; edit freely afterwards) =====
WITH p(cpt_code, name, baseline_cost) AS (VALUES
 ('98940','Chiropractic Adjustment (1-2 Spinal Regions)',NULL::numeric),('98941','Chiropractic Adjustment (3-4 Spinal Regions)',NULL::numeric),
 ('98942','Chiropractic Adjustment (5 Spinal Regions)',NULL::numeric),('98943','Extremity Adjustment (Shoulder, Knee, Wrist, Ankle, etc.)',NULL::numeric),
 ('99202','New Patient Exam (Focused)',NULL::numeric),('99203','New Patient Exam (Standard Comprehensive)',NULL::numeric),
 ('99204','New Patient Exam (Extended / Complex)',NULL::numeric),('99212','Established Patient Re-Exam (Brief)',NULL::numeric),
 ('99213','Established Patient Re-Exam (Standard)',NULL::numeric),('72040','Cervical Spine X-Ray (2-3 Views)',NULL::numeric),
 ('72070','Thoracic Spine X-Ray (2 Views)',NULL::numeric),('72100','Lumbar Spine X-Ray (2-3 Views)',NULL::numeric),
 ('97110','Therapeutic Exercise (Strength & Mobility, 15 min)',NULL::numeric),('97112','Neuromuscular Re-Education (Balance & Posture, 15 min)',NULL::numeric),
 ('97140','Manual Therapy / Soft Tissue Release (15 min)',NULL::numeric),('97530','Therapeutic Activities (Functional Movement, 15 min)',NULL::numeric),
 ('97012','Mechanical Traction / Spinal Decompression',NULL::numeric),('97014','Electrical Muscle Stimulation (Unattended)',NULL::numeric),
 ('97035','Therapeutic Ultrasound (15 min)',NULL::numeric),('97010','Hot or Cold Pack Therapy',NULL::numeric),
 ('97810','Acupuncture, Initial 15 Min (Without Stim)',NULL::numeric),('97811','Acupuncture, Each Additional 15 Min (Without Stim)',NULL::numeric),
 ('97813','Acupuncture, Initial 15 Min (With Electrical Stim)',NULL::numeric),('97124','Therapeutic Massage (15 min)',NULL::numeric))
INSERT INTO public.procedures (cpt_code, name, baseline_cost)
SELECT cpt_code, name, baseline_cost FROM p
WHERE NOT EXISTS (SELECT 1 FROM public.procedures x WHERE x.cpt_code = p.cpt_code)
ON CONFLICT DO NOTHING;

WITH i(name, ex, xr, th, sp, es, ac, ma) AS (VALUES
 ('Blue Cross Blue Shield (BCBS)',true,true,true,true,false,false,false),
 ('UnitedHealthcare (UHC)',true,true,true,true,false,false,false),
 ('Aetna',true,true,true,true,false,false,false),
 ('Cigna',true,true,true,true,false,false,false),
 ('Humana',true,true,true,true,false,false,false),
 ('Medicare (Part B)',false,false,false,true,false,false,false),
 ('Self-Pay / Uninsured',false,false,false,false,false,false,false))
INSERT INTO public.insurance_companies (name, default_covered_exams, default_covered_xrays, default_covered_therapies,
  default_covered_spinal_adjustment, default_covered_extraspinal_adjustment, default_covered_acupuncture, default_covered_massage)
SELECT name, ex, xr, th, sp, es, ac, ma FROM i
WHERE NOT EXISTS (SELECT 1 FROM public.insurance_companies x WHERE x.name = i.name)
ON CONFLICT DO NOTHING;

-- Starter fee schedules preserve coverage presets but leave all clinic-specific amounts blank.
WITH sp(cpt_code) AS (VALUES
 ('98940'),('98941'),('98942'),('98943'),('99202'),('99203'),('99204'),('99212'),
 ('99213'),('72040'),('72070'),('72100'),('97110'),('97112'),('97140'),('97530'),
 ('97012'),('97014'),('97035'),('97010'),('97810'),('97811'),('97813'),('97124')),
cat AS (
 SELECT pr.id, CASE
   WHEN pr.cpt_code IN ('98940','98941','98942') THEN 'spinal'
   WHEN pr.cpt_code = '98943' THEN 'extraspinal'
   WHEN pr.cpt_code LIKE '992%' THEN 'exam'
   WHEN pr.cpt_code LIKE '72%' THEN 'xray'
   WHEN pr.cpt_code LIKE '978%' THEN 'acupuncture'
   WHEN pr.cpt_code = '97124' THEN 'massage'
   ELSE 'therapy' END AS kind
 FROM public.procedures pr JOIN sp ON sp.cpt_code = pr.cpt_code),
rows AS (
 SELECT ic.id AS insurance_company_id, cat.id AS procedure_id,
   CASE WHEN ic.name = 'Self-Pay / Uninsured' THEN false
        WHEN ic.name = 'Medicare (Part B)' THEN cat.kind = 'spinal'
        ELSE cat.kind IN ('spinal','exam','xray','therapy') END AS is_covered
 FROM public.insurance_companies ic CROSS JOIN cat
 WHERE ic.name IN ('Blue Cross Blue Shield (BCBS)','UnitedHealthcare (UHC)','Aetna','Cigna','Humana','Medicare (Part B)','Self-Pay / Uninsured'))
INSERT INTO public.fee_schedules (insurance_company_id, procedure_id, is_covered, fee_amount)
SELECT insurance_company_id, procedure_id, is_covered, NULL FROM rows
ON CONFLICT (insurance_company_id, procedure_id) DO NOTHING;

WITH d(title, content, is_default) AS (VALUES
 ('Verification of Benefits Disclaimer','The benefit information in this report was obtained from your insurance company and is an estimate only. It is not a guarantee of coverage or payment. Your final financial responsibility is determined by your insurer when claims are processed, and you are responsible for any balance not paid by insurance.',true),
 ('Financial Responsibility & Payment Policy','Copays, coinsurance, and any unmet deductible are due at the time of service. I authorize the clinic to submit claims to my insurance company on my behalf and to release the information needed to process those claims. I understand I am responsible for any amount my insurance does not pay.',true),
 ('Non-Covered Services Acknowledgment','Some recommended exams, therapies, or maintenance visits may not be covered by my insurance plan. I understand that any non-covered services are my financial responsibility and will be billed at this practice''s self-pay rate.',true),
 ('Medicare Part B Non-Covered Services Notice','Medicare Part B covers only active, medically necessary manual manipulation of the spine. Medicare does not cover examinations, X-rays, therapies, extremity adjustments, or maintenance care performed by a chiropractor. I understand these services are my financial responsibility.',false),
 ('Good Faith Estimate Notice – No Surprises Act','You are receiving a Good Faith Estimate of expected charges because you are uninsured or not using insurance. Actual charges may differ if additional services are recommended or your care changes. If you are billed $400 or more above this estimate, you have the right to dispute the bill. Keep a copy of this estimate for your records.',false),
 ('Card on File Authorization','I authorize this practice to keep a credit, debit, or HSA/FSA card securely on file and charge my estimated patient responsibility after each visit based on my insurer''s fee schedule or the clinic''s self-pay rates. Alternative payment arrangements are available upon request.',false),
 ('Complex / Unclear Benefits Notice','Due to the complexity of your insurance plan (such as dual coverage or combined copay/deductible rules), exact benefit details cannot be fully confirmed by our office. We strongly recommend contacting your insurance carrier directly to verify your coverage.',false))
INSERT INTO public.disclosures (title, content, is_active, is_default)
SELECT title, content, true, is_default FROM d
WHERE NOT EXISTS (SELECT 1 FROM public.disclosures x WHERE x.title = d.title)
ON CONFLICT DO NOTHING;

INSERT INTO public.covered_services (slug,name,sort_order) VALUES
 ('exams','Exams',0),
 ('xrays','X-Rays',1),
 ('adjustments','Adjustments',2),
 ('extremity_adjustments','Extremity Adjustments',3),
 ('therapies','Therapies',4),
 ('massage','Massage',5),
 ('acupuncture','Acupuncture',6)
ON CONFLICT (slug) DO NOTHING;

-- Initialize new dynamic defaults once; preserve buyer edits on every rerun.
UPDATE public.insurance_companies SET default_covered_services = jsonb_build_object(
 'exams',default_covered_exams,'xrays',default_covered_xrays,'adjustments',default_covered_spinal_adjustment,
 'extremity_adjustments',default_covered_extraspinal_adjustment,'therapies',default_covered_therapies,'massage',default_covered_massage,'acupuncture',default_covered_acupuncture)
WHERE default_covered_services IS NULL;

COMMIT;
-- This installer does not disable email confirmation or enable OAuth providers.
