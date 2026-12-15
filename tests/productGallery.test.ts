import { describe, expect, test } from "bun:test";
import { completeProductGallery } from "../src/lib/productGallery";
import { ACTIVE_CUTS, ACTIVE_TONE_KEYS } from "../src/lib/productCatalog";
import { getLocalImages } from "../src/lib/productImages";

describe("product gallery photographs", () => {
  test("an empty gallery gets four labeled local placeholders", () => {
    const gallery = completeProductGallery([], "Test product");
    expect(gallery).toHaveLength(4);
    expect(gallery.every((image) => image.url === "/images/products/gallery-placeholder.svg" && image.alt.includes("Photo placeholder"))).toBe(true);
  });
  test("videos are preserved but do not count as photographs", () => {
    const media = [{ url: "/videos/turn.mp4", alt: "Turn", type: "video" as const }];
    const gallery = completeProductGallery(media, "Test product");
    expect(gallery).toHaveLength(5);
    expect(gallery[0]).toEqual(media[0]);
    expect(media).toHaveLength(1);
  });
  test("a two-photo slip dress gallery gets only two placeholders", () => {
    const photos = [{ url: "/images/front.webp", alt: "Front" }, { url: "/images/detail.webp", alt: "Detail" }];
    const gallery = completeProductGallery(photos, "Tonya Slip Dress");
    expect(gallery).toHaveLength(4);
    expect(gallery.slice(0, 2)).toEqual(photos);
    expect(gallery.slice(2).every((image) => image.alt.includes("Photo placeholder"))).toBe(true);
  });
  for (const cut of ACTIVE_CUTS) {
    for (const tone of ACTIVE_TONE_KEYS) {
      test(`${cut.name} ${tone} retains every real photo and has at least four photographs`, () => {
        const original = getLocalImages(tone, cut.key) || [];
        const gallery = completeProductGallery(original, `${tone} ${cut.name}`);
        expect(gallery.filter((image) => image.type !== "video").length).toBeGreaterThanOrEqual(4);
        expect(gallery.slice(0, original.length)).toEqual(original);
        expect(gallery.length).toBe(original.length + Math.max(0, 4 - original.filter((image) => image.type !== "video").length));
      });
    }
  }
});
