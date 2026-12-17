import { expect, test } from "bun:test";
import { accessRedirectFor, canViewTeamSecurity, ADMIN_ACCESS_REQUIRED, TEAM_ACCESS_REQUIRED } from "../src/lib/teamAccess";
test("only administrators can view team security", () => {
  expect(canViewTeamSecurity(["admin"])).toBe(true);
  expect(canViewTeamSecurity(["employee"])).toBe(false);
  expect(canViewTeamSecurity(["manufacturer"])).toBe(false);
  expect(canViewTeamSecurity([])).toBe(false);
});

test("an unapproved email leaves the storefront, while a failed check stays and reports", () => {
  expect(accessRedirectFor(new Error(TEAM_ACCESS_REQUIRED))).toBe("/");
  expect(accessRedirectFor(new Error(ADMIN_ACCESS_REQUIRED))).toBe("/portal");
  expect(accessRedirectFor(new Error("Network request failed"))).toBeNull();
  expect(accessRedirectFor("not an error")).toBeNull();
});