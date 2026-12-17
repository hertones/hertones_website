CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (
    coalesce(_user_id = (SELECT auth.uid()), false)
    OR coalesce((SELECT auth.role()) = 'service_role', false)
  )
  AND EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN auth.users u ON u.id = ur.user_id
    JOIN public.team_access ta ON ta.email = lower(u.email) AND ta.role = ur.role
    WHERE ur.user_id = _user_id
      AND ur.role = _role
      AND u.email_confirmed_at IS NOT NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.claim_team_access()
RETURNS SETOF public.app_role
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE approved_role public.app_role; account_email text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  SELECT lower(email) INTO account_email FROM auth.users WHERE id = auth.uid() AND email_confirmed_at IS NOT NULL;
  SELECT role INTO approved_role FROM public.team_access WHERE email = account_email;
  DELETE FROM public.user_roles
    WHERE user_id = auth.uid() AND (approved_role IS NULL OR role <> approved_role);
  IF approved_role IS NOT NULL THEN
    INSERT INTO public.user_roles(user_id, role) VALUES (auth.uid(), approved_role) ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  RETURN QUERY SELECT role FROM public.user_roles WHERE user_id = auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.claim_team_access() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_team_access() TO authenticated;

CREATE OR REPLACE FUNCTION public.withdraw_team_roles()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' OR NEW.email IS DISTINCT FROM OLD.email OR NEW.role IS DISTINCT FROM OLD.role THEN
    DELETE FROM public.user_roles ur
    USING auth.users u
    WHERE u.id = ur.user_id AND lower(u.email) = OLD.email AND ur.role = OLD.role;
  END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.withdraw_team_roles() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS hertones_withdraw_team_roles ON public.team_access;
CREATE TRIGGER hertones_withdraw_team_roles
AFTER DELETE OR UPDATE ON public.team_access
FOR EACH ROW EXECUTE FUNCTION public.withdraw_team_roles();

DROP POLICY IF EXISTS "Admins can view newsletter subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Admins can view newsletter subscribers" ON public.newsletter_subscribers
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

DROP POLICY IF EXISTS "Admins can view sms subscribers" ON public.sms_subscribers;
CREATE POLICY "Admins can view sms subscribers" ON public.sms_subscribers
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

REVOKE ALL ON FUNCTION public.is_team_email_approved(text) FROM PUBLIC, anon, authenticated;