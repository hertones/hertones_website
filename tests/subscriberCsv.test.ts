import { describe, expect, test } from "bun:test";
import { csvCell, toCsv } from "../src/lib/csv";

describe("subscriber csv export", () => {
  test("formula-leading cells cannot run as spreadsheet formulas", () => {
    for (const lead of ["=", "+", "-", "@"]) {
      expect(csvCell(`${lead}cmd()`)).toBe(`"'${lead}cmd()"`);
    }
  });

  test("ordinary cells keep their text", () => {
    expect(csvCell("hello")).toBe('"hello"');
    expect(csvCell(null)).toBe('""');
    expect(csvCell(undefined)).toBe('""');
  });

  test("quotes stay escaped", () => {
    expect(csvCell('a"b')).toBe('"a""b"');
  });

  test("a planted formula is neutralised in a full row", () => {
    const csv = toCsv([{ email: "=1+1", source: "homepage_footer" }], ["email", "source"]);
    expect(csv).toBe('email,source\n"\'=1+1","homepage_footer"');
  });
});
