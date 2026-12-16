import { createFileRoute, redirect } from "@tanstack/react-router";
import PackDetailPage from "@/pages/PackDetail";
import { getPackByHandle } from "@/lib/packs";

export const Route = createFileRoute("/pack/$handle")({
  beforeLoad: ({ params }) => {
    if (params.handle === "7-pack") {
      throw redirect({ to: "/pack/$handle", params: { handle: "9-pack" }, statusCode: 301, replace: true });
    }
    if (params.handle === "10-pack") {
      throw redirect({ to: "/pack/$handle", params: { handle: "12-pack" }, statusCode: 301, replace: true });
    }
  },
  head: ({ params }) => {
    const pack = getPackByHandle(params.handle);
    const title = pack ? `${pack.title} — hertones` : "Pack — hertones";
    const description = pack?.description ?? "Choose your cut — Bikini, French Cut, or Boy Short — and every pair in your hertones pack comes in it.";
    return {
    meta: [
      { title },
      {
        name: "description",
        content: description,
      },
      { property: "og:title", content: title },
      {
        property: "og:description",
        content: description,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    };
  },
  component: PackDetailPage,
});
