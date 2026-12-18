import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type SignInSession = { access_token: string; refresh_token: string };

export type SignInResult =
  | { status: "ok"; session: SignInSession }
  | { status: "paused"; retryAfterSeconds: number }
  | { status: "invalid" }
  | { status: "unavailable" };

export interface SignInDeps {
  /** Counts this attempt. Returns 0 when it may proceed, seconds to wait when paused, null when the count could not be read. */
  registerAttempt(email: string): Promise<number | null>;
  verifyPassword(email: string, password: string): Promise<SignInSession | "invalid" | "error">;
  clearAttempts(accessToken: string): Promise<void>;
  /** Marks this browser as one that has signed in to the account, so later attempts from it are counted on their own. */
  rememberDevice(email: string): Promise<void>;
}

const DEVICE_ID = /^[0-9a-f]{32}$/;
const SIGNATURE = /^[0-9a-f]{64}$/;

function deviceSignature(email: string, deviceId: string, secret: string) {
  return createHmac("sha256", secret).update(`known-device|${email.trim().toLowerCase()}|${deviceId}`).digest("hex");
}

/** The device ID inside a token, only when the server issued that token for this email. */
export function knownDeviceId(token: string | undefined, email: string, secret: string): string | null {
  const [deviceId, signature, extra] = (token ?? "").split(".");
  if (!deviceId || !signature || extra !== undefined || !DEVICE_ID.test(deviceId) || !SIGNATURE.test(signature)) return null;
  const expected = deviceSignature(email, deviceId, secret);
  return timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex")) ? deviceId : null;
}

/** Token handed to a browser only after a correct password; keeps the browser's existing ID when it has one. */
export function issueKnownDeviceToken(email: string, secret: string, current?: string): string {
  const deviceId = knownDeviceId(current, email, secret) ?? randomBytes(16).toString("hex");
  return `${deviceId}.${deviceSignature(email, deviceId, secret)}`;
}

/**
 * Where an attempt is counted. A browser that has already signed in to this
 * account is counted on its own, so wrong guesses made by someone else on the
 * same network cannot pause it. Every other browser shares the network count.
 */
export function attemptBucket(token: string | undefined, email: string, networkHash: string, secret: string): string {
  const deviceId = knownDeviceId(token, email, secret);
  return deviceId ? createHmac("sha256", secret).update(`known-device-count|${deviceId}`).digest("hex") : networkHash;
}

/**
 * Every attempt is counted before the password is checked, so a paused email
 * never reaches the password check, and an uncountable attempt is refused.
 */
export async function attemptPasswordSignIn(
  deps: SignInDeps,
  creds: { email: string; password: string },
): Promise<SignInResult> {
  const wait = await deps.registerAttempt(creds.email);
  if (wait === null) return { status: "unavailable" };
  if (wait > 0) return { status: "paused", retryAfterSeconds: wait };

  const verified = await deps.verifyPassword(creds.email, creds.password);
  if (verified === "invalid") return { status: "invalid" };
  if (verified === "error") return { status: "unavailable" };

  await deps.clearAttempts(verified.access_token);
  await deps.rememberDevice(creds.email);
  return { status: "ok", session: verified };
}
