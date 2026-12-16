import { getTone } from "./productCatalog";

/** Fixed all-shape packs share one tone across every piece. */
export function getMixedPackGallery(count: 9 | 12, toneKey: string) {
  const tone = getTone(toneKey);
  const key = tone && tone.key !== "champagne" ? tone.key : "chocolate";
  const perShape = count / 3;
  return {
    url: `/images/packs/${count}-cotton-shapes-wide-${key}.webp`,
    alt: `${perShape} Bikinis, ${perShape} French Cuts and ${perShape} Boy Shorts in ${getTone(key)?.name ?? "Chocolate"} organic cotton`,
    framing: "full" as const,
  };
}