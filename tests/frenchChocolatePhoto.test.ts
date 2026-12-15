import { expect, test } from "bun:test";
import { getFrenchCutImage, getLocalImages, getModelImageForProduct, getPlaceholderFromProduct, resolveProductImage } from "../src/lib/productImages";

test("French Cut Chocolate uses the studio photo for shopping and keeps its gallery position", () => {
  const url = "/images/models/french-cut-chocolate-product-studio.webp";
  expect(getFrenchCutImage("chocolate")?.url).toBe(url);
  const gallery = getLocalImages("chocolate", "high-rise-french-cut");
  expect(gallery).toHaveLength(5);
  expect(gallery?.at(-1)?.url).toBe(url);
  expect(gallery?.[0]?.url).toBe("/images/models/french-cut-chocolate-fullbody-hd.webp");
  expect(getModelImageForProduct("Chocolate French Cut", "chocolate-high-waisted")?.url).toBe(url);
  expect(getPlaceholderFromProduct("Chocolate French Cut", "chocolate-high-waisted").url).toBe(url);
  expect(resolveProductImage("Chocolate French Cut", "chocolate-high-waisted", "/old-photo.jpg").url).toBe(url);
});