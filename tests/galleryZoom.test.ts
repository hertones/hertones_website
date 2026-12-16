import { expect, test } from "bun:test";
import { clampGalleryZoom } from "../src/lib/galleryZoom";

test("photo zoom stays between the full photo and four times magnification", () => {
  expect(clampGalleryZoom(0.5)).toBe(1);
  expect(clampGalleryZoom(2)).toBe(2);
  expect(clampGalleryZoom(5)).toBe(4);
});