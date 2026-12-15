import type { ReactNode, Ref } from "react";
import SideBySideGallery from "./SideBySideGallery";
import type { LocalImage } from "@/lib/productImages";

interface ProductGalleryLayoutProps {
  images: LocalImage[];
  children: ReactNode;
  galleryRef?: Ref<HTMLDivElement>;
  fillSingleImage?: boolean;
}

/** One French Cut Chocolate gallery/details layout across every product. */
export default function ProductGalleryLayout({ images, children, galleryRef, fillSingleImage = false }: ProductGalleryLayoutProps) {
  return (
    <div data-testid="product-gallery-layout" className="mx-auto lg:grid lg:w-full lg:pr-6 lg:h-[calc(100vh-8rem)] lg:grid-cols-[minmax(0,2.7fr)_minmax(300px,1fr)] lg:gap-8">
      <div ref={galleryRef} className="lg:h-full lg:min-h-0 relative scroll-mt-24">
        <div className="lg:h-full"><SideBySideGallery key={images.map((image) => image.url).join("|")} images={images} fillSingleImage={fillSingleImage} /></div>
      </div>
      <div data-testid="product-details-panel" className="px-4 mt-4 lg:mt-0 lg:h-full lg:overflow-y-auto lg:pl-1.5 lg:pr-2 scrollbar-hide">
        {children}
      </div>
    </div>
  );
}
