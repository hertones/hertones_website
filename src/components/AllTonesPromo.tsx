import { useScrollReveal } from "@/hooks/useScrollReveal";
const allShapesFan = "/images/all-shapes-fan.jpg";
const AllTonesPromo = () => {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section ref={ref} className="pt-2 pb-6 md:pt-4 md:pb-10 px-5 md:px-10 bg-ivory">
      {/* One shared block: photo above the copy on phones, copy left and photo right from tablet up. */}
      <div
        className={`max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 items-center gap-8 md:gap-12 lg:gap-20 transition-all duration-800 ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}
      >
        <div className="order-2 md:order-1 text-center">
          <p className="font-body text-sm text-foreground mb-4 md:mb-6">Limited Time:</p>
          <h2 className="font-display text-3xl md:text-4xl lg:text-5xl font-medium text-espresso leading-tight mb-5 md:mb-7">
            All Shapes Pack
          </h2>
          <p className="font-body text-base lg:text-lg text-foreground max-w-md mx-auto mb-7 md:mb-9">
            Boy Short, Bikini &amp; Classic Brief — one tone, three silhouettes.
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
        <div className="order-1 md:order-2 aspect-square w-full max-w-md md:max-w-none mx-auto overflow-hidden rounded-sm">
          <img
            src={allShapesFan}
            alt="hertones Cotton underwear fanned out across body-tone shades"
            className="w-full h-full object-cover"
            loading="lazy"
            width={1024}
            height={1024}
          />
        </div>
      </div>
    </section>
  );
};

export default AllTonesPromo;
