/** Daily attack tests: fixed, harmless attempts whose only stored output is a pass, fail or unclear per check. */
export type TestOutcome = "pass" | "fail" | "unclear";
export type TestResult = { id: string; title: string; outcome: TestOutcome; detail: string };

/** Sites the worker may attack. Only the owner's own hertones.com addresses are ever allowed. */
export const SECURITY_TEST_TARGETS: readonly string[] = ["https://dev-env.hertones.com"];
export const DATABASE_TEST_TARGET = "Database (public access)";
export const SECURITY_TEST_HEADER = "x-hertones-security-test";

export function isAllowedTestTarget(origin: string) {
  try {
    const url = new URL(origin);
    return url.protocol === "https:" && url.pathname === "/" && (url.hostname === "hertones.com" || url.hostname.endsWith(".hertones.com"));
  } catch {
    return false;
  }
}

/** An attack must be refused: a success answer is a failure, no clear answer is never reported as safe. */
export function refusalOutcome(status: number | null): TestOutcome {
  if (status === null || status === 429 || status >= 500) return "unclear";
  if (status >= 200 && status < 300) return "fail";
  return "pass";
}

/** A private file request is safe when refused, or when the site answers with one of its ordinary pages. */
export function secretFileOutcome(status: number | null, contentType: string): TestOutcome {
  if (status !== null && status >= 200 && status < 300 && contentType.toLowerCase().startsWith("text/html")) return "pass";
  return refusalOutcome(status);
}

const REQUIRED_HEADERS = ["strict-transport-security", "x-content-type-options", "referrer-policy"] as const;

export function missingBrowserProtections(read: (name: string) => string | null) {
  return REQUIRED_HEADERS.filter((name) => !read(name));
}

export function worstOutcome(outcomes: readonly TestOutcome[]): TestOutcome {
  if (outcomes.includes("fail")) return "fail";
  if (outcomes.includes("unclear") || outcomes.length === 0) return "unclear";
  return "pass";
}

export function summarizeTests(results: readonly TestResult[]) {
  return {
    passed: results.filter((r) => r.outcome === "pass").length,
    failed: results.filter((r) => r.outcome === "fail").length,
    unclear: results.filter((r) => r.outcome === "unclear").length,
  };
}

export function parseTestResults(raw: unknown): TestResult[] {
  if (!Array.isArray(raw)) return [];
  const results: TestResult[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const { id, title, outcome, detail } = row as Record<string, unknown>;
    if (typeof id !== "string" || typeof title !== "string" || typeof detail !== "string") continue;
    if (outcome !== "pass" && outcome !== "fail" && outcome !== "unclear") continue;
    results.push({ id, title, outcome, detail });
  }
  return results;
}
