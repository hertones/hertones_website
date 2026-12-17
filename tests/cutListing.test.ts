import { describe, expect, test } from "bun:test";
import { completeCutListing } from "../src/lib/cutListing";
import { getCutKeyFromTitle, getToneFromText } from "../src/lib/productImages";
import type { ShopifyProduct } from "../src/lib/shopify";

const store = (tone: string, shape: string, title: string, amount: string): ShopifyProduct => ({
  node: {
    id: `gid://${tone}-${shape}`, title: `${tone} ${title}`, description: "", handle: `${tone}-${shape}`,
    priceRange: { minVariantPrice: { amount, currencyCode: "USD" } },
    images: { edges: [] }, variants: { edges: [] }, options: [],
  },
});
const STORE = ["ivory", "sand", "caramel", "mocha", "espresso"].flatMap((t) => [
  store(t, "brazilian-bikini", "Brazilian Bikini", "18.0"),
  store(t, "high-waisted", "High Waisted", "19.0"),
  store(t, "boy-short", "Boy Short", "21.0"),
]);

describe("cut listing", () => {
  test("each cut is listed in all six colors", () => {
    const all = completeCutListing(STORE);
    for (const cut of ["brazilian-bikini", "high-rise-french-cut", "boy-short"]) {
      const tones = all
        .filter((p) => getCutKeyFromTitle(p.node.title, p.node.handle) === cut)
        .map((p) => getToneFromText(p.node.title, p.node.handle))
        .sort();
      expect(tones).toEqual(["almond", "caramel", "chocolate", "espresso", "mocha", "nude"]);
    }
  });

  test("the added Chocolate cards open the Chocolate pages at the cut's price", () => {
    const added = completeCutListing(STORE).filter((p) => p.node.id.startsWith("local:"));
    expect(added.map((p) => [p.node.handle, p.node.priceRange.minVariantPrice.amount])).toEqual([
      ["chocolate-brazilian-bikini", "18.0"],
      ["chocolate-high-waisted", "19.0"],
      ["chocolate-boy-short", "21.0"],
    ]);
  });

  test("store cards keep their order, with Chocolate between Mocha and Espresso", () => {
    const bikinis = completeCutListing(STORE)
      .filter((p) => p.node.handle.endsWith("brazilian-bikini"))
      .map((p) => p.node.handle.split("-")[0]);
    expect(bikinis).toEqual(["ivory", "sand", "caramel", "mocha", "chocolate", "espresso"]);
  });
});
