import { expect, test } from "bun:test";
import { getBoyShortImage, getLocalImages, getModelImageForProduct, getPlaceholderFromProduct, resolveProductImage } from "../src/lib/productImages";

test("Nude Boy Short shopping references use the studio photo without reordering the gallery", () => {
  const url = "/images/models/boy-short-nude-product-studio.webp";
  expect(getBoyShortImage("nude")?.url).toBe(url);
  const gallery = getLocalImages("nude", "boy-short");
  expect(gallery).toHaveLength(6);
  expect(gallery?.[5]?.url).toBe(url);
  expect(gallery?.[0]?.url).toBe("/images/models/boy-short-nude-model-fullbody.webp");
  expect(getModelImageForProduct("Nude Boy Short", "nude-boy-short")?.url).toBe(url);
  expect(getPlaceholderFromProduct("Nude Boy Short", "nude-boy-short").url).toBe(url);
  expect(resolveProductImage("Nude Boy Short", "nude-boy-short", "/old-photo.jpg").url).toBe(url);
});