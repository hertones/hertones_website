import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getTeamPortal } from "@/lib/team.functions";
import { accessRedirectFor } from "@/lib/teamAccess";

export const Route = createFileRoute("/_authenticated/portal")({
  beforeLoad: async () => {
    try {
      await getTeamPortal();
    } catch (error) {
      // Only a confirmed "this email is not on the team" answer sends people to the storefront.
      // Any other failure falls through so the page can say what actually went wrong.
      if (accessRedirectFor(error) === "/") throw redirect({ to: "/" });
    }
  },
  component: () => <Outlet />,
});
