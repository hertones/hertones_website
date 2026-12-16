export function clampGalleryZoom(value: number) {
  return Math.min(4, Math.max(1, value));
}