import { describe, expect, test } from "bun:test";
import {
  analyticsPrivacyOptedOut,
  describeUserAgent,
  isAnalyticsExcludedPath,
  isKnownBot,
  resolveAnalyticsRange,
  shouldStartAnalyticsSession,
  validAnalyticsWebhookUrl,
} from "../src/lib/analytics";

const DAY = 86_400_000;

describe("analytics privacy and sessions", () => {
  test("Do Not Track stops collection", () => {
    expect(analyticsPrivacyOptedOut("1", false)).toBe(true);
    expect(analyticsPrivacyOptedOut("0", false)).toBe(false);
  });

  test("Global Privacy Control stops collection", () => {
    expect(analyticsPrivacyOptedOut(null, true)).toBe(true);
    expect(analyticsPrivacyOptedOut(null, false)).toBe(false);
  });

  test("a session starts again after exactly 30 inactive minutes", () => {
    const now = Date.parse("2026-12-17T23:00:00Z");
    expect(shouldStartAnalyticsSession(now - 29 * 60 * 1000, now)).toBe(false);
    expect(shouldStartAnalyticsSession(now - 30 * 60 * 1000, now)).toBe(true);
    expect(shouldStartAnalyticsSession(null, now)).toBe(true);
  });

  test("team and account routes are excluded", () => {
    expect(isAnalyticsExcludedPath("/portal/analytics")).toBe(true);
    expect(isAnalyticsExcludedPath("/auth")).toBe(true);
    expect(isAnalyticsExcludedPath("/admin/security")).toBe(true);
    expect(isAnalyticsExcludedPath("/product/espresso-brazilian-bikini")).toBe(false);
  });

  test("known automated clients are filtered", () => {
    expect(isKnownBot("Mozilla/5.0 HeadlessChrome/131.0")).toBe(true);
    expect(isKnownBot("Googlebot/2.1")).toBe(true);
    expect(isKnownBot("Mozilla/5.0 Chrome/131.0 Safari/537.36")).toBe(false);
  });
});

describe("analytics ranges and request details", () => {
  test("seven-day range includes today and the matching previous period", () => {
    const range = resolveAnalyticsRange("7");
    const duration = new Date(range.end).getTime() - new Date(range.start).getTime();
    expect(duration).toBe(7 * DAY);
    expect(new Date(range.previousEnd).toISOString()).toBe(range.start);
    expect(new Date(range.start).getTime() - new Date(range.previousStart).getTime()).toBe(duration);
  });

  test("custom range includes its final date", () => {
    const range = resolveAnalyticsRange("custom", "2026-12-01", "2026-12-03");
    expect(range.start).toBe("2026-12-01T00:00:00.000Z");
    expect(range.end).toBe("2026-12-04T00:00:00.000Z");
  });

  test("browser, OS and device are derived rather than supplied by the visitor", () => {
    expect(describeUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1")).toEqual({ deviceType: "Mobile", browser: "Safari", os: "iOS" });
    expect(describeUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0")).toEqual({ deviceType: "Desktop", browser: "Chrome", os: "Windows" });
  });

  test("webhooks require a public HTTPS destination", () => {
    expect(validAnalyticsWebhookUrl("https://hooks.example.com/hertones")).toBe(true);
    expect(validAnalyticsWebhookUrl("http://hooks.example.com/hertones")).toBe(false);
    expect(validAnalyticsWebhookUrl("https://localhost/hertones")).toBe(false);
    expect(validAnalyticsWebhookUrl("https://127.0.0.1/hertones")).toBe(false);
    expect(validAnalyticsWebhookUrl("")).toBe(true);
  });
});
