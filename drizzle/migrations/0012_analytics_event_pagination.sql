CREATE OR REPLACE FUNCTION public.analytics_event_page(_start timestamptz, _end timestamptz, _event_name text, _before_at timestamptz, _before_id uuid, _limit integer) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
WITH matched AS (
  SELECT id, occurred_at, event_name, page_path, referrer, utm_source, utm_medium, utm_campaign,
    visitor_id, session_id, country, region, device_type, browser, os, properties
  FROM public.analytics_events
  WHERE occurred_at >= _start AND occurred_at < _end
    AND (_event_name = '' OR event_name = _event_name)
    AND (_before_at IS NULL OR occurred_at < _before_at OR (occurred_at = _before_at AND id < _before_id))
  ORDER BY occurred_at DESC, id DESC LIMIT least(100, greatest(1, _limit)) + 1
), visible AS (
  SELECT * FROM matched ORDER BY occurred_at DESC, id DESC LIMIT least(100, greatest(1, _limit))
)
SELECT jsonb_build_object(
  'events', coalesce((SELECT jsonb_agg(to_jsonb(visible) ORDER BY occurred_at DESC, id DESC) FROM visible), '[]'::jsonb),
  'next_cursor', CASE WHEN (SELECT count(*) FROM matched) > least(100, greatest(1, _limit)) THEN
    (SELECT concat(to_char(occurred_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), '_', id) FROM visible ORDER BY occurred_at DESC, id DESC LIMIT 1)
    ELSE NULL END
);
$$;
