import { expect, test } from "bun:test";
import { getMixedPackGallery } from "../src/lib/mixedPackGallery";

for (const count of [9, 12] as const) {
  test(`${count}-Pack changes every shape to the selected tone`, () => {
    for (const tone of ["espresso", "chocolate", "mocha", "almond", "caramel", "nude"]) {
      expect(getMixedPackGallery(count, tone).url).toBe(`/images/packs/${count}-cotton-shapes-wide-${tone}.webp`);
    }
    expect(getMixedPackGallery(count, "unknown").url).toBe(`/images/packs/${count}-cotton-shapes-wide-chocolate.webp`);
  });
}