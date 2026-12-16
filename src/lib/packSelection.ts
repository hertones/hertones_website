interface PackVariant {
  availableForSale: boolean;
  selectedOptions: { name: string; value: string }[];
}

/** Only All Colors starts with Bikini selected; other packs still require a choice. */
export function getDefaultPackCutKey(handle?: string): string | null {
  return handle === "6-pack" ? "brazilian-bikini" : null;
}

/** All Colors previews never select a single-tone order; cut and size must match. */
export function matchesAllColorsSelection(variant: PackVariant, cut: string, size: string): boolean {
  if (!cut || !size || !variant.availableForSale) return false;
  const option = (name: string) => variant.selectedOptions.find((item) => item.name === name)?.value;
  return option("Cut") === cut && option("Size") === size &&
    variant.selectedOptions.every((item) => ["Cut", "Size"].includes(item.name) ||
      (["Tone", "Color", "Colour"].includes(item.name) && item.value.toLowerCase() === "all colors"));
}