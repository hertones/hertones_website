interface PackVariant {
  availableForSale: boolean;
  selectedOptions: { name: string; value: string }[];
}

/** Matching pack pages start with Bikini selected. */
export function getDefaultPackCutKey(handle?: string): string | null {
  return handle && ["3-pack", "6-pack", "9-pack", "12-pack"].includes(handle) ? "brazilian-bikini" : null;
}

/** All Colors previews never select a single-tone order; cut and size must match. */
export function matchesAllColorsSelection(variant: PackVariant, cut: string, size: string): boolean {
  if (!cut || !size || !variant.availableForSale) return false;
  const option = (name: string) => variant.selectedOptions.find((item) => item.name === name)?.value;
  return option("Cut") === cut && option("Size") === size &&
    variant.selectedOptions.every((item) => ["Cut", "Size"].includes(item.name) ||
      (["Tone", "Color", "Colour"].includes(item.name) && item.value.toLowerCase() === "all colors"));
}

/** A custom pack orders only the exact displayed cut, tone, and size. */
export function matchesCustomPackSelection(variant: PackVariant, cut: string, size: string, tone: string): boolean {
  if (!cut || !size || !tone || !variant.availableForSale) return false;
  const option = (name: string) => variant.selectedOptions.find((item) => item.name === name)?.value;
  return option("Cut") === cut && option("Size") === size &&
    (option("Tone") ?? option("Color") ?? option("Colour")) === tone;
}

/**
 * Quick order from a Packs card, like the Shop cards: the first available variant,
 * but only one in the shade the card shows (or All Colors for the six-tone pack).
 */
export function pickQuickOrderPackVariant<T extends PackVariant>(variants: T[], tone: string | null): T | null {
  const shade = (variant: T) => {
    const option = variant.selectedOptions.find((item) => ["Tone", "Color", "Colour"].includes(item.name));
    return option?.value ?? null;
  };
  return variants.find((variant) => {
    if (!variant.availableForSale) return false;
    const value = shade(variant);
    return tone ? value === tone : value === null || value.toLowerCase() === "all colors";
  }) ?? null;
}
