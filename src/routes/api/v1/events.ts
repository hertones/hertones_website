import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { analyticsApiRange, analyticsApiScopes, analyticsEventName, analyticsJson } from "@/lib/analyticsApi.server";

function cursorParts(value: string | null) {
  if (!value) return { at: null, id: null };
  const split = value.lastIndexOf("_");
  const at = value.slice(0, split);
  const id = value.slice(split + 1);
  if (split < 1 || !Number.isFinite(Date.parse(at)) || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return { at: new Date(at).toISOString(), id };
}

export const Route = createFileRoute("/api/v1/events")({
  server: { handlers: { GET: async ({ request }) => {
    const scopes = await analyticsApiScopes(request);
    if (!scopes) return analyticsJson({ error: "Valid API key required" }, 401);
    if (!scopes.includes("events:read")) return analyticsJson({ error: "events:read scope required" }, 403);
    const params = new URL(request.url).searchParams;
    const range = analyticsApiRange(params);
    const eventName = analyticsEventName(params.get("event"));
    const cursor = cursorParts(params.get("cursor"));
    const requestedLimit = Number.parseInt(params.get("limit") ?? "50", 10);
    if (!range || eventName === null || !cursor) return analyticsJson({ error: "Invalid event filters" }, 400);
    const limit = Number.isFinite(requestedLimit) ? Math.min(100, Math.max(1, requestedLimit)) : 50;
    const { data, error } = await supabaseAdmin.rpc("analytics_event_page", {
      _start: range.start,
      _end: range.end,
      _event_name: eventName,
      _before_at: cursor.at as unknown as string,
      _before_id: cursor.id as unknown as string,
      _limit: limit,
    });
    if (error) return analyticsJson({ error: "Analytics unavailable" }, 503);
    return analyticsJson({ data, meta: { ...range, event: eventName || "all", limit } });
  } } },
});
