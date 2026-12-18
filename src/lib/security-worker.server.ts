import { classifySecuritySignal } from "./securityWorker";

/** Hosts whose traffic counts as the live hertones site; everything else is a development stage. */
const PUBLISHED_HOSTS = new Set([
  "hertones.com",
  "www.hertones.com",
  "hertones-lovable-dev.lovable.app",
  "project--bcbd621a-ec72-4800-8d62-4c36492ef485.lovable.app",
]);

export function securityEnvironment(hostname: string): "published" | "preview" {
  return PUBLISHED_HOSTS.has(hostname.toLowerCase()) ? "published" : "preview";
}

/** How this deployment may write warning counts: with the private key, with its own site key, or not at all. */
export function securityRecorder(env: Record<string, string | undefined>): "private_key" | "site_key" | "none" {
  if (!env["SUPABASE_URL"]) return "none";
  if (env["SUPABASE_SERVICE_ROLE_KEY"]) return "private_key";
  if (env["SUPABASE_PUBLISHABLE_KEY"] && env["SECURITY_WORKER_TOKEN"]) return "site_key";
  return "none";
}

/** Keep the AI credential on Lovable; external hosts call only the bounded review route. */
export function securityExplanationMode(env: Record<string, string | undefined>): "local" | "remote" | "unavailable" {
  if (env["SUPABASE_SERVICE_ROLE_KEY"]) return "local";
  if (env["SECURITY_REVIEW_SERVICE_URL"] && env["SECURITY_WORKER_TOKEN"]) return "remote";
  return "unavailable";
}

/** A deployment with no schedule key configured cannot authorize anyone, so its doors refuse cleanly instead of crashing. */
export function cronDoorResponse(env: Record<string, string | undefined>): Response | null {
  return env["LOVABLE_CRON_SECRET"] ? null : new Response("Unauthorized", { status: 401 });
}

export async function recordSecurityRequest(url: string, status: number) {
  const parsed = new URL(url);
  const kind = classifySecuritySignal(parsed.pathname, status);
  if (!kind || parsed.pathname === "/api/public/security/daily" || parsed.pathname === "/api/public/security/tests") return;
  const environment = securityEnvironment(parsed.hostname);
  try {
    const route = securityRecorder(process.env);
    if (route === "none") { console.error("[security-worker] event recording is not configured"); return; }
    if (route === "site_key") {
      // Sites hosted outside Lovable Cloud hold no private database key; they report with their own site key.
      const { createClient } = await import("@supabase/supabase-js");
      const client = createClient(process.env["SUPABASE_URL"]!, process.env["SUPABASE_PUBLISHABLE_KEY"]!, { auth: { persistSession: false, autoRefreshToken: false } });
      const { error } = await client.rpc("record_site_security_signal", { site_token: process.env["SECURITY_WORKER_TOKEN"]!, signal_kind: kind, signal_environment: environment });
      if (error) console.error(`[security-worker] event recording refused [${error.code}]`);
      return;
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("record_security_signal", { signal_kind: kind, signal_environment: environment });
    if (error) console.error("[security-worker] event recording unavailable");
  } catch {
    // Monitoring must not change the shopper's response when storage fails.
    console.error("[security-worker] event recording unavailable");
  }
}

export async function snapshotSecurityDay(environment: "published" | "preview") {
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.rpc("snapshot_security_day", { review_day: yesterday, review_environment: environment });
  if (error) throw new Error("Daily review unavailable");
}