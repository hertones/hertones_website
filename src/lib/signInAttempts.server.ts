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
  return { status: "ok", session: verified };
}
