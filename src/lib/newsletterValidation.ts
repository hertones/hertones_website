/** Reject oversized input before normalization or pattern matching. */
export function validateNewsletterEmail(input: unknown): string {
  if (typeof input !== "string" || input.length > 1024) throw new Error("Invalid email address");
  const email = input.trim().toLowerCase();
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Invalid email address");
  }
  return email;
}