import { expect, test } from "bun:test";
import { getBikiniImage, getLocalImages, getModelImageForProduct, getPlaceholderFromProduct, resolveProductImage } from "../src/lib/productImages";

test("Espresso Bikini references share the selected studio photograph", () => {
  const url = "/images/models/bikini-espresso-product-studio.webp";
  expect(getBikiniImage("espresso")?.url).toBe(url);
  expect(getLocalImages("espresso", "brazilian-bikini")?.at(-1)?.url).toBe(url);
  expect(getLocalImages("espresso", "brazilian-bikini")?.[0]?.url).toBe("/images/models/bikini-espresso-braids-portrait.webp");
  expect(getLocalImages("espresso", "brazilian-bikini")).toHaveLength(5);
  expect(getModelImageForProduct("Espresso Bikini", "espresso-brazilian-bikini")?.url).toBe(url);
  expect(getPlaceholderFromProduct("Espresso Bikini", "espresso-brazilian-bikini").url).toBe(url);
  expect(resolveProductImage("Espresso Bikini", "espresso-brazilian-bikini", "/old-photo.jpg").url).toBe(url);
});