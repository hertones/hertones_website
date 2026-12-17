export type TeamRole = "admin" | "employee" | "manufacturer";
export function canViewTeamSecurity(roles: readonly TeamRole[]) {
  return roles.includes("admin");
}