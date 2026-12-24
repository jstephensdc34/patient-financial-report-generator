DROP POLICY IF EXISTS "Public can view via valid token" ON public.verification_signatures;
REVOKE ALL ON public.verification_signatures FROM anon;