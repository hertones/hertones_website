import { createFileRoute } from "@tanstack/react-router";
import PacksPage from "@/pages/Packs";

export const Route = createFileRoute("/packs")({
  head: () => ({
    meta: [
      { title: "All Shapes Pack — hertones" },
      {
        name: "description",
        content:
          "Explore the hertones All Shapes Pack: 3-Pack Cotton Essentials, 6-Pack Foundation Set, and 12-Pack The Full Kit — every pair in the cut you choose.",
      },
      { property: "og:title", content: "All Shapes Pack — hertones" },
      {
        property: "og:description",
        content:
          "Explore the hertones All Shapes Pack: 3-Pack Cotton Essentials, 6-Pack Foundation Set, and 12-Pack The Full Kit — every pair in the cut you choose.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PacksPage,
});
