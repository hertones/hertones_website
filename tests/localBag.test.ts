import { expect, test } from "bun:test";
import { bagLineOptions, bagLineTitle, buildLocalBagItem, isLocalBagItem, parseDisplayPrice } from "../src/lib/localBag";

const image = { url: "/images/packs/three-cotton-shapes-chocolate.webp", alt: "3-Pack" };

test("a bag line carries exactly the chosen product, shade, size and price", () => {
  const item = buildLocalBagItem({
    handle: "3-pack", title: "3 PACK COTTON ESSENTIALS", price: "$48", image,
    options: [{ name: "Cut", value: null }, { name: "Tone", value: "Chocolate" }, { name: "Size", value: "M" }],
  });
  expect(item.product.node.title).toBe("3 PACK COTTON ESSENTIALS");
  expect(item.price.amount).toBe("48.00");
  expect(item.selectedOptions).toEqual([{ name: "Tone", value: "Chocolate" }, { name: "Size", value: "M" }]);
  expect(item.localImage).toEqual(image);
  expect(isLocalBagItem(item.variantId)).toBe(true);
});

test("a different shade or size is a separate bag line", () => {
  const make = (tone: string, size: string) => buildLocalBagItem({
    handle: "3-pack", title: "3 PACK", price: 48, image,
    options: [{ name: "Tone", value: tone }, { name: "Size", value: size }],
  }).variantId;
  expect(make("Chocolate", "M")).toBe(make("Chocolate", "M"));
  expect(make("Chocolate", "M")).not.toBe(make("Nude", "M"));
  expect(make("Chocolate", "M")).not.toBe(make("Chocolate", "L"));
});

test("store lines are not treated as local, and prices parse from display text", () => {
  expect(isLocalBagItem("gid://shopify/ProductVariant/1")).toBe(false);
  expect(parseDisplayPrice("$50.00")).toBe("50.00");
  expect(parseDisplayPrice(18)).toBe("18.00");
});

test("the bag names store lines with the site's shade and cut names", () => {
  expect(bagLineTitle("Espresso High Waisted", "espresso-high-waisted")).toBe("Espresso French Cut");
  expect(bagLineTitle("Mocha Brazilian Bikini", "mocha-brazilian-bikini")).toBe("Mocha Bikini");
  expect(bagLineTitle("Chocolate Boy Short", "chocolate-boy-short")).toBe("Chocolate Boy Short");
  expect(bagLineTitle("3 PACK COTTON ESSENTIALS", "3-pack")).toBe("3 PACK COTTON ESSENTIALS");
  expect(bagLineTitle("Tonya Slip Dress", "slip-dress")).toBe("Tonya Slip Dress");
});

test("the bag shows the shopper's choices without the hidden Flow option", () => {
  expect(bagLineOptions([{ name: "Flow", value: "Medium" }, { name: "Size", value: "M" }])).toBe("M");
});
