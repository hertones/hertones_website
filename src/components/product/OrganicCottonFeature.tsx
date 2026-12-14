import { Leaf, Wind, Sprout, Heart } from "lucide-react";
const cottonTexture = { url: "/images/organic-cotton-texture.webp" };

const BENEFITS = [
  {
    icon: Wind,
    title: "Breathable All Day",
    text: "Natural fibers let air move freely, keeping you cool, dry and comfortable from morning to night.",
  },
  {
    icon: Heart,
    title: "Gentle on Sensitive Skin",
    text: "Grown without harsh pesticides or chemical finishes, so only soft, clean fabric touches your most delicate skin.",
  },
  {
    icon: Sprout,
    title: "Better for the Planet",
    text: "Organic farming uses less water and keeps soil healthy, comfort that feels good and does good.",
  },
];

export function OrganicCottonFeature() {
  return (
    <section className="hidden lg:block px-6 py-10">
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-sm">
        <img src={cottonTexture.url} alt="" aria-hidden="true" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-espresso/25" />
        <div className="relative px-12 py-12 text-white">
          <Leaf className="h-6 w-6" strokeWidth={1.25} />
          <h2 className="mt-4 font-serif text-3xl">100% Organic Cotton</h2>
          <p className="mt-3 text-base text-white/90">Pure comfort, naturally.</p>
          <div className="mt-10 grid grid-cols-3 gap-6">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-3 rounded-sm bg-white/20 p-5 backdrop-blur-md">
                <Icon className="mt-1 h-4 w-4 shrink-0" strokeWidth={1.5} />
                <div className="min-w-0">
                  <h3 className="text-base">{title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/90">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
