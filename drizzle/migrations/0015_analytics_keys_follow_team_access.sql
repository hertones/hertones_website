CREATE OR REPLACE FUNCTION public.resolve_analytics_api_key(_key_hash text)
RETURNS text[]
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.analytics_api_keys SET last_used_at = now()
  WHERE key_hash = _key_hash
    AND revoked_at IS NULL
    AND public.has_role(created_by, 'admin'::public.app_role)
  RETURNING scopes;
$$;
REVOKE ALL ON FUNCTION public.resolve_analytics_api_key(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_analytics_api_key(text) TO service_role;

CREATE OR REPLACE FUNCTION public.withdraw_team_roles()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' OR NEW.email IS DISTINCT FROM OLD.email OR NEW.role IS DISTINCT FROM OLD.role THEN
    IF OLD.role = 'admin'::public.app_role THEN
      UPDATE public.analytics_api_keys k
      SET revoked_at = now()
      FROM auth.users u
      WHERE u.id = k.created_by AND lower(u.email) = OLD.email AND k.revoked_at IS NULL;
    END IF;
    DELETE FROM public.user_roles ur
    USING auth.users u
    WHERE u.id = ur.user_id AND lower(u.email) = OLD.email AND ur.role = OLD.role;
  END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.withdraw_team_roles() FROM PUBLIC, anon, authenticated;