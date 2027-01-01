-- Existing accounts are trusted staff; future accounts start without a staff role.
INSERT INTO public.profiles (id, email, full_name)
SELECT id, email, raw_user_meta_data->>'full_name'
FROM auth.users
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'staff'::public.app_role
FROM auth.users
ON CONFLICT (user_id, role) DO NOTHING;

-- The profile function already existed, but no signup trigger was attached.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'on_auth_user_created'
      AND tgrelid = 'auth.users'::regclass
  ) THEN
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
  END IF;
END $$;

DROP POLICY IF EXISTS "Authenticated users can read disclosures" ON public.disclosures;
DROP POLICY IF EXISTS "Signed-in users can manage disclosures" ON public.disclosures;

CREATE POLICY "Approved staff can read disclosures"
ON public.disclosures FOR SELECT TO authenticated
USING (
  public.has_role((select auth.uid()), 'staff'::public.app_role)
  OR public.has_role((select auth.uid()), 'admin'::public.app_role)
);

CREATE POLICY "Approved staff can create disclosures"
ON public.disclosures FOR INSERT TO authenticated
WITH CHECK (
  public.has_role((select auth.uid()), 'staff'::public.app_role)
  OR public.has_role((select auth.uid()), 'admin'::public.app_role)
);

CREATE POLICY "Approved staff can update disclosures"
ON public.disclosures FOR UPDATE TO authenticated
USING (
  public.has_role((select auth.uid()), 'staff'::public.app_role)
  OR public.has_role((select auth.uid()), 'admin'::public.app_role)
)
WITH CHECK (
  public.has_role((select auth.uid()), 'staff'::public.app_role)
  OR public.has_role((select auth.uid()), 'admin'::public.app_role)
);

CREATE POLICY "Approved staff can delete disclosures"
ON public.disclosures FOR DELETE TO authenticated
USING (
  public.has_role((select auth.uid()), 'staff'::public.app_role)
  OR public.has_role((select auth.uid()), 'admin'::public.app_role)
);

-- Approved staff can see account names and approval state, but only their own profile remains editable.
CREATE POLICY "Approved staff can view staff profiles"
ON public.profiles FOR SELECT TO authenticated
USING (
  public.has_role((select auth.uid()), 'staff'::public.app_role)
  OR public.has_role((select auth.uid()), 'admin'::public.app_role)
);

CREATE POLICY "Approved staff can view staff roles"
ON public.user_roles FOR SELECT TO authenticated
USING (
  public.has_role((select auth.uid()), 'staff'::public.app_role)
  OR public.has_role((select auth.uid()), 'admin'::public.app_role)
);

-- Approval grants only the staff role; callers must already be approved staff.
CREATE OR REPLACE FUNCTION public.approve_staff_account(_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT (
    public.has_role(auth.uid(), 'staff'::public.app_role)
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  ) THEN
    RAISE EXCEPTION 'Only approved staff can approve accounts';
  END IF;

  IF _user_id IS NULL OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id) THEN
    RAISE EXCEPTION 'Account not found';
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, 'staff'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_staff_account(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.approve_staff_account(uuid) TO authenticated, service_role;