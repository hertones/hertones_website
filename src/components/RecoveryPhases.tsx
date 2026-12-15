import { useEffect, useRef, useState } from "react";
import { Layers, Ruler, Leaf } from "lucide-react";
import { useScrollReveal } from "@/hooks/useScrollReveal";

const CONSTRUCTION_IMAGE = "/images/products/caramel-bikini-construction.webp";

const phases = [
  {
    icon: Ruler,
    eyebrow: "Thoughtful Construction",
    title: "Designed Around the Body",
    description: "Flattering silhouettes, smooth seams, and thoughtfully placed support come together for a fit that feels secure without feeling restrictive.",
  },
  {
    icon: Layers,
    eyebrow: "Material Transparency",
    title: "Cotton Without the Fine Print",
    description: "Made from 100% organic cotton, with a naturally soft knit and carefully finished seams. Honest materials for what you wear closest to your skin.",
  },
  {
    icon: Leaf,
    eyebrow: "100% Organic Cotton",
    title: "The Foundation of Softness",
    description: "Soft, breathable organic cotton creates a naturally comfortable foundation designed for everyday wear, movement, and life in your own skin.",
  },
];

const RecoveryPhases = () => {
  const { ref: revealRef, isVisible } = useScrollReveal(0.1);
  const [isMobile, setIsMobile] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  const productRef = useRef<HTMLImageElement>(null);
  const [activePhase, setActivePhase] = useState(0);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // A single photographic image avoids fetching and swapping hundreds of frames.
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const stickyHeight = (section.firstElementChild as HTMLElement | null)?.offsetHeight ?? window.innerHeight;
      const distance = Math.max(1, section.offsetHeight - stickyHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / distance));
      setActivePhase(progress < 112 / 215 ? 0 : progress < 188 / 215 ? 1 : 2);
      if (productRef.current) {
        const ease = Math.sin(progress * Math.PI);
        productRef.current.style.transform = motion.matches
          ? "none"
          : `translate3d(0, ${-12 * ease}px, 0) rotate(${-3 + progress * 6}deg) scale(${1 + ease * 0.08})`;
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section
      ref={(el: HTMLDivElement | null) => {
        (sectionRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
        (revealRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
      }}
      id="why-it-feels-different"
      className="relative px-4 mb-24 scroll-mt-20"
      style={{ height: isMobile ? "220vh" : "320vh" }}
    >
      <div className="sticky top-16 h-[calc(100dvh-4rem)] flex flex-col items-start justify-start md:justify-center pt-4 md:pt-8 pb-4 md:pb-8">
        <h2 className={`shrink-0 self-stretch font-display text-4xl md:text-6xl lg:text-7xl leading-[1.2] font-semibold text-left mb-4 mx-4 md:mx-8 py-2 bg-gradient-to-r from-accent via-espresso to-accent bg-clip-text text-transparent transition-all duration-[800ms] ease-out ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-80 translate-y-4'}`}>
          Why It Feels Different
        </h2>
        <div className={`w-full mx-auto rounded-2xl overflow-hidden bg-card shadow-lg transition-all duration-[800ms] ease-out flex-1 min-h-0 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-90 translate-y-3'}`} style={{ transitionDelay: isVisible ? '100ms' : '0ms' }}>
          <div className="grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)] md:grid-rows-1 md:grid-cols-[1fr_2fr] gap-0 h-full">
            {/* Left column — text */}
            <div
              className="relative flex flex-col items-start justify-start p-6 md:p-12 lg:p-16 min-h-[14rem] md:min-h-0 md:h-full overflow-hidden"
            >
              {phases.map((phase, i) => (
                <div
                  key={i}
                  className="absolute inset-0 flex flex-col items-start justify-start p-6 pt-10 md:p-12 md:pt-14 lg:p-16 lg:pt-16 [@media(max-height:760px)]:p-8 [@media(max-height:760px)]:pt-8 transition-all duration-500 ease-out"
                  style={{
                    opacity: activePhase === i ? 1 : 0,
                    transform: activePhase === i ? "translateY(0)" : activePhase > i ? "translateY(-20px)" : "translateY(20px)",
                    pointerEvents: activePhase === i ? "auto" : "none",
                  }}
                >
                  <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-accent/10 flex items-center justify-center mb-4 md:mb-5 [@media(max-height:760px)]:mb-3">
                    <phase.icon className="h-5 w-5 md:h-6 md:w-6 text-accent" />
                  </div>
                  <p className="text-xs tracking-[0.25em] uppercase text-muted-foreground font-body mb-2 md:mb-3">
                    {phase.eyebrow}
                  </p>
                  <h2 className="font-display text-xl md:text-3xl lg:text-5xl font-medium text-foreground leading-tight mb-3 md:mb-4 [@media(max-height:760px)]:text-2xl [@media(max-height:760px)]:mb-2">
                    {phase.title}
                  </h2>
                  <p className="font-body text-sm md:text-base text-muted-foreground leading-relaxed max-w-none [@media(max-height:760px)]:text-sm">
                    {phase.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Scroll-driven photography keeps the complete garment in view. */}
            <div className="relative h-full min-h-0 overflow-hidden flex items-center justify-center bg-background p-5 md:p-8 lg:p-12">
              <img
                ref={productRef}
                src={CONSTRUCTION_IMAGE}
                alt="Caramel Bikini — realistic cotton texture and stitched construction"
                width={1536}
                height={1024}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-contain will-change-transform motion-reduce:will-change-auto"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default RecoveryPhases;
