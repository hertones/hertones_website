-- Sign-in attempts: count per email and network, service role only.
ALTER TABLE public.sign_in_attempts ADD COLUMN account_hash text;
CREATE INDEX sign_in_attempts_account_idx ON public.sign_in_attempts (account_hash);
COMMENT ON COLUMN public.sign_in_attempts.email_hash IS 'Hash of the email together with the keyed network hash; account_hash holds the email-only hash.';

CREATE FUNCTION public.count_sign_in_attempt(_email text, _network_hash text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _account text;
  _key text;
  _row public.sign_in_attempts%ROWTYPE;
  _now timestamptz := clock_timestamp();
BEGIN
  IF _email IS NULL OR length(_email) > 255 OR length(btrim(_email)) = 0 THEN
    RAISE EXCEPTION 'invalid email';
  END IF;
  IF _network_hash IS NULL OR _network_hash !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'invalid network';
  END IF;
  _account := encode(sha256(convert_to(lower(btrim(_email)), 'UTF8')), 'hex');
  _key := encode(sha256(convert_to(_account || '|' || _network_hash, 'UTF8')), 'hex');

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
REVOKE EXECUTE ON FUNCTION public.count_sign_in_attempt(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.count_sign_in_attempt(text, text) TO service_role;

-- The old public counter no longer writes anything. It stays callable only so
-- an already-deployed site keeps signing in until its next deploy.
CREATE OR REPLACE FUNCTION public.register_sign_in_attempt(_email text)
RETURNS integer
LANGUAGE sql
STABLE
SET search_path = public
AS $$ SELECT 0 $$;
COMMENT ON FUNCTION public.register_sign_in_attempt(text) IS 'DEPRECATED: replaced by count_sign_in_attempt; does nothing.';

CREATE OR REPLACE FUNCTION public.clear_sign_in_attempts()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _email text := lower(btrim(coalesce(auth.jwt() ->> 'email', '')));
  _account text;
BEGIN
  IF _email = '' THEN
    RETURN;
  END IF;
  _account := encode(sha256(convert_to(_email, 'UTF8')), 'hex');
  DELETE FROM public.sign_in_attempts
  WHERE account_hash = _account OR email_hash = _account;
END;
$$;

-- Analytics: a visitor row can only be continued by the browser that created it.
CREATE TABLE public.analytics_visitor_keys (
  visitor_id uuid PRIMARY KEY REFERENCES public.analytics_visitors(id) ON DELETE CASCADE,
  key_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.analytics_visitor_keys TO service_role;
ALTER TABLE public.analytics_visitor_keys ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.collect_analytics_event(_event jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_visitor_id uuid := (_event->>'visitorId')::uuid;
  v_session_id uuid := (_event->>'sessionId')::uuid;
  v_event_name text := _event->>'eventName';
  v_page_path text := _event->>'pagePath';
  v_key text := _event->>'visitorKey';
  v_key_hash text;
  v_cutoff timestamptz;
  v_retention_months integer;
  v_retention_checked timestamptz;
BEGIN
  IF v_event_name NOT IN ('page_view','session_start','product_view','tone_selected','cut_selected','add_to_cart','checkout_started','purchase','email_signup','outbound_click') THEN
    RAISE EXCEPTION 'Unsupported analytics event';
  END IF;
  IF v_page_path !~ '^/' OR v_page_path ~ '^/(portal|auth|admin|reset-password)(/|$)' THEN
    RAISE EXCEPTION 'This page is excluded from analytics';
  END IF;
  IF concat_ws(' ', _event->>'referrer', _event->>'utmSource', _event->>'utmMedium', _event->>'utmCampaign', _event->'properties'::text) ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}' THEN
    RAISE EXCEPTION 'Contact details are not accepted in analytics';
  END IF;
  IF v_key IS NULL OR length(v_key) < 32 OR length(v_key) > 100 THEN
    RAISE EXCEPTION 'Visitor key required';
  END IF;
  v_key_hash := encode(sha256(convert_to(v_key, 'UTF8')), 'hex');

  INSERT INTO public.analytics_visitors (id, country, region, device_type, browser, os)
  VALUES (v_visitor_id, _event->>'country', _event->>'region', _event->>'deviceType', _event->>'browser', _event->>'os')
  ON CONFLICT (id) DO NOTHING;

  -- The first browser to present a key owns the visitor; nobody else can continue it.
  INSERT INTO public.analytics_visitor_keys (visitor_id, key_hash)
  VALUES (v_visitor_id, v_key_hash)
  ON CONFLICT (visitor_id) DO NOTHING;
  PERFORM 1 FROM public.analytics_visitor_keys WHERE visitor_id = v_visitor_id AND key_hash = v_key_hash;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Visitor not recognised';
  END IF;

  UPDATE public.analytics_visitors
  SET last_seen_at = now(), country = _event->>'country', region = _event->>'region',
      device_type = _event->>'deviceType', browser = _event->>'browser', os = _event->>'os'
  WHERE id = v_visitor_id;

  INSERT INTO public.analytics_sessions (
    id, visitor_id, entry_path, referrer, utm_source, utm_medium, utm_campaign,
    country, region, device_type, browser, os, is_returning
  ) VALUES (
    v_session_id, v_visitor_id, v_page_path, _event->>'referrer', _event->>'utmSource', _event->>'utmMedium', _event->>'utmCampaign',
    _event->>'country', _event->>'region', _event->>'deviceType', _event->>'browser', _event->>'os',
    EXISTS (SELECT 1 FROM public.analytics_visitors WHERE id = v_visitor_id AND first_seen_at < now() - interval '1 minute')
  )
  ON CONFLICT (id) DO UPDATE SET
    last_seen_at = now(),
    page_views = public.analytics_sessions.page_views + CASE WHEN v_event_name = 'page_view' THEN 1 ELSE 0 END
  WHERE public.analytics_sessions.visitor_id = v_visitor_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session not recognised';
  END IF;

  INSERT INTO public.analytics_events (
    event_name, visitor_id, session_id, page_path, referrer, utm_source, utm_medium, utm_campaign,
    country, region, device_type, browser, os, properties
  ) VALUES (
    v_event_name, v_visitor_id, v_session_id, v_page_path, _event->>'referrer', _event->>'utmSource', _event->>'utmMedium', _event->>'utmCampaign',
    _event->>'country', _event->>'region', _event->>'deviceType', _event->>'browser', _event->>'os', coalesce(_event->'properties', '{}'::jsonb)
  );

  SELECT retention_months, retention_checked_at INTO v_retention_months, v_retention_checked FROM public.analytics_settings WHERE id = 1;
  IF v_retention_checked < now() - interval '1 day' THEN
    v_cutoff := now() - make_interval(months => v_retention_months);
    UPDATE public.analytics_settings SET retention_checked_at = now() WHERE id = 1;
    DELETE FROM public.analytics_events WHERE occurred_at < v_cutoff;
    DELETE FROM public.analytics_sessions WHERE last_seen_at < v_cutoff;
    DELETE FROM public.analytics_visitors WHERE last_seen_at < v_cutoff;
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.collect_analytics_event(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.collect_analytics_event(jsonb) TO service_role;