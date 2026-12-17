import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const NEWSLETTER = readFileSync(join(ROOT, "src", "lib", "newsletter.functions.ts"), "utf8");
const MODAL = readFileSync(join(ROOT, "src", "components", "EmailSignupModal.tsx"), "utf8");
const BREVO = readFileSync(join(ROOT, "src", "lib", "brevo.server.ts"), "utf8");

describe("signup security", () => {
  test("a public request cannot add or replace a subscriber's number", () => {
    expect(NEWSLETTER).not.toContain("subscribePhone");
    expect(NEWSLETTER).not.toContain("sms_subscribers");
    expect(MODAL).not.toContain('type="tel"');
  });

  test("contact details and response contents stay out of diagnostic logs", () => {
    const logLines = BREVO.split("\n").filter((line) => line.includes("console.error"));
    expect(logLines.length).toBeGreaterThan(0);
    for (const line of logLines) {
      expect(line).not.toContain("${path}");
      expect(line).not.toContain("${body}");
      expect(line).not.toContain(", error)");
    }
  });
});
