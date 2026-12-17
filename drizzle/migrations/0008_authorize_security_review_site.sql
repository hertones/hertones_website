CREATE OR REPLACE FUNCTION public.authorize_security_site(site_token text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT site_token IS NOT NULL
    AND length(site_token) BETWEEN 32 AND 512
    AND EXISTS (
      SELECT 1 FROM public.security_site_keys
      WHERE token_hash = encode(sha256(convert_to(site_token, 'UTF8')), 'hex')
    );
$$;

REVOKE ALL ON FUNCTION public.authorize_security_site(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.authorize_security_site(text) TO anon, authenticated, service_role;