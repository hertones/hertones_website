import type { CartItem } from "./shopify";
import { getToneFromText } from "./productImages";
import { getTone, renameCut } from "./productCatalog";

/**
 * Bag lines for products that have no store listing yet (packs, Slip Dress and
 * shades the store does not carry). They live only in the browser's bag so the
 * shopper sees exactly what they chose; they cannot be checked out.
 */
const LOCAL_PREFIX = "local:";

export interface LocalBagSelection {
  /** Product address on the site, e.g. "chocolate-brazilian-bikini" or "3-pack". */
  handle: string;
  title: string;
  /** Displayed price, "$48" or 18 or "18.00". */
  price: string | number;
  image: { url: string; alt: string };
  /** The choices shown on the page, in display order. Empty values are dropped. */
  options: Array<{ name: string; value: string | null | undefined }>;
}

export function isLocalBagItem(variantId: string): boolean {
  return variantId.startsWith(LOCAL_PREFIX);
}

export function parseDisplayPrice(price: string | number): string {
  const amount = typeof price === "number" ? price : parseFloat(String(price).replace(/[^0-9.]/g, ""));
  return (Number.isFinite(amount) ? amount : 0).toFixed(2);
}

export function buildLocalBagItem(selection: LocalBagSelection): Omit<CartItem, "lineId"> {
  const options = selection.options
    .filter((o): o is { name: string; value: string } => !!o.value)
    .map((o) => ({ name: o.name, value: o.value }));
  const amount = parseDisplayPrice(selection.price);
  const price = { amount, currencyCode: "USD" };
  // One line per exact combination, so a different size or shade is never merged.
  const variantId = `${LOCAL_PREFIX}${selection.handle}:${options.map((o) => `${o.name}=${o.value}`).join("|")}`;
  return {
    product: {
      node: {
        id: `${LOCAL_PREFIX}${selection.handle}`,
        title: selection.title,
        description: "",
        handle: selection.handle,
        priceRange: { minVariantPrice: price },
        images: { edges: [{ node: { url: selection.image.url, altText: selection.image.alt } }] },
        variants: { edges: [] },
        options: [],
      },
    } as CartItem["product"],
    variantId,
    variantTitle: options.map((o) => o.value).join(" / "),
    price,
    quantity: 1,
    selectedOptions: options,
    localImage: selection.image,
  };
}

/** Name shown in Your Bag: the site's own shade and cut names, never the store's legacy ones. */
export function bagLineTitle(title: string, handle?: string | null): string {
  const cut = renameCut(title);
  if (cut === title) return title;
  const tone = getTone(getToneFromText(title, handle) ?? "");
  return tone ? `${tone.name} ${cut}` : title;
}

/** Choices shown in Your Bag; the store's hidden Flow option is not a shopper choice. */
export function bagLineOptions(options: Array<{ name: string; value: string }>): string {
  return options.filter((o) => o.name !== "Flow").map((o) => o.value).join(" · ");
}
