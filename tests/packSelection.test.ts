import { expect, test } from "bun:test";
import { getDefaultPackCutKey, matchesAllColorsSelection, matchesCustomPackSelection, pickQuickOrderPackVariant } from "../src/lib/packSelection";

test("All Colors defaults to Bikini", () => {
  expect(getDefaultPackCutKey("6-pack")).toBe("brazilian-bikini");
});
test("matching pack pages default to Bikini", () => {
  for (const handle of ["3-pack", "9-pack", "12-pack"]) {
    expect(getDefaultPackCutKey(handle)).toBe("brazilian-bikini");
  }
  expect(getDefaultPackCutKey("unknown-pack")).toBeNull();
});

const variant = { availableForSale: true, selectedOptions: [{ name: "Cut", value: "French Cut" }, { name: "Size", value: "M" }] };
test("All Colors pack requires a cut and a size", () => {
  expect(matchesAllColorsSelection(variant, "", "M")).toBe(false);
  expect(matchesAllColorsSelection(variant, "French Cut", "")).toBe(false);
});
test("only the selected cut and size may be ordered", () => {
  expect(matchesAllColorsSelection(variant, "French Cut", "M")).toBe(true);
  expect(matchesAllColorsSelection(variant, "Bikini", "M")).toBe(false);
  expect(matchesAllColorsSelection(variant, "French Cut", "XL")).toBe(false);
  expect(matchesAllColorsSelection({ ...variant, selectedOptions: [variant.selectedOptions[0]!] }, "French Cut", "M")).toBe(false);
});
test("an unavailable size cannot be ordered", () => {
  expect(matchesAllColorsSelection({ ...variant, availableForSale: false }, "French Cut", "M")).toBe(false);
});
test("tone previews do not order a single-color pack", () => {
  expect(matchesAllColorsSelection({ ...variant, selectedOptions: [...variant.selectedOptions, { name: "Tone", value: "Chocolate" }] }, "French Cut", "M")).toBe(false);
  expect(matchesAllColorsSelection({ ...variant, selectedOptions: [...variant.selectedOptions, { name: "Tone", value: "All Colors" }] }, "French Cut", "M")).toBe(true);
});


test("custom packs require the selected cut, size, and one tone", () => {
  const custom = { ...variant, selectedOptions: [...variant.selectedOptions, { name: "Tone", value: "Chocolate" }] };
  expect(matchesCustomPackSelection(custom, "French Cut", "M", "Chocolate")).toBe(true);
  expect(matchesCustomPackSelection(custom, "Bikini", "M", "Chocolate")).toBe(false);
  expect(matchesCustomPackSelection(custom, "French Cut", "XL", "Chocolate")).toBe(false);
  expect(matchesCustomPackSelection(custom, "French Cut", "M", "Nude")).toBe(false);
  expect(matchesCustomPackSelection(variant, "French Cut", "M", "Chocolate")).toBe(false);
  expect(matchesCustomPackSelection({ ...custom, availableForSale: false }, "French Cut", "M", "Chocolate")).toBe(false);
});

const quick = (tone: string | null, size: string, availableForSale = true) => ({
  availableForSale,
  selectedOptions: [{ name: "Size", value: size }, ...(tone ? [{ name: "Tone", value: tone }] : [])],
});
test("card pre-order takes the first available variant in the shown shade", () => {
  const variants = [quick("Mocha", "XS"), quick("Chocolate", "XS", false), quick("Chocolate", "S"), quick("Chocolate", "M")];
  expect(pickQuickOrderPackVariant(variants, "Chocolate")).toBe(variants[2]!);
});
test("card pre-order never orders a different shade", () => {
  expect(pickQuickOrderPackVariant([quick("Mocha", "S")], "Chocolate")).toBeNull();
});
test("All Colors card pre-order never orders a single-shade pack", () => {
  expect(pickQuickOrderPackVariant([quick("Chocolate", "S")], null)).toBeNull();
  const all = quick("All Colors", "S");
  expect(pickQuickOrderPackVariant([quick("Chocolate", "S"), all], null)).toBe(all);
});
