import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { ANALYTICS_EVENT_NAMES, describeUserAgent, isAnalyticsExcludedPath, isBrowserReportableEvent, isKnownBot } from "@/lib/analytics";
import { analyticsIpHash, analyticsJson, analyticsLocation, deliverAnalyticsWebhook, hertonesOriginAllowed, signupReceiptValid } from "@/lib/analyticsApi.server";

const collectionSchema = z.object({
  eventName: z.enum(ANALYTICS_EVENT_NAMES),
  visitorId: z.string().uuid(),
  visitorKey: z.string().min(32).max(100).regex(/^[A-Za-z0-9-]+$/),
  receipt: z.string().max(100).optional(),
  sessionId: z.string().uuid(),
  pagePath: z.string().max(500).regex(/^\//),
  referrer: z.string().max(1000),
  utmSource: z.string().max(200),
  utmMedium: z.string().max(200),
  utmCampaign: z.string().max(200),
  properties: z.object({
    tone: z.string().max(60).optional(),
    cut: z.string().max(60).optional(),
    product: z.string().max(160).optional(),
    target: z.string().max(255).optional(),
  }).strict(),
}).strict();

const MAX_BODY_BYTES = 8192;

export const Route = createFileRoute("/api/collect")({
  server: { handlers: {
    POST: async ({ request }) => {
      if (!hertonesOriginAllowed(request.headers.get("origin") ?? "")) {
        return analyticsJson({ error: "Origin not allowed" }, 403);
      }
      const declaredLength = Number(request.headers.get("content-length") ?? 0);
      if (declaredLength > MAX_BODY_BYTES) return analyticsJson({ error: "Payload too large" }, 413);
      if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
        return analyticsJson({ error: "JSON required" }, 415);
      }

      if (request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1") {
        return analyticsJson({ ok: true }, 202);
      }
      const userAgent = (request.headers.get("user-agent") ?? "").slice(0, 500);
      if (isKnownBot(userAgent)) return analyticsJson({ ok: true }, 202);

      let input: z.infer<typeof collectionSchema>;
      try {
        const raw = await request.text();
        if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return analyticsJson({ error: "Payload too large" }, 413);
        input = collectionSchema.parse(JSON.parse(raw));
      } catch {
        return analyticsJson({ error: "Invalid analytics event" }, 400);
      }
      if (isAnalyticsExcludedPath(input.pagePath)) return analyticsJson({ error: "This page is excluded" }, 400);
      if (!isBrowserReportableEvent(input.eventName)) return analyticsJson({ error: "Invalid analytics event" }, 400);
      // A signup is only counted, and only notifies the webhook, with the
      // receipt a completed signup hands out.
      if (input.eventName === "email_signup" && !signupReceiptValid(input.receipt)) {
        return analyticsJson({ error: "Invalid analytics event" }, 400);
      }

      const { data: allowed, error: limitError } = await supabaseAdmin.rpc("consume_analytics_collection_slot", {
        _ip_hash: analyticsIpHash(request),
      });
      if (limitError) {
        console.error(`[analytics] collection limit failed [${limitError.code}]`);
        return analyticsJson({ error: "Collection unavailable" }, 503);
      }
      if (allowed !== true) return analyticsJson({ error: "Too many events" }, 429);

      const location = analyticsLocation(request);
      const agent = describeUserAgent(userAgent);
      const { receipt: _receipt, ...accepted } = input;
      const event = { ...accepted, ...location, ...agent };
      const { error } = await supabaseAdmin.rpc("collect_analytics_event", { _event: event });
      if (error) {
        console.error(`[analytics] event write failed [${error.code}]`);
        return analyticsJson({ error: error.code === "P0001" ? "Invalid analytics event" : "Collection unavailable" }, error.code === "P0001" ? 400 : 503);
      }

      if (input.eventName === "email_signup") {
        await deliverAnalyticsWebhook(input.eventName, input);
      }
      return analyticsJson({ ok: true }, 202);
    },
  } },
});
