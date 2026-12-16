import { expect, test } from "bun:test";
import { getDefaultPackCutKey, matchesAllColorsSelection, matchesCustomPackSelection } from "../src/lib/packSelection";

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
