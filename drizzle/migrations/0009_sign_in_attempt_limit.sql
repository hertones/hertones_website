CREATE TABLE public.sign_in_attempts (
  email_hash text PRIMARY KEY,
  attempts integer NOT NULL DEFAULT 1,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz
);
GRANT ALL ON public.sign_in_attempts TO service_role;
ALTER TABLE public.sign_in_attempts ENABLE ROW LEVEL SECURITY;
CREATE INDEX sign_in_attempts_window_idx ON public.sign_in_attempts (window_started_at);

-- Registers one sign-in attempt for an email. Returns 0 when the attempt may
-- proceed, otherwise the number of seconds until attempts are allowed again.
-- Rule: 5 attempts within 15 minutes starts a 15-minute pause.
CREATE FUNCTION public.register_sign_in_attempt(_email text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _key text;
  _row public.sign_in_attempts%ROWTYPE;
  _now timestamptz := clock_timestamp();
BEGIN
  IF _email IS NULL OR length(_email) > 255 OR length(btrim(_email)) = 0 THEN
    RAISE EXCEPTION 'invalid email';
  END IF;
  _key := encode(sha256(convert_to(lower(btrim(_email)), 'UTF8')), 'hex');

  INSERT INTO public.sign_in_attempts (email_hash, attempts, window_started_at)
  VALUES (_key, 1, _now)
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

-- Clears the count for the signed-in person's own email only.
CREATE FUNCTION public.clear_sign_in_attempts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _email text := lower(btrim(coalesce(auth.jwt() ->> 'email', '')));
BEGIN
  IF _email = '' THEN
    RETURN;
  END IF;
  DELETE FROM public.sign_in_attempts
  WHERE email_hash = encode(sha256(convert_to(_email, 'UTF8')), 'hex');
END;
$$;

REVOKE EXECUTE ON FUNCTION public.register_sign_in_attempt(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_sign_in_attempt(text) TO anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.clear_sign_in_attempts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clear_sign_in_attempts() TO authenticated, service_role;