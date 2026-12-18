import { createFileRoute } from "@tanstack/react-router";
import HomePage from "@/pages/Index";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "preload", as: "image", href: "/images/hero-0.webp", fetchPriority: "high" }],
    meta: [
      { title: "hertones | Women’s Intimates and Organic Cotton Underwear" },
      {
        name: "description",
        content:
          "Period-proof, leakproof underwear designed in six skin-tone shades. Comfort that disappears into you.",
      },
      { property: "og:title", content: "hertones | Women’s Intimates and Organic Cotton Underwear" },
      {
        property: "og:description",
        content:
          "Period-proof, leakproof underwear designed in six skin-tone shades. Comfort that disappears into you.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});
