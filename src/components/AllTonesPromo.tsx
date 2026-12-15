import { useScrollReveal } from "@/hooks/useScrollReveal";
import { getBikiniImage, getFrenchCutImage, getBoyShortImage } from "@/lib/productImages";

// One tone shown in all three cuts, so the photos tell the pack's story.
const PACK_TONE = "mocha";
const silhouettes = [
  { label: "Bikini", image: getBikiniImage(PACK_TONE) },
  { label: "French Cut", image: getFrenchCutImage(PACK_TONE) },
  { label: "Boy Short", image: getBoyShortImage(PACK_TONE) },
];

const AllTonesPromo = () => {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section ref={ref} className="pt-4 pb-16 md:py-16 px-3 md:px-6 bg-ivory">
      <div className="max-w-6xl md:max-w-xl lg:max-w-3xl mx-auto">
        <div
          className={`rounded-xl overflow-hidden bg-espresso transition-all duration-800 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
        >
          {/* Shared layout: three-photo strip above centered copy on every screen. */}
          <div className="flex flex-col">
            <div className="grid grid-cols-3 gap-px">
              {silhouettes.map(({ label, image }, index) => (
                <figure key={label} className="group relative aspect-[3/4] overflow-hidden">
                  {image && (
                    <img
                      src={image.url}
                      alt={image.alt}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      loading="lazy"
                      width={900}
                      height={1200}
                    />
                  )}
                  <figcaption className="absolute inset-x-0 bottom-0 bg-linear-to-t from-espresso/80 to-transparent px-2 pt-10 pb-3 text-center">
                    <span className="block font-body text-[10px] tracking-[0.2em] uppercase text-ivory/70">
                      0{index + 1}
                    </span>
                    <span className="block font-display text-sm md:text-lg text-ivory">
                      {label}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <div className="px-6 py-8 md:py-10 text-center">
              <span className="inline-block font-body text-[11px] tracking-[0.25em] uppercase text-ivory/70 mb-3">
                Limited Time
              </span>
              <h2 className="font-display text-3xl md:text-4xl font-medium text-ivory mb-3">
                All Shapes Pack
              </h2>
              <p className="font-body text-sm text-ivory/75 max-w-xs mx-auto mb-6">
                One tone, three silhouettes. Find the cut that feels like yours.
              </p>
              <a
                href="https://hertones.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center w-full md:max-w-sm h-11 bg-ivory text-espresso font-body text-sm tracking-wide rounded-sm hover:bg-ivory/90 transition-colors font-medium"
              >
                Shop the All Shapes Pack
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AllTonesPromo;
