import { describe, expect, test } from "bun:test";
import { analyticsApiRange, analyticsEventName, hertonesOriginAllowed } from "../src/lib/analyticsApi.server";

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
});
