CREATE OR REPLACE FUNCTION public.reject_unapproved_team_signup()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email IS NOT NULL
     AND session_user = 'supabase_auth_admin'
     AND EXISTS (SELECT 1 FROM public.team_access)
     AND NOT EXISTS (
       SELECT 1 FROM public.team_access WHERE lower(email) = lower(NEW.email)
     )
  THEN
    RAISE EXCEPTION 'This email has not been approved for the hertones team.';
  END IF;
  RETURN NEW;
END $$;