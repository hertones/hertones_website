import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { analyticsApiScopes, analyticsJson } from "@/lib/analyticsApi.server";

export const Route = createFileRoute("/api/v1/metrics/realtime")({
  server: { handlers: { GET: async ({ request }) => {
    const scopes = await analyticsApiScopes(request);
    if (!scopes) return analyticsJson({ error: "Valid API key required" }, 401);
    if (!scopes.includes("realtime:read")) return analyticsJson({ error: "realtime:read scope required" }, 403);
    const { data, error } = await supabaseAdmin.rpc("analytics_realtime");
    if (error) return analyticsJson({ error: "Analytics unavailable" }, 503);
    return analyticsJson({ data });
  } } },
});
