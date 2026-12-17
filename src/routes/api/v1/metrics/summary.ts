import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { analyticsApiRange, analyticsApiScopes, analyticsJson } from "@/lib/analyticsApi.server";

export const Route = createFileRoute("/api/v1/metrics/summary")({
  server: { handlers: { GET: async ({ request }) => {
    const scopes = await analyticsApiScopes(request);
    if (!scopes) return analyticsJson({ error: "Valid API key required" }, 401);
    if (!scopes.includes("summary:read")) return analyticsJson({ error: "summary:read scope required" }, 403);
    const range = analyticsApiRange(new URL(request.url).searchParams);
    if (!range) return analyticsJson({ error: "Invalid date range" }, 400);
    const { data, error } = await supabaseAdmin.rpc("analytics_summary", { _start: range.start, _end: range.end });
    if (error) return analyticsJson({ error: "Analytics unavailable" }, 503);
    return analyticsJson({ data, meta: range });
  } } },
});
