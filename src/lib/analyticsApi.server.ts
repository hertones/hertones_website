import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { getRequestIP } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { ANALYTICS_EVENT_NAMES, type AnalyticsEventName, type AnalyticsScope } from "./analytics";

const DAY_MS = 86_400_000;

export function generateAnalyticsApiKey() {
  const key = `hna_${randomBytes(30).toString("base64url")}`;
  return { key, prefix: key.slice(0, 12), keyHash: hashAnalyticsApiKey(key) };
}

export function generateAnalyticsWebhookSecret() {
  return `whs_${randomBytes(32).toString("base64url")}`;
}

export function hashAnalyticsApiKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

export function analyticsJson(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

async function scopesForKeyHash(keyHash: string): Promise<AnalyticsScope[] | null> {
  const { data, error } = await supabaseAdmin.rpc("resolve_analytics_api_key", { _key_hash: keyHash });
  if (error) {
    console.error(`[analytics] API key check failed [${error.code}]`);
    return null;
  }
  if (!data || data.length === 0) return null;
  return data as AnalyticsScope[];
}

/**
 * A key is accepted only when the database confirms it. A deployment that cannot
 * reach the database at all refuses every key instead of answering with a crash.
 */
export async function analyticsApiScopes(
  request: Request,
  lookup: (keyHash: string) => Promise<AnalyticsScope[] | null> = scopesForKeyHash,
): Promise<AnalyticsScope[] | null> {
  const authorization = request.headers.get("authorization") ?? "";
  const key = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!key || key.length > 200) return null;
  try {
    return await lookup(hashAnalyticsApiKey(key));
  } catch {
    console.error("[analytics] API key check unavailable");
    return null;
  }
}

function apiDate(raw: string | null, fallback: number, endOfDay = false) {
  if (!raw) return new Date(fallback);
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
  const date = new Date(dateOnly ? `${raw}T00:00:00.000Z` : raw);
  if (!Number.isFinite(date.getTime())) return null;
  if (dateOnly && endOfDay) date.setTime(date.getTime() + DAY_MS);
  return date;
}

export function analyticsApiRange(params: URLSearchParams) {
  const now = Date.now();
  const end = apiDate(params.get("to"), now, true);
  const start = apiDate(params.get("from"), now - 29 * DAY_MS);
  if (!start || !end || start >= end || end.getTime() - start.getTime() > 801 * DAY_MS) return null;
  return { start: start.toISOString(), end: end.toISOString() };
}

export function analyticsEventName(value: string | null): AnalyticsEventName | "" | null {
  if (value === null || value === "") return "";
  return (ANALYTICS_EVENT_NAMES as readonly string[]).includes(value) ? value as AnalyticsEventName : null;
}

export function hertonesOriginAllowed(origin: string) {
  try {
    const url = new URL(origin);
    if (process.env["NODE_ENV"] !== "production" && url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1")) {
      return true;
    }
    return url.protocol === "https:" && (url.hostname === "hertones.com" || url.hostname.endsWith(".hertones.com"));
  } catch {
    return false;
  }
}

export function protectionSecret() {
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!secret) throw new Error("Request protection is unavailable");
  return secret;
}

const SIGNUP_RECEIPT_TTL_MS = 10 * 60_000;

/** Proof, handed out only by a completed email signup, that an email_signup event is real. */
export function issueSignupReceipt(now = Date.now(), secret = protectionSecret()) {
  return `${now}.${createHmac("sha256", secret).update(`email_signup.${now}`).digest("hex")}`;
}

export function signupReceiptValid(receipt: string | undefined, now = Date.now(), secret = protectionSecret()) {
  const [issued, signature, extra] = (receipt ?? "").split(".");
  if (!issued || !signature || extra !== undefined || !/^\d{13}$/.test(issued) || !/^[0-9a-f]{64}$/.test(signature)) return false;
  const age = now - Number(issued);
  if (age < 0 || age > SIGNUP_RECEIPT_TTL_MS) return false;
  const expected = createHmac("sha256", secret).update(`email_signup.${issued}`).digest("hex");
  return timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"));
}

/** Keyed hash of the caller's network address, shared by the collection limit and the sign-in attempt limit. */
export function requestNetworkHash(request: Request) {
  return analyticsIpHash(request);
}

export function analyticsIpHash(request: Request) {
  const secret = protectionSecret();
  const ip = request.headers.get("cf-connecting-ip") ?? getRequestIP() ?? "unknown";
  // The raw address exists only for this calculation and is never returned,
  // logged, written to analytics tables, or included in a webhook.
  return createHmac("sha256", secret).update(ip).digest("hex");
}

export function analyticsLocation(request: Request) {
  const clean = (value: string | null, fallback: string, max: number) => {
    const safe = (value ?? "").replace(/[^a-zA-Z0-9 ._-]/g, "").trim().slice(0, max);
    return safe || fallback;
  };
  return {
    country: clean(request.headers.get("cf-ipcountry"), "Unknown", 2).toUpperCase(),
    region: clean(request.headers.get("cf-region-code") ?? request.headers.get("cf-region"), "Unknown", 100),
  };
}

export async function deliverAnalyticsWebhook(eventName: "purchase" | "email_signup", payload: {
  visitorId: string;
  sessionId: string;
  pagePath: string;
  properties: Record<string, string | undefined>;
}) {
  const [{ data: settings, error: settingsError }, { data: secretRow, error: secretError }] = await Promise.all([
    supabaseAdmin.from("analytics_settings").select("webhook_url, webhook_enabled").eq("id", 1).single(),
    supabaseAdmin.from("analytics_webhook_secrets").select("secret").eq("settings_id", 1).maybeSingle(),
  ]);
  if (settingsError || secretError || !settings?.webhook_enabled || !settings.webhook_url || !secretRow?.secret) return;

  const body = JSON.stringify({
    event: eventName,
    occurredAt: new Date().toISOString(),
    visitorId: payload.visitorId,
    sessionId: payload.sessionId,
    pagePath: payload.pagePath,
    properties: payload.properties,
  });
  const signature = createHmac("sha256", secretRow.secret).update(body).digest("hex");
  try {
    const response = await fetch(settings.webhook_url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Hertones-Event": eventName,
        "X-Hertones-Signature": `sha256=${signature}`,
      },
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.error(`[analytics] webhook destination returned ${response.status}`);
  } catch {
    console.error("[analytics] webhook delivery failed");
  }
}
