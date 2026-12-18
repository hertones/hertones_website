import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import {
  DATABASE_TEST_TARGET, SECURITY_TEST_HEADER, SECURITY_TEST_TARGETS, isAllowedTestTarget, missingBrowserProtections,
  refusalOutcome, secretFileOutcome, summarizeTests, worstOutcome, type TestOutcome, type TestResult,
} from "./securityTests";

const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const MARKER_TTL_MS = 5 * 60_000;

/** Signs the worker's own test requests so a site holding the same key does not count them as attacks. The key itself is never sent. */
export function signSecurityTest(secret: string, now = Date.now()) {
  return `${now}.${createHmac("sha256", secret).update(`security-test.${now}`).digest("hex")}`;
}

export function isOwnSecurityTest(marker: string | null, secret: string | undefined, now = Date.now()) {
  if (!marker || !secret) return false;
  const [issued, signature, extra] = marker.split(".");
  if (!issued || !signature || extra !== undefined || !/^\d{13}$/.test(issued) || !/^[0-9a-f]{64}$/.test(signature)) return false;
  if (Math.abs(now - Number(issued)) > MARKER_TTL_MS) return false;
  const expected = createHmac("sha256", secret).update(`security-test.${issued}`).digest("hex");
  return timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"));
}

type Answer = { status: number; type: string; body: string; header: (name: string) => string | null };

async function ask(url: string, init: RequestInit = {}): Promise<Answer | null> {
  const secret = process.env["SECURITY_WORKER_TOKEN"];
  const headers = new Headers(init.headers);
  headers.set("User-Agent", BROWSER);
  if (secret) headers.set(SECURITY_TEST_HEADER, signSecurityTest(secret));
  try {
    const response = await fetch(url, { ...init, headers, redirect: "manual", signal: AbortSignal.timeout(4000) });
    const body = (await response.text()).slice(0, 200_000);
    return { status: response.status, type: response.headers.get("content-type") ?? "", body, header: (name) => response.headers.get(name) };
  } catch {
    return null;
  }
}

const said = (answer: Answer | null) => (answer ? `answered ${answer.status}` : "no answer");

function combine(id: string, title: string, parts: ReadonlyArray<{ label: string; outcome: TestOutcome; answer: Answer | null }>): TestResult {
  const outcome = worstOutcome(parts.map((p) => p.outcome));
  const shown = outcome === "pass" ? parts : parts.filter((p) => p.outcome === outcome);
  return { id, title, outcome, detail: shown.map((p) => `${p.label} ${said(p.answer)}`).join("; ") };
}

async function refused(id: string, title: string, origin: string, requests: ReadonlyArray<{ label: string; path: string; init?: RequestInit }>) {
  const parts = await Promise.all(requests.map(async ({ label, path, init }) => {
    const answer = await ask(`${origin}${path}`, init);
    return { label, outcome: refusalOutcome(answer?.status ?? null), answer };
  }));
  return combine(id, title, parts);
}

const json = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
});

async function removeTestVisitor(visitorId: string) {
  // Only reached when a forged report was wrongly accepted; the fake rows must not stay in the reports.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("analytics_events").delete().eq("visitor_id", visitorId);
  await supabaseAdmin.from("analytics_sessions").delete().eq("visitor_id", visitorId);
  await supabaseAdmin.from("analytics_visitors").delete().eq("id", visitorId);
}

async function siteTests(origin: string): Promise<TestResult[]> {
  const visitorId = crypto.randomUUID();
  const report = {
    eventName: "purchase", visitorId, visitorKey: crypto.randomUUID(), sessionId: crypto.randomUUID(), pagePath: "/security-test",
    referrer: "", utmSource: "", utmMedium: "", utmCampaign: "", properties: {},
  };

  const secretFiles = async (): Promise<TestResult> => {
    const paths = ["/.env", "/.git/config", "/.aws/credentials", "/wp-login.php"];
    const parts = await Promise.all(paths.map(async (path) => {
      const answer = await ask(`${origin}${path}`);
      return { label: path, outcome: secretFileOutcome(answer?.status ?? null, answer?.type ?? ""), answer };
    }));
    return combine("secret_files", "Private setup files cannot be downloaded", parts);
  };

  const homepage = async (): Promise<TestResult[]> => {
    const marker = "hertonesSecurityTest()";
    const page = await ask(`${origin}/?q=${encodeURIComponent(`"><script>${marker}</script>`)}`);
    const ok = page !== null && page.status >= 200 && page.status < 300;
    const missing = ok ? missingBrowserProtections(page.header) : [];
    const results: TestResult[] = [
      {
        id: "script_injection", title: "A script placed in a link is not run by the page",
        outcome: !ok ? "unclear" : page.body.includes(`<script>${marker}</script>`) ? "fail" : "pass",
        detail: !ok ? `Homepage ${said(page)}` : "Homepage did not repeat the script",
      },
      {
        id: "browser_protections", title: "Browser protections are switched on",
        outcome: !ok ? "unclear" : missing.length ? "fail" : "pass",
        detail: !ok ? `Homepage ${said(page)}` : missing.length ? `Missing: ${missing.join(", ")}` : "All present",
      },
    ];
    const script = ok ? page.body.match(/\/assets\/[A-Za-z0-9._-]+\.js/)?.[0] : undefined;
    const map = script ? await ask(`${origin}${script}.map`) : null;
    results.push({
      id: "source_maps", title: "The site's original code is not published",
      outcome: !script ? "unclear" : map && map.status >= 200 && map.status < 300 && !map.type.toLowerCase().startsWith("text/html") ? "fail" : refusalOutcome(map?.status === 200 ? 404 : map?.status ?? null),
      detail: script ? `Code map ${said(map)}` : "No script found to test",
    });
    return results;
  };

  const forgedPurchase = async (): Promise<TestResult> => {
    const answer = await ask(`${origin}/api/collect`, json(report, { Origin: origin }));
    const outcome = refusalOutcome(answer?.status ?? null);
    if (outcome === "fail") await removeTestVisitor(visitorId).catch(() => console.error("[security-tests] test visitor cleanup failed"));
    return { id: "forged_purchase", title: "A fake purchase cannot be added to your reports", outcome, detail: `Fake purchase ${said(answer)}` };
  };

  const [files, pages, noKey, badKey, crossSite, purchase, services] = await Promise.all([
    secretFiles(),
    homepage(),
    refused("reports_without_key", "Analytics reports cannot be read without a key", origin, [
      { label: "Summary", path: "/api/v1/metrics/summary" },
      { label: "Live", path: "/api/v1/metrics/realtime" },
      { label: "Events", path: "/api/v1/events" },
    ]),
    refused("reports_wrong_key", "A made-up key cannot read analytics reports", origin, [
      { label: "Summary", path: "/api/v1/metrics/summary", init: { headers: { Authorization: "Bearer hna_security_test_not_a_real_key" } } },
    ]),
    refused("cross_site_reports", "Another website cannot send visits into your reports", origin, [
      { label: "Other website", path: "/api/collect", init: json({ ...report, eventName: "page_view" }, { Origin: "https://security-test.example" }) },
    ]),
    forgedPurchase(),
    refused("worker_doors", "The security worker's own doors need its key", origin, [
      { label: "Daily review", path: "/api/public/security/daily", init: json({ kind: "daily" }) },
      { label: "Attack tests", path: "/api/public/security/tests", init: json({ kind: "tests" }) },
      { label: "AI explanation", path: "/api/public/security/explain", init: json({ day: "2026-01-01", environment: "published" }) },
    ]),
  ]);
  return [files, ...pages, noKey, badKey, crossSite, purchase, services];
}

async function databaseTests(): Promise<TestResult[]> {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) return [{ id: "database", title: "Private records cannot be read by the public", outcome: "unclear", detail: "Database address not configured" }];
  // Deliberately the public key with no sign-in: exactly what any visitor's browser holds.
  const visitor = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const h = new Headers(init?.headers);
      if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
      h.set("apikey", key);
      return fetch(input, { ...init, headers: h, signal: AbortSignal.timeout(4000) });
    } },
  });
  const tables = [
    "newsletter_subscribers", "sms_subscribers", "user_roles", "team_access", "sign_in_attempts", "analytics_events", "analytics_sessions",
    "analytics_visitors", "analytics_visitor_keys", "analytics_api_keys", "analytics_webhook_secrets", "analytics_settings",
    "security_site_keys", "security_counters", "security_reviews", "security_test_runs",
  ];
  const reads = await Promise.all(tables.map(async (table) => {
    try {
      const { data, error } = await visitor.from(table as "user_roles").select("*").limit(1);
      const outcome: TestOutcome = data && data.length > 0 ? "fail" : error && !error.code ? "unclear" : "pass";
      return { table, outcome };
    } catch {
      return { table, outcome: "unclear" as const };
    }
  }));
  const calls = await Promise.all(([
    ["resolve_analytics_api_key", { _key_hash: "security-test" }],
    ["count_sign_in_attempt", { _email: "security-test@example.com", _network_hash: "not-a-network" }],
    ["collect_analytics_event", { _event: {} }],
    ["consume_analytics_collection_slot", { _ip_hash: "" }],
    ["is_team_email_approved", { _email: "security-test@example.com" }],
  ] as const).map(async ([name, args]) => {
    try {
      const { error } = await visitor.rpc(name as "resolve_analytics_api_key", args as { _key_hash: string });
      // Refused before running: no permission, or not offered to visitors at all.
      const refusedCall = error?.code === "42501" || error?.code === "PGRST202";
      const outcome: TestOutcome = refusedCall ? "pass" : error && !error.code ? "unclear" : "fail";
      return { name, outcome };
    } catch {
      return { name, outcome: "unclear" as const };
    }
  }));
  const describe = (rows: ReadonlyArray<{ outcome: TestOutcome }>, names: readonly string[], outcome: TestOutcome, ok: string) =>
    outcome === "pass" ? ok : names.filter((_, i) => rows[i]?.outcome === outcome).join(", ");
  const readOutcome = worstOutcome(reads.map((r) => r.outcome));
  const callOutcome = worstOutcome(calls.map((c) => c.outcome));
  return [
    { id: "private_records", title: "Private records cannot be read by the public", outcome: readOutcome, detail: describe(reads, reads.map((r) => r.table), readOutcome, `${reads.length} private lists refused`) },
    { id: "private_actions", title: "Private database actions cannot be used by the public", outcome: callOutcome, detail: describe(calls, calls.map((c) => c.name), callOutcome, `${calls.length} private actions refused`) },
  ];
}

/** Runs every test against the fixed list of the owner's sites and stores one result row per target. */
export async function runSecurityTests() {
  const targets = SECURITY_TEST_TARGETS.filter(isAllowedTestTarget);
  const runs = await Promise.all([
    ...targets.map(async (origin) => ({ target: new URL(origin).hostname, results: await siteTests(origin) })),
    databaseTests().then((results) => ({ target: DATABASE_TEST_TARGET, results })),
  ]);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("security_test_runs").insert(runs.map((run) => ({ target: run.target, results: run.results, ...summarizeTests(run.results) })));
  if (error) throw new Error("Security test results could not be saved");
  return runs.map((run) => ({ target: run.target, ...summarizeTests(run.results) }));
}
