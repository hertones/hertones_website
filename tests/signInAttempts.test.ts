import { describe, expect, it, vi } from "vitest";
import { attemptPasswordSignIn, type SignInDeps } from "../src/lib/signInAttempts.server";
import { signInPauseMessage } from "../src/lib/signInPause";

const session = { access_token: "a", refresh_token: "r" };
const creds = { email: "team@hertones.com", password: "secret" };

function deps(over: Partial<SignInDeps>): SignInDeps {
  return {
    registerAttempt: vi.fn(async () => 0),
    verifyPassword: vi.fn(async () => session),
    clearAttempts: vi.fn(async () => {}),
    ...over,
  };
}

describe("password sign-in attempt limit", () => {
  it("never checks the password while the email is paused", async () => {
    const d = deps({ registerAttempt: vi.fn(async () => 900) });
    expect(await attemptPasswordSignIn(d, creds)).toEqual({ status: "paused", retryAfterSeconds: 900 });
    expect(d.verifyPassword).not.toHaveBeenCalled();
  });

  it("clears the count after a correct password", async () => {
    const d = deps({});
    expect(await attemptPasswordSignIn(d, creds)).toEqual({ status: "ok", session });
    expect(d.clearAttempts).toHaveBeenCalledWith("a");
  });

  it("keeps the count after a wrong password", async () => {
    const d = deps({ verifyPassword: vi.fn(async () => "invalid" as const) });
    expect(await attemptPasswordSignIn(d, creds)).toEqual({ status: "invalid" });
    expect(d.clearAttempts).not.toHaveBeenCalled();
  });

  it("refuses sign-in when attempts cannot be counted", async () => {
    const d = deps({ registerAttempt: vi.fn(async () => null) });
    expect(await attemptPasswordSignIn(d, creds)).toEqual({ status: "unavailable" });
    expect(d.verifyPassword).not.toHaveBeenCalled();
  });

  it("tells a paused person how long to wait and how to recover", () => {
    expect(signInPauseMessage(900)).toContain("15 minutes");
    expect(signInPauseMessage(30)).toContain("1 minute,");
    expect(signInPauseMessage(900)).toContain("Forgot password?");
  });
});
