import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { analyticsApiRange, analyticsApiScopes, analyticsJson } from "@/lib/analyticsApi.server";

const REPORTS = ["pages", "sources", "geo", "devices", "funnel", "tones"] as const;
type ReportName = (typeof REPORTS)[number];

export const Route = createFileRoute("/api/v1/reports/$report")({
  server: { handlers: { GET: async ({ request, params }) => {
    const scopes = await analyticsApiScopes(request);
    if (!scopes) return analyticsJson({ error: "Valid API key required" }, 401);
    if (!scopes.includes("reports:read")) return analyticsJson({ error: "reports:read scope required" }, 403);
    if (!(REPORTS as readonly string[]).includes(params.report)) return analyticsJson({ error: "Unknown report" }, 404);
    const report = params.report as ReportName;
    const range = analyticsApiRange(new URL(request.url).searchParams);
    if (!range) return analyticsJson({ error: "Invalid date range" }, 400);
    const previousEnd = range.start;
    const previousStart = new Date(new Date(range.start).getTime() - (new Date(range.end).getTime() - new Date(range.start).getTime())).toISOString();
    const { data, error } = await supabaseAdmin.rpc("analytics_dashboard", {
      _start: range.start,
      _end: range.end,
      _previous_start: previousStart,
      _previous_end: previousEnd,
    });
    if (error || !data || typeof data !== "object") return analyticsJson({ error: "Analytics unavailable" }, 503);
    const dashboard = data as Record<string, unknown>;
    const reportData = report === "tones"
      ? { tones: dashboard["tones"], cuts: dashboard["cuts"], tone_by_cut: dashboard["tone_cuts"] }
      : dashboard[report];
    return analyticsJson({ data: reportData, meta: { report, ...range } });
  } } },
});
