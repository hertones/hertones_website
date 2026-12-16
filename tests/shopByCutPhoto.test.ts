import { describe, expect, test } from "bun:test";
import { getModelImageForProduct } from "../src/lib/productImages";

describe("Shop by Cut card photo", () => {
  test("Caramel Boy Short card uses a photo, never a gallery video", () => {
    const photo = getModelImageForProduct("Boy Short | Caramel", "caramel-boy-short");
    expect(photo).not.toBeNull();
    expect(photo?.type).not.toBe("video");
    expect(photo?.url.endsWith(".mp4")).toBe(false);
  });
});
