import { expect, test } from "bun:test";
import { getThreePackGallery } from "../src/lib/threePackGallery";

test("three-shape gallery follows each selected site tone", () => {
  for (const key of ["espresso", "chocolate", "mocha", "almond", "caramel", "nude"]) {
    expect(getThreePackGallery(key).url).toBe(`/images/packs/three-cotton-shapes-${key}.webp`);
  }
});

test("unknown gallery tones use Chocolate", () => {
  expect(getThreePackGallery("missing").url).toBe("/images/packs/three-cotton-shapes-chocolate.webp");
});