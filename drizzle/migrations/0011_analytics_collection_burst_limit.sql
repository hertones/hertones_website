ALTER TABLE public.analytics_settings ADD COLUMN rate_limit_checked_at timestamptz NOT NULL DEFAULT now();

CREATE TABLE public.analytics_collection_limits (
  ip_hash text PRIMARY KEY,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  event_count integer NOT NULL DEFAULT 1
);
GRANT ALL ON public.analytics_collection_limits TO service_role;
ALTER TABLE public.analytics_collection_limits ENABLE ROW LEVEL SECURITY;
CREATE INDEX analytics_collection_limits_window_idx ON public.analytics_collection_limits (window_started_at);

CREATE FUNCTION public.consume_analytics_collection_slot(_ip_hash text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_count integer;
  v_checked timestamptz;
BEGIN
  SELECT rate_limit_checked_at INTO v_checked FROM public.analytics_settings WHERE id = 1;
  IF v_checked < now() - interval '1 hour' THEN
    UPDATE public.analytics_settings SET rate_limit_checked_at = now() WHERE id = 1;
    DELETE FROM public.analytics_collection_limits WHERE window_started_at < now() - interval '1 day';
  END IF;

  INSERT INTO public.analytics_collection_limits (ip_hash) VALUES (_ip_hash)
  ON CONFLICT (ip_hash) DO UPDATE SET
    event_count = CASE WHEN public.analytics_collection_limits.window_started_at >= now() - interval '1 minute'
      THEN public.analytics_collection_limits.event_count + 1 ELSE 1 END,
    window_started_at = CASE WHEN public.analytics_collection_limits.window_started_at >= now() - interval '1 minute'
      THEN public.analytics_collection_limits.window_started_at ELSE now() END
  RETURNING event_count INTO v_count;
  RETURN v_count <= 120;
END $$;
REVOKE ALL ON FUNCTION public.consume_analytics_collection_slot(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_analytics_collection_slot(text) TO service_role;
