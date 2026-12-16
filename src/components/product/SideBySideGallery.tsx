import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import GalleryPhotoViewer from "./GalleryPhotoViewer";

interface GalleryImage {
  url: string;
  alt: string;
  framing?: "full";
  type?: "image" | "video";
}

interface SideBySideGalleryProps {
  images: GalleryImage[];
  fillSingleImage?: boolean;
}

// Desktop gallery: large photos side by side in a scrolling strip, thumbnails below.
const SideBySideGallery = ({ images, fillSingleImage = false }: SideBySideGalleryProps) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [visibleIndex, setVisibleIndex] = useState(0);
  const [canGoNext, setCanGoNext] = useState(images.length > 2);
  const stripRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const photos = images.filter((image) => image.type !== "video");
  const openPhoto = (image: GalleryImage) => setViewerIndex(photos.indexOf(image));
  const viewer = viewerIndex !== null ? <GalleryPhotoViewer photos={photos} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} /> : null;

  const goTo = (index: number) => {
    const clamped = Math.max(0, Math.min(images.length - 1, index));
    const strip = stripRef.current;
    const slide = slideRefs.current[clamped];
    if (strip && slide) strip.scrollTo({ left: slide.offsetLeft - strip.offsetLeft, behavior: "smooth" });
    setActiveIndex(clamped);
  };

  const handleScroll = () => {
    const strip = stripRef.current;
    if (!strip) return;
    setCanGoNext(strip.scrollLeft < strip.scrollWidth - strip.clientWidth - 2);
    let closest = 0;
    let best = Infinity;
    slideRefs.current.forEach((slide, i) => {
      if (!slide) return;
      const distance = Math.abs(slide.offsetLeft - strip.offsetLeft - strip.scrollLeft);
      if (distance < best) {
        best = distance;
        closest = i;
      }
    });
    setVisibleIndex(closest);
  };

  if (fillSingleImage && images.length === 1 && images[0]) {
    return (
      <><button type="button" aria-label="Enlarge photo 1" onClick={() => openPhoto(images[0]!)} data-testid="full-gallery-placeholder" className="block w-full aspect-[3/2] lg:aspect-auto lg:h-full overflow-hidden cursor-zoom-in">
        <img src={images[0].url} alt={images[0].alt} width={1080} height={1920} fetchPriority="high" className="w-full h-full object-cover object-left" />
      </button>{viewer}</>
    );
  }

  return (
    <div className="relative group h-full flex flex-col">
      <div
        ref={stripRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 flex gap-1.5 overflow-x-auto snap-x snap-mandatory scrollbar-hide"
      >
        {images.map((image, i) => (
          <div
            key={`${image.url}-${i}`}
            ref={(el) => {
              slideRefs.current[i] = el;
            }}
            className="w-[62%] lg:w-auto lg:h-full shrink-0 snap-start aspect-[9/16] bg-sand/30 overflow-hidden"
          >
            {image.type === "video" ? (
              <video src={image.url} poster={images.find((item) => item.type !== "video")?.url} aria-label={image.alt} controls muted loop playsInline preload="none" className="w-full h-full object-contain" />
            ) : <button type="button" aria-label={`Enlarge photo ${i + 1}`} onClick={() => openPhoto(image)} className="block w-full h-full cursor-zoom-in"><img
              src={image.url}
              alt={image.alt}
              width={1072}
              height={1920}
              loading={i < 3 ? "eager" : "lazy"}
              {...(i === 0 ? { fetchPriority: "high" as const } : {})}
              className={`w-full h-full ${image.framing === "full" ? "object-contain" : "object-cover"}`}
            /></button>}
          </div>
        ))}
      </div>

      {visibleIndex > 0 && (
        <button
          onClick={() => goTo(visibleIndex - 1)}
          aria-label="Previous photo"
          className="absolute left-3 top-[calc(50%-48px)] w-10 h-10 rounded-full bg-primary-foreground/85 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
        >
          <ChevronLeft className="h-4 w-4 text-espresso" />
        </button>
      )}
      {canGoNext && (
        <button
          onClick={() => goTo(visibleIndex + 1)}
          aria-label="Next photo"
          className="absolute right-3 top-[calc(50%-48px)] w-10 h-10 rounded-full bg-primary-foreground/85 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
        >
          <ChevronRight className="h-4 w-4 text-espresso" />
        </button>
      )}

      <div className="shrink-0 flex gap-3 mt-4 px-2 overflow-x-auto scrollbar-hide lg:justify-center">
        {images.map((image, i) => (
          <button
            key={`thumb-${image.url}-${i}`}
            onClick={() => goTo(i)}
            aria-label={`View photo ${i + 1}`}
            aria-current={i === activeIndex}
            className={`w-14 shrink-0 aspect-[2/3] overflow-hidden rounded-sm border transition-all ${
              i === activeIndex ? "border-espresso ring-1 ring-espresso" : "border-border opacity-60 hover:opacity-100"
            }`}
          >
            {image.type === "video" ? <span className="flex h-full items-center justify-center font-body text-xs text-foreground">Video</span> : <img src={image.url} alt="" loading="lazy" className={`w-full h-full ${image.framing === "full" ? "object-contain" : "object-cover"}`} />}
          </button>
        ))}
      </div>
      {viewer}
    </div>
  );
};

export default SideBySideGallery;
