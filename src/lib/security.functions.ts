import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireTeamAdmin } from "./team.functions";
import { securityCounts, securityReview } from "./securityWorker";

const environmentSchema = z.object({ environment: z.enum(["published", "preview"]) });

export const getSecurityDashboard = createServerFn({ method: "GET" })
  .middleware([requireTeamAdmin])
  .inputValidator(environmentSchema)
  .handler(async ({ context, data }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const today = new Date().toISOString().slice(0, 10);
    const [counters, reviews] = await Promise.all([
      context.supabase.from("security_counters").select("kind, count, last_seen_at").eq("environment", data.environment).eq("day", today).limit(3),
      context.supabase.from("security_reviews").select("day, counts, created_at, ai_state, ai_text").eq("environment", data.environment).order("day", { ascending: false }).limit(7),
    ]);
    if (counters.error || reviews.error) throw new Error("Security monitoring is unavailable; this is not an all-clear");
    return { today, current: securityReview(securityCounts(counters.data ?? [])), reviews: reviews.data ?? [] };
  });

export const runDailySecurityReview = createServerFn({ method: "POST" })
  .middleware([requireTeamAdmin])
  .inputValidator(environmentSchema)
  .handler(async ({ context, data }) => {
    // Runs as the signed-in administrator, so it works on every host without the private database key.
    const { error } = await context.supabase.rpc("prepare_security_review", { review_environment: data.environment });
    if (error) { console.error(`[security-worker] review preparation failed [${error.code}]`); throw new Error("Daily review unavailable"); }
    return { ok: true };
  });

export const explainSecurityReview = createServerFn({ method: "POST" })
  .middleware([requireTeamAdmin])
  .inputValidator(environmentSchema.extend({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
  .handler(async ({ data }) => {
    // The administrator check always happens here, including on the Cloudflare-hosted site.
    const { explainSecurityReviewForHost } = await import("./security-explanation.server");
    return explainSecurityReviewForHost(data, process.env);
  });