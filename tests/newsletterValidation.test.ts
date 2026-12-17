import { expect, test } from "bun:test";
import { validateNewsletterEmail } from "../src/lib/newsletterValidation";

test("signup rejects oversized crafted email input before matching", () => {
  const crafted = "a@" + ".".repeat(100_000) + " ";
  expect(() => validateNewsletterEmail(crafted)).toThrow("Invalid email address");
  expect(() => validateNewsletterEmail("a".repeat(250) + "@example.com")).toThrow("Invalid email address");
});

test("ordinary signup addresses still normalize and validate", () => {
  expect(validateNewsletterEmail(" Ashia@Example.com ")).toBe("ashia@example.com");
  expect(() => validateNewsletterEmail("not-an-email")).toThrow("Invalid email address");
  expect(() => validateNewsletterEmail({ email: "person@example.com" })).toThrow("Invalid email address");
});