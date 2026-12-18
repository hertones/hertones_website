import { describe, expect, test } from "bun:test";
import { analyticsApiRange, analyticsApiScopes, analyticsEventName, hashAnalyticsApiKey, hertonesOriginAllowed, issueSignupReceipt, signupReceiptValid } from "../src/lib/analyticsApi.server";
import { isBrowserReportableEvent } from "../src/lib/analytics";

describe("analytics HTTP boundaries", () => {
  test("only hertones.com and its subdomains can collect", () => {
    expect(hertonesOriginAllowed("https://hertones.com")).toBe(true);
    expect(hertonesOriginAllowed("https://www.hertones.com")).toBe(true);
    expect(hertonesOriginAllowed("https://dev-env.hertones.com")).toBe(true);
    expect(hertonesOriginAllowed("https://hertones.com.evil.example")).toBe(false);
    expect(hertonesOriginAllowed("http://hertones.com")).toBe(false);
  });

  test("date-only API ranges include the final day", () => {
    const range = analyticsApiRange(new URLSearchParams("from=2026-12-01&to=2026-12-03"));
    expect(range?.start).toBe("2026-12-01T00:00:00.000Z");
    expect(range?.end).toBe("2026-12-04T00:00:00.000Z");
  });

  test("invalid or excessive ranges are rejected", () => {
    expect(analyticsApiRange(new URLSearchParams("from=not-a-date"))).toBeNull();
    expect(analyticsApiRange(new URLSearchParams("from=2020-01-01&to=2026-12-03"))).toBeNull();
  });

  test("event filters accept only the public event names", () => {
    expect(analyticsEventName("page_view")).toBe("page_view");
    expect(analyticsEventName("email_signup")).toBe("email_signup");
    expect(analyticsEventName("subscriber_email")).toBeNull();
  });

  test("a browser can never report a purchase", () => {
    expect(isBrowserReportableEvent("purchase")).toBe(false);
    expect(isBrowserReportableEvent("page_view")).toBe(true);
  });

  test("a signup is only counted with a receipt from a completed signup", () => {
    const now = 1_800_000_000_000;
    const receipt = issueSignupReceipt(now, "server-secret");
    expect(signupReceiptValid(receipt, now + 60_000, "server-secret")).toBe(true);
    expect(signupReceiptValid(undefined, now, "server-secret")).toBe(false);
    expect(signupReceiptValid(`${now}.${"0".repeat(64)}`, now, "server-secret")).toBe(false);
    expect(signupReceiptValid(receipt, now, "other-secret")).toBe(false);
    expect(signupReceiptValid(receipt, now + 11 * 60_000, "server-secret")).toBe(false);
  });

  test("a made-up key is refused, and the database is asked only for its hash", async () => {
    const request = new Request("https://dev-env.hertones.com/api/v1/metrics/summary", {
      headers: { Authorization: "Bearer hna_security_test_not_a_real_key" },
    });
    let asked = "";
    const scopes = await analyticsApiScopes(request, async (hash) => { asked = hash; return null; });
    expect(scopes).toBeNull();
    expect(asked).toBe(hashAnalyticsApiKey("hna_security_test_not_a_real_key"));
  });

  test("a key check that cannot reach the database refuses the key instead of crashing", async () => {
    const request = new Request("https://dev-env.hertones.com/api/v1/metrics/summary", {
      headers: { Authorization: "Bearer hna_security_test_not_a_real_key" },
    });
    const unavailable = async () => { throw new Error("Missing Supabase environment variable(s): SUPABASE_SERVICE_ROLE_KEY"); };
    expect(await analyticsApiScopes(request, unavailable)).toBeNull();
  });
});
