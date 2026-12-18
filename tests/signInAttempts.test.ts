import { describe, expect, it, mock } from "bun:test";
import { attemptBucket, attemptPasswordSignIn, issueKnownDeviceToken, knownDeviceId, type SignInDeps } from "../src/lib/signInAttempts.server";
import { signInPauseMessage } from "../src/lib/signInPause";

const session = { access_token: "a", refresh_token: "r" };
const creds = { email: "team@hertones.com", password: "secret" };

function deps(over: Partial<SignInDeps>): SignInDeps {
  return {
    registerAttempt: mock(async () => 0),
    verifyPassword: mock(async () => session),
    clearAttempts: mock(async () => {}),
    rememberDevice: mock(async () => {}),
    ...over,
  };
}

describe("password sign-in attempt limit", () => {
  it("never checks the password while the email is paused", async () => {
    const d = deps({ registerAttempt: mock(async () => 900) });
    expect(await attemptPasswordSignIn(d, creds)).toEqual({ status: "paused", retryAfterSeconds: 900 });
    expect(d.verifyPassword).not.toHaveBeenCalled();
  });

  it("clears the count after a correct password", async () => {
    const d = deps({});
    expect(await attemptPasswordSignIn(d, creds)).toEqual({ status: "ok", session });
    expect(d.clearAttempts).toHaveBeenCalledWith("a");
    expect(d.rememberDevice).toHaveBeenCalledWith("team@hertones.com");
  });

  it("keeps the count after a wrong password", async () => {
    const d = deps({ verifyPassword: mock(async () => "invalid" as const) });
    expect(await attemptPasswordSignIn(d, creds)).toEqual({ status: "invalid" });
    expect(d.clearAttempts).not.toHaveBeenCalled();
    expect(d.rememberDevice).not.toHaveBeenCalled();
  });

  it("refuses sign-in when attempts cannot be counted", async () => {
    const d = deps({ registerAttempt: mock(async () => null) });
    expect(await attemptPasswordSignIn(d, creds)).toEqual({ status: "unavailable" });
    expect(d.verifyPassword).not.toHaveBeenCalled();
  });

  it("tells a paused person how long to wait and how to recover", () => {
    expect(signInPauseMessage(900)).toContain("15 minutes");
    expect(signInPauseMessage(30)).toContain("1 minute,");
    expect(signInPauseMessage(900)).toContain("Forgot password?");
  });

  describe("browsers that have signed in before", () => {
    const secret = "test-secret";
    const network = "a".repeat(64);
    const email = "team@hertones.com";

    it("counts a known browser apart from the shared network", () => {
      const token = issueKnownDeviceToken(email, secret);
      const bucket = attemptBucket(token, email, network, secret);
      expect(bucket).toMatch(/^[0-9a-f]{64}$/);
      expect(bucket).not.toBe(network);
      expect(attemptBucket(token, "Team@Hertones.com ", network, secret)).toBe(bucket);
    });

    it("counts everyone else on the shared network", () => {
      expect(attemptBucket(undefined, email, network, secret)).toBe(network);
      expect(attemptBucket("garbage", email, network, secret)).toBe(network);
    });

    it("ignores a token made for another email or forged without the secret", () => {
      const token = issueKnownDeviceToken("other@hertones.com", secret);
      expect(attemptBucket(token, email, network, secret)).toBe(network);
      const forged = issueKnownDeviceToken(email, "wrong-secret");
      expect(knownDeviceId(forged, email, secret)).toBeNull();
    });

    it("keeps the same browser identity across sign-ins", () => {
      const first = issueKnownDeviceToken(email, secret);
      expect(issueKnownDeviceToken(email, secret, first)).toBe(first);
    });
  });
});
