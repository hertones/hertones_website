-- The sign-in limit has to work on sites that cannot hold a private service key
-- (the Cloudflare deployments), so the counting moves behind a function the site's
-- public key may call. The network key is worked out inside the database from the
-- caller's own address, so a stranger can only ever fill their own share and can
-- never pause someone else's sign-in.

CREATE TABLE IF NOT EXISTS public.protection_secrets (
  key text NOT NULL
);
GRANT ALL ON public.protection_secrets TO service_role;
ALTER TABLE public.protection_secrets ENABLE ROW LEVEL SECURITY;

INSERT INTO public.protection_secrets (key)
SELECT replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')
WHERE NOT EXISTS (SELECT 1 FROM public.protection_secrets);

CREATE OR REPLACE FUNCTION public.record_sign_in_attempt(_email text, _device_token text DEFAULT NULL)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  _secret text;
  _ip text;
  _headers json;
  _device_id text;
  _bucket text;
  _account text;
  _key text;
  _row public.sign_in_attempts%ROWTYPE;
  _now timestamptz := clock_timestamp();
BEGIN
  IF _email IS NULL OR length(_email) > 255 OR length(btrim(_email)) = 0 THEN
    RAISE EXCEPTION 'invalid email';
  END IF;

  SELECT key INTO _secret FROM public.protection_secrets LIMIT 1;
  IF _secret IS NULL THEN
    RAISE EXCEPTION 'protection unavailable';
  END IF;

  _headers := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  _ip := coalesce(_headers ->> 'cf-connecting-ip', 'unknown');

  _device_id := NULL;
  IF _device_token IS NOT NULL AND _device_token ~ '^[0-9a-f]{32}\.[0-9a-f]{64}$' THEN
    IF split_part(_device_token, '.', 2) =
       encode(hmac('known-device|' || lower(btrim(_email)) || '|' || split_part(_device_token, '.', 1), _secret, 'sha256'), 'hex')
    THEN
      _device_id := split_part(_device_token, '.', 1);
    END IF;
  END IF;

  IF _device_id IS NOT NULL THEN
    _bucket := encode(hmac('known-device-count|' || _device_id, _secret, 'sha256'), 'hex');
  ELSE
    _bucket := encode(hmac(_ip, _secret, 'sha256'), 'hex');
  END IF;

  _account := encode(sha256(convert_to(lower(btrim(_email)), 'UTF8')), 'hex');
  _key := encode(sha256(convert_to(_account || '|' || _bucket, 'UTF8')), 'hex');

  INSERT INTO public.sign_in_attempts (email_hash, account_hash, attempts, window_started_at)
  VALUES (_key, _account, 1, _now)
  ON CONFLICT (email_hash) DO NOTHING;
  IF FOUND THEN
    DELETE FROM public.sign_in_attempts
    WHERE window_started_at < _now - interval '1 day'
      AND (locked_until IS NULL OR locked_until < _now);
    RETURN 0;
  END IF;

  SELECT * INTO _row FROM public.sign_in_attempts WHERE email_hash = _key FOR UPDATE;
  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  IF _row.locked_until IS NOT NULL AND _row.locked_until > _now THEN
    RETURN ceil(extract(epoch FROM (_row.locked_until - _now)))::integer;
  END IF;

  IF _row.locked_until IS NOT NULL OR _row.window_started_at <= _now - interval '15 minutes' THEN
    UPDATE public.sign_in_attempts
    SET attempts = 1, window_started_at = _now, locked_until = NULL
    WHERE email_hash = _key;
    RETURN 0;
  END IF;

  UPDATE public.sign_in_attempts
  SET attempts = _row.attempts + 1,
      locked_until = CASE WHEN _row.attempts + 1 >= 5 THEN _now + interval '15 minutes' ELSE NULL END
  WHERE email_hash = _key;
  RETURN 0;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_sign_in_attempt(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.record_sign_in_attempt(text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.issue_known_device_token(_email text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  _secret text;
  _device_id text;
BEGIN
  IF _email IS NULL OR length(_email) > 255 OR length(btrim(_email)) = 0 THEN
    RAISE EXCEPTION 'invalid email';
  END IF;

  SELECT key INTO _secret FROM public.protection_secrets LIMIT 1;
  IF _secret IS NULL THEN
    RAISE EXCEPTION 'protection unavailable';
  END IF;

  _device_id := replace(gen_random_uuid()::text, '-', '');
  RETURN _device_id || '.' ||
         encode(hmac('known-device|' || lower(btrim(_email)) || '|' || _device_id, _secret, 'sha256'), 'hex');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.issue_known_device_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.issue_known_device_token(text) TO anon, authenticated;