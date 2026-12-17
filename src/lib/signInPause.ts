/** Message shown while sign-in attempts for an email are paused. */
export function signInPauseMessage(retryAfterSeconds: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `Too many sign-in attempts. Try again in about ${minutes} minute${minutes === 1 ? "" : "s"}, or use "Forgot password?" to reset it now.`;
}
