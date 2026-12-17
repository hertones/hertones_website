import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireTeamAdmin } from "./team.functions";
import { ANALYTICS_SCOPES, validAnalyticsWebhookUrl, type AnalyticsDashboardData, type AnalyticsRealtime } from "./analytics";

const rangeSchema = z.object({
  start: z.string().datetime(),
  end: z.string().datetime(),
  previousStart: z.string().datetime(),
  previousEnd: z.string().datetime(),
});

export const getAnalyticsAccess = createServerFn({ method: "GET" })
  .middleware([requireTeamAdmin])
  .handler(() => ({ ok: true as const }));

export const getAnalyticsDashboard = createServerFn({ method: "GET" })
  .middleware([requireTeamAdmin])
  .inputValidator(rangeSchema)
  .handler(async ({ context, data }) => {
    const { data: dashboard, error } = await context.supabase.rpc("analytics_dashboard", {
      _start: data.start,
      _end: data.end,
      _previous_start: data.previousStart,
      _previous_end: data.previousEnd,
    });
    if (error) {
      console.error(`[analytics] dashboard read failed [${error.code}]`);
      throw new Error("Could not load analytics");
    }
    return dashboard as unknown as AnalyticsDashboardData;
  });

export const getAnalyticsRealtime = createServerFn({ method: "GET" })
  .middleware([requireTeamAdmin])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("analytics_realtime");
    if (error) throw new Error("Could not load live analytics");
    return data as unknown as AnalyticsRealtime;
  });

export const listAnalyticsApiKeys = createServerFn({ method: "GET" })
  .middleware([requireTeamAdmin])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("analytics_api_keys")
      .select("id, name, prefix, scopes, created_at, last_used_at, rotated_at, revoked_at")
      .order("created_at", { ascending: false }).limit(100);
    if (error) throw new Error("Could not load API access");
    return data ?? [];
  });

export const createAnalyticsApiKey = createServerFn({ method: "POST" })
  .middleware([requireTeamAdmin])
  .inputValidator(z.object({
    name: z.string().trim().min(1).max(60),
    scopes: z.array(z.enum(ANALYTICS_SCOPES)).min(1).max(4),
  }))
  .handler(async ({ context, data }) => {
    const { generateAnalyticsApiKey } = await import("./analyticsApi.server");
    const generated = generateAnalyticsApiKey();
    const { data: row, error } = await context.supabase.from("analytics_api_keys").insert({
      name: data.name,
      prefix: generated.prefix,
      key_hash: generated.keyHash,
      scopes: data.scopes,
      created_by: context.userId,
    }).select("id, name, prefix, scopes, created_at, last_used_at, rotated_at, revoked_at").single();
    if (error) throw new Error("Could not create API access");
    return { ...row, key: generated.key };
  });

export const rotateAnalyticsApiKey = createServerFn({ method: "POST" })
  .middleware([requireTeamAdmin])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { generateAnalyticsApiKey } = await import("./analyticsApi.server");
    const generated = generateAnalyticsApiKey();
    const { data: row, error } = await context.supabase.from("analytics_api_keys").update({
      prefix: generated.prefix,
      key_hash: generated.keyHash,
      rotated_at: new Date().toISOString(),
      revoked_at: null,
    }).eq("id", data.id).select("id, name, prefix, scopes, created_at, last_used_at, rotated_at, revoked_at").single();
    if (error) throw new Error("Could not rotate API access");
    return { ...row, key: generated.key };
  });

export const revokeAnalyticsApiKey = createServerFn({ method: "POST" })
  .middleware([requireTeamAdmin])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("analytics_api_keys")
      .update({ revoked_at: new Date().toISOString() }).eq("id", data.id);
    if (error) throw new Error("Could not revoke API access");
    return { ok: true as const };
  });

export const getAnalyticsSettings = createServerFn({ method: "GET" })
  .middleware([requireTeamAdmin])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("analytics_settings")
      .select("retention_months, webhook_url, webhook_enabled, updated_at").eq("id", 1).single();
    if (error) throw new Error("Could not load analytics settings");
    return data;
  });

export const updateAnalyticsRetention = createServerFn({ method: "POST" })
  .middleware([requireTeamAdmin])
  .inputValidator(z.object({ retentionMonths: z.number().int().min(1).max(120) }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("analytics_settings")
      .update({ retention_months: data.retentionMonths, updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) throw new Error("Could not update retention");
    return { ok: true as const };
  });

export const saveAnalyticsWebhook = createServerFn({ method: "POST" })
  .middleware([requireTeamAdmin])
  .inputValidator(z.object({
    webhookUrl: z.string().trim().max(2048).refine(validAnalyticsWebhookUrl, "Use a public HTTPS URL without sign-in details"),
    enabled: z.boolean(),
  }))
  .handler(async ({ context, data }) => {
    let signingSecret: string | undefined;
    if (data.enabled) {
      const [{ generateAnalyticsWebhookSecret }, { supabaseAdmin }] = await Promise.all([
        import("./analyticsApi.server"),
        import("@/integrations/supabase/client.server"),
      ]);
      signingSecret = generateAnalyticsWebhookSecret();
      const { error } = await supabaseAdmin.from("analytics_webhook_secrets").upsert({
        settings_id: 1,
        secret: signingSecret,
        updated_at: new Date().toISOString(),
      });
      if (error) throw new Error("Could not secure the webhook");
    }
    const { error } = await context.supabase.from("analytics_settings").update({
      webhook_url: data.webhookUrl || null,
      webhook_enabled: data.enabled && !!data.webhookUrl,
      updated_at: new Date().toISOString(),
    }).eq("id", 1);
    if (error) throw new Error("Could not save the webhook");
    return { signingSecret };
  });
