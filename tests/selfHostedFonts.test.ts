import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const ROOT_ROUTE = readFileSync(join(ROOT, "src", "routes", "__root.tsx"), "utf8");
const STYLES = readFileSync(join(ROOT, "src", "styles.css"), "utf8");

describe("self-hosted fonts", () => {
  test("no page loads fonts from Google", () => {
    for (const source of [ROOT_ROUTE, STYLES]) {
      expect(source).not.toContain("fonts.googleapis.com");
      expect(source).not.toContain("fonts.gstatic.com");
    }
  });

  test("every font file the stylesheet asks for is served from this site", () => {
    const urls = [...STYLES.matchAll(/url\((\/fonts\/[^)]+)\)/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(existsSync(join(ROOT, "public", url))).toBe(true);
    }
  });

  test("both typefaces the design system uses are declared locally", () => {
    for (const family of ["Playfair Display", "Inter"]) {
      expect(STYLES).toContain(`font-family: '${family}'`);
    }
  });
});
