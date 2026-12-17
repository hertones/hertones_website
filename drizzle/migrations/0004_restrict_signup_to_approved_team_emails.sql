CREATE OR REPLACE FUNCTION public.is_team_email_approved(_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.team_access
    WHERE lower(email) = lower(btrim(coalesce(_email, '')))
  );
$$;

REVOKE ALL ON FUNCTION public.is_team_email_approved(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_team_email_approved(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reject_unapproved_team_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS NOT NULL
     AND current_user = 'supabase_auth_admin'
     AND EXISTS (SELECT 1 FROM public.team_access)
     AND NOT EXISTS (
       SELECT 1 FROM public.team_access WHERE lower(email) = lower(NEW.email)
     )
  THEN
    RAISE EXCEPTION 'This email has not been approved for the hertones team.';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS hertones_team_signup_allowlist ON auth.users;
CREATE TRIGGER hertones_team_signup_allowlist
BEFORE INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.reject_unapproved_team_signup();