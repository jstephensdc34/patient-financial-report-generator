CREATE TABLE public.covered_services (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z][a-z0-9_]*$'),
 name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80), sort_order integer NOT NULL DEFAULT 0,
 is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.covered_services TO authenticated;
GRANT ALL ON public.covered_services TO service_role;
ALTER TABLE public.covered_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Staff manage covered services" ON public.covered_services FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE INDEX covered_services_order_idx ON public.covered_services(sort_order, id);
ALTER TABLE public.insurance_companies ADD COLUMN default_covered_services jsonb;
ALTER TABLE public.verifications ADD COLUMN covered_services_snapshot jsonb;
INSERT INTO public.covered_services (slug,name,sort_order) VALUES
 ('exams','Exams',0),('xrays','X-Rays',1),('adjustments','Adjustments',2),('extremity_adjustments','Extremity Adjustments',3),('therapies','Therapies',4),('massage','Massage',5),('acupuncture','Acupuncture',6) ON CONFLICT DO NOTHING;
UPDATE public.insurance_companies SET default_covered_services = jsonb_build_object(
 'exams',default_covered_exams,'xrays',default_covered_xrays,'adjustments',default_covered_spinal_adjustment,
 'extremity_adjustments',default_covered_extraspinal_adjustment,'therapies',default_covered_therapies,'massage',default_covered_massage,'acupuncture',default_covered_acupuncture)
WHERE default_covered_services IS NULL;
UPDATE public.verifications SET covered_services_snapshot = jsonb_build_array(
 jsonb_build_object('slug','exams','name','Exams','covered',covered_exams),
 jsonb_build_object('slug','xrays','name','X-Rays','covered',covered_xrays),
 jsonb_build_object('slug','therapies','name','Therapies','covered',covered_therapies),
 jsonb_build_object('slug','massage','name','Massage','covered',covered_massage),
 jsonb_build_object('slug','adjustments','name','Spinal Adj.','covered',covered_spinal_adjustment),
 jsonb_build_object('slug','extremity_adjustments','name','Extra-spinal','covered',covered_extraspinal_adjustment),
 jsonb_build_object('slug','acupuncture','name','Acupuncture','covered',covered_acupuncture)) WHERE covered_services_snapshot IS NULL;