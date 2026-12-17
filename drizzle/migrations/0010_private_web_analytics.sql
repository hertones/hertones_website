CREATE TABLE public.analytics_visitors (
  id uuid PRIMARY KEY,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  country text NOT NULL DEFAULT 'Unknown',
  region text NOT NULL DEFAULT 'Unknown',
  device_type text NOT NULL DEFAULT 'Unknown',
  browser text NOT NULL DEFAULT 'Unknown',
  os text NOT NULL DEFAULT 'Unknown'
);
GRANT SELECT ON public.analytics_visitors TO authenticated;
GRANT ALL ON public.analytics_visitors TO service_role;
ALTER TABLE public.analytics_visitors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read analytics visitors" ON public.analytics_visitors FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX analytics_visitors_last_seen_idx ON public.analytics_visitors (last_seen_at desc);

CREATE TABLE public.analytics_sessions (
  id uuid PRIMARY KEY,
  visitor_id uuid NOT NULL REFERENCES public.analytics_visitors(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  page_views integer NOT NULL DEFAULT 0,
  entry_path text NOT NULL DEFAULT '/',
  referrer text NOT NULL DEFAULT '',
  utm_source text NOT NULL DEFAULT '',
  utm_medium text NOT NULL DEFAULT '',
  utm_campaign text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT 'Unknown',
  region text NOT NULL DEFAULT 'Unknown',
  device_type text NOT NULL DEFAULT 'Unknown',
  browser text NOT NULL DEFAULT 'Unknown',
  os text NOT NULL DEFAULT 'Unknown',
  is_returning boolean NOT NULL DEFAULT false
);
GRANT SELECT ON public.analytics_sessions TO authenticated;
GRANT ALL ON public.analytics_sessions TO service_role;
ALTER TABLE public.analytics_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read analytics sessions" ON public.analytics_sessions FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX analytics_sessions_visitor_idx ON public.analytics_sessions (visitor_id, started_at desc);
CREATE INDEX analytics_sessions_started_idx ON public.analytics_sessions (started_at desc);
CREATE INDEX analytics_sessions_last_seen_idx ON public.analytics_sessions (last_seen_at desc);

CREATE TABLE public.analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  event_name text NOT NULL CHECK (event_name IN ('page_view','session_start','product_view','tone_selected','cut_selected','add_to_cart','checkout_started','purchase','email_signup','outbound_click')),
  visitor_id uuid NOT NULL REFERENCES public.analytics_visitors(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.analytics_sessions(id) ON DELETE CASCADE,
  page_path text NOT NULL,
  referrer text NOT NULL DEFAULT '',
  utm_source text NOT NULL DEFAULT '',
  utm_medium text NOT NULL DEFAULT '',
  utm_campaign text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT 'Unknown',
  region text NOT NULL DEFAULT 'Unknown',
  device_type text NOT NULL DEFAULT 'Unknown',
  browser text NOT NULL DEFAULT 'Unknown',
  os text NOT NULL DEFAULT 'Unknown',
  properties jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.analytics_events TO authenticated;
GRANT ALL ON public.analytics_events TO service_role;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read analytics events" ON public.analytics_events FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX analytics_events_time_idx ON public.analytics_events (occurred_at desc, id desc);
CREATE INDEX analytics_events_name_time_idx ON public.analytics_events (event_name, occurred_at desc);
CREATE INDEX analytics_events_visitor_time_idx ON public.analytics_events (visitor_id, occurred_at desc);
CREATE INDEX analytics_events_session_idx ON public.analytics_events (session_id, occurred_at desc);
CREATE INDEX analytics_events_path_time_idx ON public.analytics_events (page_path, occurred_at desc);
CREATE INDEX analytics_events_tone_idx ON public.analytics_events ((properties->>'tone'), occurred_at desc) WHERE properties ? 'tone';
CREATE INDEX analytics_events_cut_idx ON public.analytics_events ((properties->>'cut'), occurred_at desc) WHERE properties ? 'cut';

CREATE TABLE public.analytics_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  retention_months integer NOT NULL DEFAULT 25 CHECK (retention_months BETWEEN 1 AND 120),
  retention_checked_at timestamptz NOT NULL DEFAULT now(),
  webhook_url text,
  webhook_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.analytics_settings TO authenticated;
GRANT ALL ON public.analytics_settings TO service_role;
ALTER TABLE public.analytics_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read analytics settings" ON public.analytics_settings FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins update analytics settings" ON public.analytics_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.analytics_settings (retention_months) VALUES (25);

CREATE TABLE public.analytics_webhook_secrets (
  settings_id integer PRIMARY KEY REFERENCES public.analytics_settings(id) ON DELETE CASCADE,
  secret text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.analytics_webhook_secrets TO service_role;
ALTER TABLE public.analytics_webhook_secrets ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.analytics_api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  prefix text NOT NULL,
  key_hash text NOT NULL UNIQUE,
  scopes text[] NOT NULL,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  rotated_at timestamptz,
  revoked_at timestamptz
);
GRANT SELECT, INSERT, UPDATE ON public.analytics_api_keys TO authenticated;
GRANT ALL ON public.analytics_api_keys TO service_role;
ALTER TABLE public.analytics_api_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read analytics api keys" ON public.analytics_api_keys FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins create analytics api keys" ON public.analytics_api_keys FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')) AND created_by = (select auth.uid()));
CREATE POLICY "Admins update analytics api keys" ON public.analytics_api_keys FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX analytics_api_keys_created_by_idx ON public.analytics_api_keys (created_by, created_at desc);

CREATE FUNCTION public.collect_analytics_event(_event jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_visitor_id uuid := (_event->>'visitorId')::uuid;
  v_session_id uuid := (_event->>'sessionId')::uuid;
  v_event_name text := _event->>'eventName';
  v_page_path text := _event->>'pagePath';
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

  INSERT INTO public.analytics_visitors (id, country, region, device_type, browser, os)
  VALUES (v_visitor_id, _event->>'country', _event->>'region', _event->>'deviceType', _event->>'browser', _event->>'os')
  ON CONFLICT (id) DO UPDATE SET last_seen_at = now(), country = EXCLUDED.country, region = EXCLUDED.region,
    device_type = EXCLUDED.device_type, browser = EXCLUDED.browser, os = EXCLUDED.os;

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
    page_views = public.analytics_sessions.page_views + CASE WHEN v_event_name = 'page_view' THEN 1 ELSE 0 END;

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
REVOKE ALL ON FUNCTION public.collect_analytics_event(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.collect_analytics_event(jsonb) TO service_role;

CREATE FUNCTION public.analytics_summary(_start timestamptz, _end timestamptz) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
WITH active_visitors AS (
  SELECT DISTINCT e.visitor_id, v.first_seen_at
  FROM public.analytics_events e JOIN public.analytics_visitors v ON v.id = e.visitor_id
  WHERE e.occurred_at >= _start AND e.occurred_at < _end
), event_stats AS (
  SELECT count(*) FILTER (WHERE event_name = 'page_view') AS page_views
  FROM public.analytics_events WHERE occurred_at >= _start AND occurred_at < _end
), session_stats AS (
  SELECT count(*) AS sessions,
    coalesce(avg(least(1800, greatest(0, extract(epoch FROM (last_seen_at - started_at))))), 0) AS average_duration,
    count(*) FILTER (WHERE page_views <= 1) AS bounced
  FROM public.analytics_sessions WHERE started_at >= _start AND started_at < _end
), purchase_stats AS (
  SELECT count(DISTINCT session_id) AS purchasing_sessions
  FROM public.analytics_events WHERE occurred_at >= _start AND occurred_at < _end AND event_name = 'purchase'
)
SELECT jsonb_build_object(
  'visitors', (SELECT count(*) FROM active_visitors),
  'new_visitors', (SELECT count(*) FROM active_visitors WHERE first_seen_at >= _start AND first_seen_at < _end),
  'returning_visitors', (SELECT count(*) FROM active_visitors WHERE first_seen_at < _start),
  'sessions', (SELECT sessions FROM session_stats),
  'page_views', (SELECT page_views FROM event_stats),
  'average_session_seconds', round((SELECT average_duration FROM session_stats)::numeric, 1),
  'bounce_rate', CASE WHEN (SELECT sessions FROM session_stats) > 0 THEN round(100.0 * (SELECT bounced FROM session_stats) / (SELECT sessions FROM session_stats), 1) ELSE 0 END,
  'conversion_rate', CASE WHEN (SELECT sessions FROM session_stats) > 0 THEN round(100.0 * (SELECT purchasing_sessions FROM purchase_stats) / (SELECT sessions FROM session_stats), 1) ELSE 0 END
);
$$;
REVOKE ALL ON FUNCTION public.analytics_summary(timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.analytics_summary(timestamptz, timestamptz) TO authenticated, service_role;

CREATE FUNCTION public.analytics_realtime() RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
WITH active AS (
  SELECT DISTINCT ON (visitor_id) visitor_id, page_path
  FROM public.analytics_events WHERE occurred_at >= now() - interval '30 minutes'
  ORDER BY visitor_id, occurred_at DESC
), pages AS (
  SELECT page_path, count(*) AS visitors FROM active GROUP BY page_path ORDER BY count(*) DESC, page_path LIMIT 20
)
SELECT jsonb_build_object(
  'active_visitors', (SELECT count(*) FROM active),
  'pages', coalesce((SELECT jsonb_agg(jsonb_build_object('page_path', page_path, 'visitors', visitors) ORDER BY visitors DESC, page_path) FROM pages), '[]'::jsonb),
  'generated_at', now()
);
$$;
REVOKE ALL ON FUNCTION public.analytics_realtime() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.analytics_realtime() TO authenticated, service_role;

CREATE FUNCTION public.analytics_dashboard(_start timestamptz, _end timestamptz, _previous_start timestamptz, _previous_end timestamptz) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
WITH page_events AS (
  SELECT * FROM public.analytics_events WHERE occurred_at >= _start AND occurred_at < _end AND event_name = 'page_view'
), pages AS (
  SELECT page_path, count(*) AS page_views, count(DISTINCT visitor_id) AS visitors
  FROM page_events GROUP BY page_path ORDER BY page_views DESC, page_path LIMIT 30
), classified AS (
  SELECT *, CASE
    WHEN lower(utm_medium) IN ('cpc','ppc','paid','paid_social','display') THEN 'paid'
    WHEN lower(utm_medium) = 'email' OR lower(utm_source) IN ('email','newsletter','brevo') THEN 'email'
    WHEN referrer = '' THEN 'direct'
    WHEN referrer ~* '(google|bing|duckduckgo|yahoo|ecosia)\.' THEN 'organic'
    WHEN referrer ~* '(facebook|instagram|tiktok|linkedin|pinterest|twitter|x\.com|youtube)\.' THEN 'social'
    ELSE 'referral' END AS channel,
    coalesce(nullif(utm_source, ''), nullif(substring(referrer FROM 'https?://([^/]+)'), ''), 'direct') AS source
  FROM page_events
), sources AS (
  SELECT channel, source, count(*) AS page_views, count(DISTINCT visitor_id) AS visitors, count(DISTINCT session_id) AS sessions
  FROM classified GROUP BY channel, source ORDER BY visitors DESC, page_views DESC LIMIT 40
), campaigns AS (
  SELECT utm_source, utm_medium, utm_campaign, count(*) AS events, count(DISTINCT visitor_id) AS visitors, count(DISTINCT session_id) AS sessions
  FROM public.analytics_events WHERE occurred_at >= _start AND occurred_at < _end AND utm_campaign <> ''
  GROUP BY utm_source, utm_medium, utm_campaign ORDER BY visitors DESC, events DESC LIMIT 30
), geo AS (
  SELECT country, region, count(DISTINCT visitor_id) AS visitors, count(DISTINCT session_id) AS sessions
  FROM public.analytics_events WHERE occurred_at >= _start AND occurred_at < _end
  GROUP BY country, region ORDER BY visitors DESC, sessions DESC LIMIT 40
), devices AS (
  SELECT device_type, browser, os, count(DISTINCT visitor_id) AS visitors, count(DISTINCT session_id) AS sessions, count(*) FILTER (WHERE event_name = 'page_view') AS page_views
  FROM public.analytics_events WHERE occurred_at >= _start AND occurred_at < _end
  GROUP BY device_type, browser, os ORDER BY visitors DESC, sessions DESC LIMIT 40
), funnel AS (
  SELECT count(DISTINCT session_id) FILTER (WHERE event_name = 'product_view') AS product_views,
    count(DISTINCT session_id) FILTER (WHERE event_name = 'add_to_cart') AS add_to_cart,
    count(DISTINCT session_id) FILTER (WHERE event_name = 'checkout_started') AS checkout_started,
    count(DISTINCT session_id) FILTER (WHERE event_name = 'purchase') AS purchases
  FROM public.analytics_events WHERE occurred_at >= _start AND occurred_at < _end
), tones AS (
  SELECT properties->>'tone' AS tone, count(*) FILTER (WHERE event_name = 'product_view') AS product_views,
    count(*) FILTER (WHERE event_name = 'tone_selected') AS selections, count(DISTINCT visitor_id) AS visitors
  FROM public.analytics_events WHERE occurred_at >= _start AND occurred_at < _end AND properties ? 'tone'
  GROUP BY properties->>'tone' ORDER BY product_views DESC, selections DESC, tone LIMIT 20
), cuts AS (
  SELECT properties->>'cut' AS cut, count(*) FILTER (WHERE event_name = 'product_view') AS product_views,
    count(*) FILTER (WHERE event_name = 'cut_selected') AS selections, count(DISTINCT visitor_id) AS visitors
  FROM public.analytics_events WHERE occurred_at >= _start AND occurred_at < _end AND properties ? 'cut'
  GROUP BY properties->>'cut' ORDER BY product_views DESC, selections DESC, cut LIMIT 20
), tone_cuts AS (
  SELECT properties->>'tone' AS tone, properties->>'cut' AS cut, count(*) AS engagements, count(DISTINCT visitor_id) AS visitors
  FROM public.analytics_events WHERE occurred_at >= _start AND occurred_at < _end AND properties ? 'tone' AND properties ? 'cut'
    AND event_name IN ('product_view','tone_selected','cut_selected','add_to_cart')
  GROUP BY properties->>'tone', properties->>'cut' ORDER BY engagements DESC, tone, cut LIMIT 40
)
SELECT jsonb_build_object(
  'summary', public.analytics_summary(_start, _end),
  'previous_summary', public.analytics_summary(_previous_start, _previous_end),
  'realtime', public.analytics_realtime(),
  'pages', coalesce((SELECT jsonb_agg(to_jsonb(pages)) FROM pages), '[]'::jsonb),
  'sources', coalesce((SELECT jsonb_agg(to_jsonb(sources)) FROM sources), '[]'::jsonb),
  'campaigns', coalesce((SELECT jsonb_agg(to_jsonb(campaigns)) FROM campaigns), '[]'::jsonb),
  'geo', coalesce((SELECT jsonb_agg(to_jsonb(geo)) FROM geo), '[]'::jsonb),
  'devices', coalesce((SELECT jsonb_agg(to_jsonb(devices)) FROM devices), '[]'::jsonb),
  'funnel', (SELECT row_to_json(funnel) FROM funnel),
  'tones', coalesce((SELECT jsonb_agg(to_jsonb(tones)) FROM tones), '[]'::jsonb),
  'cuts', coalesce((SELECT jsonb_agg(to_jsonb(cuts)) FROM cuts), '[]'::jsonb),
  'tone_cuts', coalesce((SELECT jsonb_agg(to_jsonb(tone_cuts)) FROM tone_cuts), '[]'::jsonb)
);
$$;
REVOKE ALL ON FUNCTION public.analytics_dashboard(timestamptz, timestamptz, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.analytics_dashboard(timestamptz, timestamptz, timestamptz, timestamptz) TO authenticated, service_role;

CREATE FUNCTION public.analytics_event_page(_start timestamptz, _end timestamptz, _event_name text, _before_at timestamptz, _before_id uuid, _limit integer) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
WITH page AS (
  SELECT id, occurred_at, event_name, page_path, referrer, utm_source, utm_medium, utm_campaign,
    visitor_id, session_id, country, region, device_type, browser, os, properties
  FROM public.analytics_events
  WHERE occurred_at >= _start AND occurred_at < _end
    AND (_event_name = '' OR event_name = _event_name)
    AND (_before_at IS NULL OR occurred_at < _before_at OR (occurred_at = _before_at AND id < _before_id))
  ORDER BY occurred_at DESC, id DESC LIMIT least(100, greatest(1, _limit))
)
SELECT jsonb_build_object(
  'events', coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY occurred_at DESC, id DESC) FROM page), '[]'::jsonb),
  'next_cursor', (SELECT concat(occurred_at, '_', id) FROM page ORDER BY occurred_at DESC, id DESC LIMIT 1 OFFSET greatest(0, (SELECT count(*) FROM page) - 1))
);
$$;
REVOKE ALL ON FUNCTION public.analytics_event_page(timestamptz, timestamptz, text, timestamptz, uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.analytics_event_page(timestamptz, timestamptz, text, timestamptz, uuid, integer) TO service_role;

CREATE FUNCTION public.resolve_analytics_api_key(_key_hash text) RETURNS text[]
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.analytics_api_keys SET last_used_at = now()
  WHERE key_hash = _key_hash AND revoked_at IS NULL
  RETURNING scopes;
$$;
REVOKE ALL ON FUNCTION public.resolve_analytics_api_key(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_analytics_api_key(text) TO service_role;
