import { useScrollReveal } from "@/hooks/useScrollReveal";
const packSixImage = "/images/pack-6.webp";
const AllTonesPromo = () => {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section ref={ref} className="pt-8 pb-6 md:pt-10 md:pb-10 px-5 md:px-10 bg-ivory">
      {/* One shared block: copy above the photo on phones, copy left and photo right from tablet up. */}
      <div
        className={`max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-[2fr_3fr] items-center gap-8 md:gap-12 lg:gap-20 transition-all duration-800 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
      >
        <div className="text-center">
          <p className="font-body text-xs tracking-[0.25em] uppercase text-accent mb-4 md:mb-6">Limited Time:</p>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-medium text-espresso leading-tight mb-5 md:mb-7">
            6-Pack All Colors
          </h2>
          <p className="font-body text-base lg:text-lg text-foreground max-w-md mx-auto mb-7 md:mb-9">
            Boy Short, Bikini &amp; French Cut — six tones, one fit that disappears under everything. Bundle pricing + free shipping, while it lasts.
          </p>
          <a
            href="https://hertones.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block font-body text-base text-foreground underline underline-offset-4 hover:text-accent transition-colors"
          >
            Shop Now
          </a>
        </div>
        <div className="aspect-square w-full overflow-hidden rounded-sm">
          <img
            src={packSixImage}
            alt="Six pairs of hertones cotton underwear in body-tone shades, stacked from darkest to lightest"
            className="w-full h-full object-cover"
            loading="lazy"
            width={1080}
            height={1350}
          />
        </div>
      </div>
    </section>
  );
};

export default AllTonesPromo;
