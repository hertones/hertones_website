CREATE TABLE public.security_test_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ran_at timestamptz NOT NULL DEFAULT now(),
  target text NOT NULL,
  passed integer NOT NULL DEFAULT 0,
  failed integer NOT NULL DEFAULT 0,
  unclear integer NOT NULL DEFAULT 0,
  results jsonb NOT NULL DEFAULT '[]'::jsonb
);
CREATE INDEX security_test_runs_ran_at_idx ON public.security_test_runs (ran_at DESC);
GRANT SELECT ON public.security_test_runs TO authenticated;
GRANT ALL ON public.security_test_runs TO service_role;
ALTER TABLE public.security_test_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view security test runs" ON public.security_test_runs
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));