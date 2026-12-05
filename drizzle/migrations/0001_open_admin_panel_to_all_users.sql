DROP POLICY IF EXISTS "Staff can manage disclosures" ON public.disclosures;
CREATE POLICY "Signed-in users can manage disclosures" ON public.disclosures FOR ALL TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Staff can manage fee_schedules" ON public.fee_schedules;
CREATE POLICY "Signed-in users can manage fee_schedules" ON public.fee_schedules FOR ALL TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Staff can manage insurance_companies" ON public.insurance_companies;
CREATE POLICY "Signed-in users can manage insurance_companies" ON public.insurance_companies FOR ALL TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Staff can manage procedures" ON public.procedures;
CREATE POLICY "Signed-in users can manage procedures" ON public.procedures FOR ALL TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Admins can update clinic branding" ON public.practice_settings;
CREATE POLICY "Signed-in users can update clinic branding" ON public.practice_settings FOR UPDATE TO authenticated USING (true) WITH CHECK (id = true);
DO $$ DECLARE p record; BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND (coalesce(qual,'')||coalesce(with_check,'')) LIKE '%practice-logos%' AND cmd <> 'SELECT' LOOP
    EXECUTE format('DROP POLICY %I ON storage.objects', p.policyname);
  END LOOP;
END $$;
CREATE POLICY "Signed-in users can upload practice logos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'practice-logos');
CREATE POLICY "Signed-in users can update practice logos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'practice-logos') WITH CHECK (bucket_id = 'practice-logos');
CREATE POLICY "Signed-in users can delete practice logos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'practice-logos');