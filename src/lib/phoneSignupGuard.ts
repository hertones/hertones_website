/**
 * Decision rules for the optional "add your number" step after an email signup.
 *
 * The step is reachable without signing in, so it must not be able to enroll an
 * email that never signed up, or move an existing contact's number somewhere else.
 */
export type BrevoContactState = { exists: boolean; hasPhone: boolean };

export type PhoneWriteDecision = "write" | "already_has_number" | "not_subscribed" | "unknown";

export function decidePhoneWrite(state: BrevoContactState | null): PhoneWriteDecision {
  if (state === null) return "unknown";
  if (!state.exists) return "not_subscribed";
  if (state.hasPhone) return "already_has_number";
  return "write";
}

/**
 * What the form is told. An email that never signed up gets the same answer as
 * one that did, so this step cannot be used to look up who is subscribed. Only
 * a failed lookup, which says nothing about the email, reports a failure.
 */
export function phoneStepSucceeded(decision: PhoneWriteDecision): boolean {
  return decision !== "unknown";
}
