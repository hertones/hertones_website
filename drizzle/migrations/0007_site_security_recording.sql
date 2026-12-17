CREATE TABLE public.security_site_keys (
  token_hash text PRIMARY KEY,
  label text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.security_site_keys FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.security_site_keys TO service_role;
ALTER TABLE public.security_site_keys ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.record_site_security_signal(site_token text, signal_kind text, signal_environment text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF signal_kind IS NULL OR signal_kind NOT IN ('sensitive_path_probe', 'access_denied', 'server_error')
     OR signal_environment IS NULL OR signal_environment NOT IN ('published', 'preview') THEN
    RAISE EXCEPTION 'Invalid security signal' USING ERRCODE = '22023';
  END IF;
  IF site_token IS NULL OR length(site_token) < 32 OR length(site_token) > 512 OR NOT EXISTS (
    SELECT 1 FROM public.security_site_keys
    WHERE token_hash = encode(sha256(convert_to(site_token, 'UTF8')), 'hex')
  ) THEN
    RAISE EXCEPTION 'Site key not accepted' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.security_counters(day, environment, kind)
  VALUES ((now() AT TIME ZONE 'UTC')::date, signal_environment, signal_kind)
  ON CONFLICT (day, environment, kind)
  DO UPDATE SET count = least(public.security_counters.count + 1, 1000000), last_seen_at = now();
END $$;
REVOKE ALL ON FUNCTION public.record_site_security_signal(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_site_security_signal(text, text, text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.prepare_security_review(review_environment text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF review_environment IS NULL OR review_environment NOT IN ('published', 'preview') THEN
    RAISE EXCEPTION 'Invalid environment' USING ERRCODE = '22023';
  END IF;
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;
  PERFORM public.snapshot_security_day(((now() AT TIME ZONE 'UTC')::date - 1), review_environment);
END $$;
REVOKE ALL ON FUNCTION public.prepare_security_review(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.prepare_security_review(text) TO authenticated, service_role;