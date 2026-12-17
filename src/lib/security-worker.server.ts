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

export async function recordSecurityRequest(url: string, status: number) {
  const parsed = new URL(url);
  const kind = classifySecuritySignal(parsed.pathname, status);
  if (!kind || parsed.pathname === "/api/public/security/daily") return;
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("record_security_signal", { signal_kind: kind, signal_environment: securityEnvironment(parsed.hostname) });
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