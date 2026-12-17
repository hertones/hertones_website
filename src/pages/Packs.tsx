import { Link } from "@tanstack/react-router";
import { useState } from "react";
import AnnouncementBar from "@/components/AnnouncementBar";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { PACKS, type Pack } from "@/lib/packs";
import { ACTIVE_TONES } from "@/lib/productCatalog";
import { getThreePackGallery } from "@/lib/threePackGallery";
import { getMixedPackGallery } from "@/lib/mixedPackGallery";

const DEFAULT_PACK_TONE = "chocolate";

const PackListingCard = ({ pack, index }: { pack: Pack; index: number }) => {
  const [selectedTone, setSelectedTone] = useState<string | null>(pack.handle === "6-pack" ? null : DEFAULT_PACK_TONE);
  const [hoveredTone, setHoveredTone] = useState<string | null>(null);
  const previewTone = hoveredTone ?? selectedTone;
  const allColors = pack.handle === "6-pack";
  const title = pack.title;
  const cardPrefix = pack.handle === "3-pack" ? "three-cotton-shapes" : pack.handle === "9-pack" ? "9-cotton-shapes" : "12-cotton-shapes";
  const previewPhoto = (tone: string) => {
    const gallery = pack.handle === "3-pack"
      ? getThreePackGallery(tone)
      : getMixedPackGallery(pack.handle === "9-pack" ? 9 : 12, tone);
    return { url: `/images/packs/${cardPrefix}-card-${tone}.webp`, alt: gallery.alt };
  };

  return (
    <article className="min-w-0 flex flex-col overflow-hidden rounded-xl border border-border bg-[#EAE7DC]" aria-label={title}>
      <Link to="/pack/$handle" params={{ handle: pack.handle }} aria-label={`Shop ${title}`} className="group relative block aspect-square overflow-hidden bg-[#EAE7DC] focus-visible:outline-2 focus-visible:outline-accent focus-visible:-outline-offset-2">
        {allColors && <img src="/images/packs/six-colors-card.webp" alt={title} width={640} height={640} loading={index < 3 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105" />}
        {!allColors && ACTIVE_TONES.map((tone) => {
          const photo = previewPhoto(tone.key);
          return <img key={tone.key} src={photo.url} alt={photo.alt} width={1200} height={1600} loading={index < 3 && tone.key === DEFAULT_PACK_TONE ? "eager" : "lazy"} fetchPriority={index === 0 && tone.key === DEFAULT_PACK_TONE ? "high" : "auto"} decoding="async" aria-hidden={previewTone !== tone.key} className={`absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105 ${previewTone === tone.key ? "visible" : "invisible"}`} />;
        })}
        <span className="absolute top-3 left-3 rounded-full bg-background/95 px-3 py-1.5 font-body text-[10px] uppercase tracking-[0.12em] text-accent">
          {allColors ? "Limited Time" : pack.badge}
        </span>
        <span className="absolute bottom-3 right-3 h-9 px-4 bg-espresso text-primary-foreground text-xs font-body tracking-wide rounded-sm opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-all duration-300 flex items-center gap-1.5">
          Pre-Order Now
        </span>
      </Link>
      <div className="px-4 md:px-6 pt-4 pb-5 md:pb-6 flex flex-1 flex-col">
        <Link to="/pack/$handle" params={{ handle: pack.handle }} className="text-espresso hover:text-accent transition-colors">
          <h2 className="font-display text-sm md:text-base font-medium leading-snug">{title}</h2>
        </Link>
        <p className="mt-1 font-body text-sm text-muted-foreground">{pack.price}</p>
        {!allColors && (
          <div className="mt-4">
            <p className="font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-2.5">
              {previewTone ? ACTIVE_TONES.find((tone) => tone.key === previewTone)?.name : "Cotton essentials"}
            </p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Preview pack tone">
              {ACTIVE_TONES.map((tone) => (
                <button key={tone.key} type="button" aria-label={`Preview ${tone.name}`} aria-pressed={selectedTone === tone.key} onMouseEnter={() => setHoveredTone(tone.key)} onMouseLeave={() => setHoveredTone(null)} onFocus={() => setHoveredTone(tone.key)} onBlur={() => setHoveredTone(null)} onClick={() => setSelectedTone(tone.key)} className={`size-6 rounded-full border border-border outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent ${previewTone === tone.key ? "outline-1 outline-espresso" : ""}`} style={{ backgroundColor: tone.hex }} />
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
};

const Packs = () => {
  return (
    <div className="min-h-screen bg-ivory">
      <AnnouncementBar />
      <Navigation />

      <section className="pt-10 pb-14 md:py-16 px-4 md:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8 md:mb-12">
            <p className="text-xs tracking-[0.25em] uppercase text-accent font-body mb-3">Everyday Essentials</p>
            <h1 className="font-display text-3xl md:text-5xl font-medium text-espresso tracking-tight mb-3">
              Packs
            </h1>
            <p className="font-body text-sm md:text-base text-muted-foreground max-w-xl mx-auto">
              More of the comfort you love, for less. Stock up on soft cotton essentials in signature skin-tone shades—thoughtfully bundled for your everyday rotation.
            </p>
          </div>

          <div className="grid auto-rows-fr grid-cols-2 md:grid-cols-3 gap-x-4 md:gap-x-6 gap-y-10">
            {PACKS.map((pack, index) => <PackListingCard key={pack.handle} pack={pack} index={index} />)}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Packs;
