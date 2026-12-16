import { getTone } from "./productCatalog";

/** All three shapes share the shopper's selected tone. */
export function getThreePackGallery(toneKey: string) {
  const tone = getTone(toneKey);
  const key = tone && tone.key !== "champagne" ? tone.key : "chocolate";
  return {
    url: `/images/packs/three-cotton-shapes-${key}.webp`,
    alt: `Bikini, French Cut and Boy Short arranged diagonally in ${getTone(key)?.name ?? "Chocolate"} organic cotton`,
    framing: "full" as const,
  };
}