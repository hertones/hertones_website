import type { LocalImage } from "./productImages";

/** Preserve real media; placeholder photographs bring sparse galleries to four. */
export function completeProductGallery(images: LocalImage[], title: string): LocalImage[] {
  const gallery = [...images];
  const photoCount = images.filter((image) => image.type !== "video").length;
  for (let i = photoCount; i < 4; i += 1) {
    gallery.push({
      url: "/images/products/gallery-placeholder.svg",
      alt: `${title} — Photo placeholder ${i + 1}`,
      framing: "full",
    });
  }
  return gallery;
}
