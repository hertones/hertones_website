export type TeamRole = "admin" | "employee" | "manufacturer";

/** Sentinels that let the browser tell "this email is not on the team" apart from "the check failed". */
export const TEAM_ACCESS_REQUIRED = "Team access required";
export const ADMIN_ACCESS_REQUIRED = "Administrator access required";

export function canViewTeamSecurity(roles: readonly TeamRole[]) {
  return roles.includes("admin");
}

/**
 * Where a failed access check should send the visitor.
 * `null` means the check could not be completed, so the page should stay and say so
 * instead of bouncing the visitor to the storefront.
 */
export function accessRedirectFor(error: unknown): "/" | "/portal" | null {
  if (error instanceof Error && error.message === TEAM_ACCESS_REQUIRED) return "/";
  if (error instanceof Error && error.message === ADMIN_ACCESS_REQUIRED) return "/portal";
  return null;
}
