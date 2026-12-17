import type { ShopifyProduct } from "./shopify";
import { ACTIVE_CUTS, ACTIVE_TONES, CUT_TO_SHOPIFY_SHAPE } from "./productCatalog";
import { getCutKeyFromTitle, getToneFromText } from "./productImages";

const titleCase = (slug: string) =>
  slug.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

/**
 * Listing pages show every cut in all six shades. The store does not carry
 * every shade yet, so a shade it lacks gets a card built from the catalog,
 * priced like the same cut's store listings and linked to that shade's page.
 * Cuts with no store listing at all are left out (there is no price to show).
 */
export function completeCutListing(products: ShopifyProduct[]): ShopifyProduct[] {
  const cutOf = (p: ShopifyProduct) => getCutKeyFromTitle(p.node.title, p.node.handle);
  const toneOf = (p: ShopifyProduct) => getToneFromText(p.node.title, p.node.handle);
  const added: ShopifyProduct[] = [];

  for (const cut of ACTIVE_CUTS) {
    const sameCut = products.filter((p) => cutOf(p) === cut.key);
    const sample = sameCut[0];
    if (!sample) continue;
    const shape = CUT_TO_SHOPIFY_SHAPE[cut.key] ?? cut.key;
    for (const tone of ACTIVE_TONES) {
      if (sameCut.some((p) => toneOf(p) === tone.key)) continue;
      const handle = `${tone.key}-${shape}`;
      added.push({
        node: {
          id: `local:${handle}`,
          title: `${tone.name} ${titleCase(shape)}`,
          description: sample.node.description,
          handle,
          priceRange: sample.node.priceRange,
          images: { edges: [] },
          variants: { edges: [] },
          options: [],
        },
      });
    }
  }
  if (added.length === 0) return products;

  // Keep the store's shade order; a shade it lacks sits just before the next
  // lighter shade the store does list (Chocolate lands between Mocha and Espresso
  // when the store runs light to dark).
  const storeTones: string[] = [];
  for (const p of products) {
    const tone = toneOf(p);
    if (tone && !storeTones.includes(tone)) storeTones.push(tone);
  }
  const toneKeys = ACTIVE_TONES.map((t) => t.key);
  const toneRank = (p: ShopifyProduct) => {
    const tone = toneOf(p);
    if (!tone) return storeTones.length + 1;
    const listed = storeTones.indexOf(tone);
    if (listed >= 0) return listed;
    const lighter = toneKeys.slice(toneKeys.indexOf(tone) + 1).find((k) => storeTones.includes(k));
    return lighter ? storeTones.indexOf(lighter) + 0.5 : storeTones.length;
  };
  const cutRank = (p: ShopifyProduct) => {
    const i = ACTIVE_CUTS.findIndex((c) => c.key === cutOf(p));
    return i < 0 ? ACTIVE_CUTS.length : i;
  };
  return [...products, ...added].sort((a, b) => toneRank(a) - toneRank(b) || cutRank(a) - cutRank(b));
}
