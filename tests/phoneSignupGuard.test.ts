import { describe, expect, test } from "bun:test";
import { decidePhoneWrite } from "../src/lib/phoneSignupGuard";

describe("phone signup guard", () => {
  test("an email that never signed up cannot add a number", () => {
    expect(decidePhoneWrite({ exists: false, hasPhone: false })).toBe("not_subscribed");
  });

  test("an existing number is never overwritten", () => {
    expect(decidePhoneWrite({ exists: true, hasPhone: true })).toBe("already_has_number");
  });

  test("a signed-up email with no number yet can add one", () => {
    expect(decidePhoneWrite({ exists: true, hasPhone: false })).toBe("write");
  });

  test("an unreadable contact is not written to", () => {
    expect(decidePhoneWrite(null)).toBe("unknown");
  });
});
