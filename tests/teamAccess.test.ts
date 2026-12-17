import { expect, test } from "bun:test";
import { canViewTeamSecurity } from "../src/lib/teamAccess";
test("only administrators can view team security", () => {
  expect(canViewTeamSecurity(["admin"])).toBe(true);
  expect(canViewTeamSecurity(["employee"])).toBe(false);
  expect(canViewTeamSecurity(["manufacturer"])).toBe(false);
  expect(canViewTeamSecurity([])).toBe(false);
});