CREATE TABLE public.team_access (email text PRIMARY KEY, role public.app_role NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT ON public.team_access TO authenticated;
GRANT ALL ON public.team_access TO service_role;
ALTER TABLE public.team_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view approved team emails" ON public.team_access FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins approve team emails" ON public.team_access FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.team_access(email,role) VALUES ('ashia@hertones.com','admin');

CREATE FUNCTION public.claim_team_access() RETURNS SETOF public.app_role LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE approved_role public.app_role; account_email text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 SELECT lower(email) INTO account_email FROM auth.users WHERE id=auth.uid() AND email_confirmed_at IS NOT NULL;
 SELECT role INTO approved_role FROM public.team_access WHERE email=account_email;
 IF approved_role IS NOT NULL THEN
 INSERT INTO public.user_roles(user_id,role) VALUES (auth.uid(),approved_role) ON CONFLICT(user_id,role) DO NOTHING;
 END IF;
 RETURN QUERY SELECT role FROM public.user_roles WHERE user_id=auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.claim_team_access() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.claim_team_access() TO authenticated;

CREATE TABLE public.security_counters (day date NOT NULL, environment text NOT NULL CHECK(environment IN ('preview','published')), kind text NOT NULL CHECK(kind IN ('sensitive_path_probe','access_denied','server_error')), count integer NOT NULL DEFAULT 1 CHECK(count>0), last_seen_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(day,environment,kind));
GRANT SELECT ON public.security_counters TO authenticated;
GRANT ALL ON public.security_counters TO service_role;
ALTER TABLE public.security_counters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view security counters" ON public.security_counters FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.security_reviews (day date NOT NULL, environment text NOT NULL CHECK(environment IN ('preview','published')), counts jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now(), ai_state text NOT NULL DEFAULT 'not_requested' CHECK(ai_state IN ('not_requested','running','complete','failed')), ai_text text, PRIMARY KEY(day,environment));
GRANT SELECT ON public.security_reviews TO authenticated;
GRANT ALL ON public.security_reviews TO service_role;
ALTER TABLE public.security_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view security reviews" ON public.security_reviews FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE FUNCTION public.record_security_signal(signal_kind text, signal_environment text) RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path=public AS $$
 INSERT INTO public.security_counters(day,environment,kind) VALUES ((now() AT TIME ZONE 'UTC')::date,signal_environment,signal_kind)
 ON CONFLICT(day,environment,kind) DO UPDATE SET count=least(public.security_counters.count+1,1000000),last_seen_at=now();
$$;
REVOKE ALL ON FUNCTION public.record_security_signal(text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_security_signal(text,text) TO service_role;

CREATE FUNCTION public.snapshot_security_day(review_day date, review_environment text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
BEGIN
 INSERT INTO public.security_reviews(day,environment,counts)
 SELECT review_day,review_environment,coalesce(jsonb_object_agg(kind,count),'{}'::jsonb) FROM public.security_counters WHERE day=review_day AND environment=review_environment
 ON CONFLICT(day,environment) DO NOTHING;
 DELETE FROM public.security_counters WHERE day < (now() AT TIME ZONE 'UTC')::date - 30;
 DELETE FROM public.security_reviews WHERE day < (now() AT TIME ZONE 'UTC')::date - 90;
END $$;
REVOKE ALL ON FUNCTION public.snapshot_security_day(date,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.snapshot_security_day(date,text) TO service_role;