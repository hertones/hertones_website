import { createFileRoute } from "@tanstack/react-router";
import PacksPage from "@/pages/Packs";

export const Route = createFileRoute("/packs")({
  head: () => ({
    meta: [
      { title: "Packs — hertones" },
      {
        name: "description",
        content:
          "More of the comfort you love, for less. Stock up on soft cotton essentials in signature skin-tone shades—thoughtfully bundled for your everyday rotation.",
      },
      { property: "og:title", content: "Packs — hertones" },
      {
        property: "og:description",
        content:
          "More of the comfort you love, for less. Stock up on soft cotton essentials in signature skin-tone shades—thoughtfully bundled for your everyday rotation.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PacksPage,
});
