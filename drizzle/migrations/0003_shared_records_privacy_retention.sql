ALTER TABLE public.practice_settings ADD COLUMN IF NOT EXISTS privacy_mode boolean NOT NULL DEFAULT false;
ALTER TABLE public.practice_settings ADD COLUMN IF NOT EXISTS retention_days integer NOT NULL DEFAULT 0 CHECK (retention_days IN (0,7,30,60,90));

DROP POLICY IF EXISTS "Users can view own verifications" ON public.verifications;
DROP POLICY IF EXISTS "Users can insert own verifications" ON public.verifications;
DROP POLICY IF EXISTS "Users can update own verifications" ON public.verifications;
DROP POLICY IF EXISTS "Users can delete own verifications" ON public.verifications;
CREATE POLICY "Staff view all verifications" ON public.verifications FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff create verifications" ON public.verifications FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Staff update all verifications" ON public.verifications FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Staff delete all verifications" ON public.verifications FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can view own treatment plans" ON public.treatment_plans;
DROP POLICY IF EXISTS "Users can insert own treatment plans" ON public.treatment_plans;
DROP POLICY IF EXISTS "Users can update own treatment plans" ON public.treatment_plans;
DROP POLICY IF EXISTS "Users can delete own treatment plans" ON public.treatment_plans;
CREATE POLICY "Staff view all treatment plans" ON public.treatment_plans FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff create treatment plans" ON public.treatment_plans FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Staff update all treatment plans" ON public.treatment_plans FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Staff delete all treatment plans" ON public.treatment_plans FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can view own treatment plan procedures" ON public.treatment_plan_procedures;
DROP POLICY IF EXISTS "Users can insert own treatment plan procedures" ON public.treatment_plan_procedures;
DROP POLICY IF EXISTS "Users can update own treatment plan procedures" ON public.treatment_plan_procedures;
DROP POLICY IF EXISTS "Users can delete own treatment plan procedures" ON public.treatment_plan_procedures;
CREATE POLICY "Staff manage all treatment plan procedures" ON public.treatment_plan_procedures FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view own verification signatures" ON public.verification_signatures;
DROP POLICY IF EXISTS "Users can create signature requests for own verifications" ON public.verification_signatures;
DROP POLICY IF EXISTS "Users can update own verification signatures" ON public.verification_signatures;
CREATE POLICY "Staff view all verification signatures" ON public.verification_signatures FOR SELECT TO authenticated USING (true);
CREATE POLICY "Staff create verification signatures" ON public.verification_signatures FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Staff update all verification signatures" ON public.verification_signatures FOR UPDATE TO authenticated USING (true) WITH CHECK (true);