import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "@tanstack/react-router";
import { fetchProductByHandle } from "@/lib/shopify";
import { useCartStore } from "@/stores/cartStore";
import AnnouncementBar from "@/components/AnnouncementBar";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import FAQSection from "@/components/FAQSection";
import ProductGalleryLayout from "@/components/product/ProductGalleryLayout";
import { completeProductGallery } from "@/lib/productGallery";
import ProductAccordion from "@/components/product/ProductAccordion";
import ProductOptions from "@/components/product/ProductOptions";
import SizeChartDialog from "@/components/product/SizeChartDialog";
import { OrganicCottonFeature } from "@/components/product/OrganicCottonFeature";
import FeaturedProducts from "@/components/product/FeaturedProducts";
import { getTone } from "@/lib/productCatalog";
import { getThreePackGallery } from "@/lib/threePackGallery";
import { getMixedPackGallery } from "@/lib/mixedPackGallery";
import { matchesCustomPackSelection, getDefaultPackCutKey, matchesAllColorsSelection } from "@/lib/packSelection";
import StickyAddToCart from "@/components/product/StickyAddToCart";
import { getPackByHandle, PACK_CUTS, getCutGallery, type PackCut } from "@/lib/packs";
import { Loader2, ShoppingBag, Leaf, Truck, ChevronLeft, Heart, Sparkles, Layers } from "lucide-react";
import { toast } from "sonner";
import { buildLocalBagItem } from "@/lib/localBag";
import { trackAnalytics } from "@/lib/analyticsTracker";

const ALL_COLORS_CUT_PREVIEWS: Record<string, string> = {
  "brazilian-bikini": "/images/packs/chocolate-bikini-cut-preview.webp",
  "high-rise-french-cut": "/images/packs/chocolate-french-cut-preview.webp",
  "boy-short": "/images/packs/chocolate-boy-short-cut-preview.webp",
};

const ALL_COLORS_PHOTOS = {
  "brazilian-bikini": { url: "/images/packs/six-bikinis-overlapping.webp", name: "bikinis" },
  "high-rise-french-cut": { url: "/images/packs/six-french-cuts.webp", name: "French Cuts" },
  "boy-short": { url: "/images/packs/six-boy-shorts.webp", name: "Boy Shorts" },
};

const PackDetail = () => {
  const { handle } = useParams({ strict: false }) as { handle?: string };
  const pack = getPackByHandle(handle);
  const [selectedCut, setSelectedCut] = useState<PackCut | null>(() =>
    PACK_CUTS.find((cut) => cut.cutKey === getDefaultPackCutKey(handle)) ?? null
  );
  const [cutError, setCutError] = useState(false);
  const [activeTone, setActiveTone] = useState("chocolate");
  const [selectedSize, setSelectedSize] = useState("");
  const usesAllColorsLayout = !!handle && ["3-pack", "6-pack", "9-pack", "12-pack"].includes(handle);
  const isMixedShapePack = !!handle && ["3-pack", "9-pack", "12-pack"].includes(handle);
  const tone = getTone(activeTone);
  const addItem = useCartStore((state) => state.addItem);
  const isCartLoading = useCartStore((state) => state.isLoading);
  const addToCartRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!pack || !handle) return;
    void trackAnalytics("product_view", {
      product: handle,
      tone: handle === "6-pack" ? "All Colors" : tone?.name,
      cut: isMixedShapePack ? "Mixed Shapes" : selectedCut?.label,
    });
  }, [handle, pack]);

  if (!pack) {
    return (
      <div className="min-h-screen">
        <AnnouncementBar />
        <Navigation />
        <div className="flex flex-col items-center justify-center py-32 px-6">
          <ShoppingBag className="h-10 w-10 text-muted-foreground/30 mb-4" />
          <p className="font-display text-lg text-foreground/60 mb-2">Pack not found</p>
          <Link to="/packs" className="font-body text-sm text-accent hover:underline">
            Back to packs
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const cutPhoto = ALL_COLORS_PHOTOS[(selectedCut?.cutKey || "brazilian-bikini") as keyof typeof ALL_COLORS_PHOTOS];
  const gallery = handle === "6-pack"
    ? [{
        url: cutPhoto.url,
        alt: `Six cotton ${cutPhoto.name} side by side in Espresso, Chocolate, Mocha, Almond, Caramel and Nude`,
        framing: "full" as const,
      }]
    : handle === "3-pack" ? [getThreePackGallery(activeTone)]
    : handle === "9-pack" ? [getMixedPackGallery(9, activeTone)]
    : handle === "12-pack" ? [getMixedPackGallery(12, activeTone)]
    : usesAllColorsLayout ? [{ url: pack.image, alt: pack.title, framing: "full" as const }]
    : selectedCut ? getCutGallery(selectedCut) : [{ url: pack.image, alt: pack.title }];

  const handleAddToCart = async () => {
    if (!selectedCut) {
      setCutError(true);
      return;
    }
    if (usesAllColorsLayout && !selectedSize) return;
    try {
      const product = await fetchProductByHandle(pack.shopifyHandle);
      const variant = product?.variants?.edges?.find((v: any) => usesAllColorsLayout
        ? handle === "6-pack"
          ? matchesAllColorsSelection(v.node, selectedCut.label, selectedSize)
          : matchesCustomPackSelection(v.node, selectedCut.label, selectedSize, tone?.name ?? "")
        :
        v.node.selectedOptions.some(
          (o: any) => o.name === "Cut" && o.value === selectedCut.label
        )
      )?.node;
      if (!product) {
        // No store listing for this pack yet: keep the exact choices in the bag.
        await addItem(buildLocalBagItem({
          handle: pack.handle,
          title: pack.title,
          price: pack.price,
          image: { url: gallery[0].url, alt: gallery[0].alt },
          options: [
            { name: "Cut", value: isMixedShapePack ? null : selectedCut.label },
            { name: "Tone", value: handle === "6-pack" ? "All Colors" : usesAllColorsLayout ? tone?.name : null },
            { name: "Size", value: selectedSize },
          ],
        }));
        toast.success("Pre-Order Added to Bag", { description: pack.title });
        return;
      }
      if (!variant) {
        toast.error("Pack not available yet", {
          description: "This pack isn't quite ready for pre-order. Please check back soon.",
        });
        return;
      }
      await addItem({
        product: { node: product },
        variantId: variant.id,
        variantTitle: variant.title,
        price: variant.price,
        quantity: 1,
        selectedOptions: variant.selectedOptions || [],
      });
      toast.success("Pre-Order Added to Bag", {
        description: `${pack.title} — Cut: ${selectedCut.label}`,
      });
    } catch {
      toast.error("Something went wrong", {
        description: "We couldn't add that pack to your bag. Please try again.",
      });
    }
  };

  return (
    <div className="min-h-screen bg-ivory transition-colors duration-500" style={usesAllColorsLayout ? { backgroundColor: tone?.bgTint } : undefined}>
      <AnnouncementBar />
      <Navigation />

      <section className="pt-4 pb-12 lg:pt-4 lg:pb-16">
        {/* Breadcrumb */}
        <div className="px-4 mb-4 max-w-6xl mx-auto lg:hidden">
          <Link
            to="/packs"
            className="inline-flex items-center gap-0.5 font-body text-[10px] font-light text-muted-foreground/60 hover:text-foreground transition-colors"
          >
            <ChevronLeft className="h-3 w-3" /> Back to packs
          </Link>
        </div>

        {/* Mobile: title + price above image */}
        <div className="px-4 lg:hidden mb-3">
          <div className="flex items-center gap-2 mb-1">
            <h1 className="font-display text-2xl font-medium text-espresso">
              {pack.title}
            </h1>
            {!usesAllColorsLayout && <span className="text-[10px] tracking-[0.15em] uppercase font-body border border-border rounded-full px-3 py-1 text-muted-foreground">
              {pack.badge}
            </span>}
          </div>
          <p className="font-display text-lg text-espresso">{pack.price}</p>
        </div>

        <ProductGalleryLayout images={usesAllColorsLayout ? gallery : completeProductGallery(gallery, pack.title)} fillSingleImage={usesAllColorsLayout}>
            {/* Desktop: title + price */}
            <div className="hidden lg:flex items-center gap-3 mb-2">
              <h1 className="font-display text-3xl lg:text-4xl font-medium text-espresso">
                {pack.title}
              </h1>
              {!usesAllColorsLayout && <span className="text-[10px] tracking-[0.15em] uppercase font-body border border-border rounded-full px-3 py-1 text-muted-foreground">
                {pack.badge}
              </span>}
            </div>
            <p className="hidden lg:block font-display text-xl text-espresso mb-5">{pack.price}</p>

            {!usesAllColorsLayout && <p className="font-body text-sm text-muted-foreground leading-relaxed mb-6">
              {pack.description}
            </p>}

            {/* Cut selection */}
            {!isMixedShapePack && <div className={usesAllColorsLayout ? "mb-5" : undefined}>
              <h2 className="font-body text-[11px] tracking-[0.2em] uppercase text-muted-foreground mb-3">
                {usesAllColorsLayout ? <>Cut — <span className="normal-case tracking-normal">{selectedCut?.label ?? "Bikini"}</span></> : "Cut"}
              </h2>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Cut">
                {PACK_CUTS.map((cut) => {
                  const selected = selectedCut?.label === cut.label;
                  return (
                    <button
                      key={cut.label}
                      type="button"
                      role="radio"
                      aria-label={cut.label}
                      aria-checked={selected}
                      onClick={() => {
                        setSelectedCut(cut);
                        setCutError(false);
                        void trackAnalytics("cut_selected", { cut: cut.label, tone: handle === "6-pack" ? "All Colors" : tone?.name, product: handle });
                      }}
                      className={usesAllColorsLayout ? `aspect-[4/5] rounded-sm border-2 overflow-hidden transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${selected ? "border-foreground" : "border-transparent hover:border-foreground/40"}` : `rounded-lg border overflow-hidden flex flex-col transition-all ${
                        selected
                          ? "border-accent ring-2 ring-accent/40"
                          : "border-border hover:border-accent/40"
                      }`}
                    >
                      {usesAllColorsLayout ? <img
                        src={ALL_COLORS_CUT_PREVIEWS[cut.cutKey]}
                        alt=""
                        className="w-full h-full object-contain"
                        decoding="async"
                      /> : <div className="aspect-square overflow-hidden bg-oat">
                        <img
                          src={cut.thumbnail.url}
                          alt={cut.thumbnail.alt}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>}
                      {!usesAllColorsLayout && <span
                        className={`py-2 font-body text-xs tracking-wide text-center ${
                          selected ? "text-accent font-medium" : "text-foreground/80"
                        }`}
                      >
                        {cut.label}
                      </span>}
                    </button>
                  );
                })}
              </div>
              {!usesAllColorsLayout && <p className="font-body text-xs font-light leading-relaxed text-muted-foreground mt-3">
                All pieces in your pack come in your chosen cut.
              </p>}
              {cutError && !selectedCut && (
                <p className="font-body text-xs text-destructive mt-2">
                  Please choose a cut to continue.
                </p>
              )}
            </div>}

            {usesAllColorsLayout && <>
              <ProductOptions
                currentTone={activeTone}
                selectedSize={selectedSize}
                onToneChange={(toneKey) => {
                  setActiveTone(toneKey);
                  void trackAnalytics("tone_selected", { tone: getTone(toneKey)?.name, cut: isMixedShapePack ? "Mixed Shapes" : selectedCut?.label, product: handle });
                }}
                onSizeChange={setSelectedSize}
                showTones={handle !== "6-pack"}
              />
              <p className="font-body text-xs text-muted-foreground mt-2">{handle === "6-pack" ? "All six tones are included. Choose one size for every pair." : isMixedShapePack ? "Choose a tone and size for your pack." : "Choose a cut, tone and size for your pack."}</p>
            </>}

            {/* Pre-Order CTA */}
            <button
              ref={addToCartRef}
              onClick={handleAddToCart}
              disabled={isCartLoading || !selectedCut || (usesAllColorsLayout && !selectedSize)}
              className="w-full h-11 mt-6 bg-accent/20 text-accent font-body text-sm tracking-wider rounded-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              style={usesAllColorsLayout ? { backgroundColor: tone?.hex, color: tone?.textColor } : undefined}
            >
              {isCartLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : !selectedCut ? (
                "Select a Cut"
              ) : usesAllColorsLayout && !selectedSize ? (
                "Pick a Size"
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  {`Pre-Order Now — ${pack.price}`}
                </>
              )}
            </button>
            {usesAllColorsLayout && <div className="mt-3 flex justify-start"><SizeChartDialog /></div>}

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-3 mt-6 pt-6 border-t border-border">
              <div className="text-center">
                <Layers className="h-4 w-4 text-accent mx-auto mb-1.5" />
                <p className="font-body text-[10px] tracking-wide uppercase text-muted-foreground">
                  Cotton Led
                </p>
              </div>
              <div className="text-center">
                <Leaf className="h-4 w-4 text-accent mx-auto mb-1.5" />
                <p className="font-body text-[10px] tracking-wide uppercase text-muted-foreground">
                  Cotton
                </p>
              </div>
              <div className="text-center">
                <Truck className="h-4 w-4 text-accent mx-auto mb-1.5" />
                <p className="font-body text-[10px] tracking-wide uppercase text-muted-foreground">
                  Free Ship $75+
                </p>
              </div>
            </div>

            {/* Why You'll Love It */}
            <div className="mt-6 pt-6 border-t border-border">
              <h3 className="font-body text-[11px] tracking-[0.2em] uppercase text-foreground mb-3">
                Why You'll Love It
              </h3>
              <ul className="space-y-1.5">
                {[
                  { icon: Layers, text: "Cotton-focused construction with material transparency" },
                  { icon: Heart, text: "Soft, breathable cotton designed for everyday comfort" },
                  { icon: Sparkles, text: "Considered body-tone shades made to disappear against skin" },
                ].map(({ icon: Icon, text }, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-accent shrink-0" />
                    <span className="font-body text-xs text-muted-foreground">{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Accordion sections */}
            <div className="mt-6 mb-2">
              <ProductAccordion description={pack.description} />
            </div>
        </ProductGalleryLayout>
      </section>

      {usesAllColorsLayout && <><OrganicCottonFeature /><FeaturedProducts currentHandle={pack.shopifyHandle} /></>}

      {/* FAQ */}
      <FAQSection />

      <Footer />

      {/* Sticky mobile CTA */}
      <StickyAddToCart
        productTitle={pack.title}
        price={pack.price.replace("$", "")}
        onAddToCart={handleAddToCart}
        isLoading={isCartLoading}
        isAvailable={true}
        hasSizeSelected={!!selectedCut && (!usesAllColorsLayout || !!selectedSize)}
        triggerRef={addToCartRef as React.RefObject<HTMLButtonElement>}
        selectPrompt={!selectedCut ? "Select a Cut" : "Pick a Size"}
      />
    </div>
  );
};

export default PackDetail;
