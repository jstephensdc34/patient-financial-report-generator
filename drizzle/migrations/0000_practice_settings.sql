CREATE TABLE public.practice_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
 practice_name text NOT NULL DEFAULT 'Integrative Health & Chiropractic',
 tagline text NOT NULL DEFAULT 'Personalized care. Clear benefits.',
 address text NOT NULL DEFAULT '123 Wellness Way, Your City, ST 00000',
 phone text NOT NULL DEFAULT '(555) 010-0000',
 contact_email text NOT NULL DEFAULT 'hello@example.com',
 website_url text NOT NULL DEFAULT 'https://example.com',
 email_signature text NOT NULL DEFAULT '',
 email_signature_enabled boolean NOT NULL DEFAULT true,
 logo_url text NOT NULL DEFAULT '',
 public_app_url text NOT NULL DEFAULT '',
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.practice_settings TO anon, authenticated;
GRANT UPDATE ON public.practice_settings TO authenticated;
GRANT ALL ON public.practice_settings TO service_role;
ALTER TABLE public.practice_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can read clinic branding" ON public.practice_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can update clinic branding" ON public.practice_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.practice_settings (id) VALUES (true);
CREATE TRIGGER update_practice_settings_updated_at BEFORE UPDATE ON public.practice_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE POLICY "Admins can upload practice logos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'practice-logos' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can view logo objects" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'practice-logos' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can update practice logos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'practice-logos' AND (select public.has_role((select auth.uid()), 'admin'))) WITH CHECK (bucket_id = 'practice-logos' AND (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can delete practice logos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'practice-logos' AND (select public.has_role((select auth.uid()), 'admin')));