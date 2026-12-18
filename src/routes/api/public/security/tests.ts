import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { z } from "zod";

export const Route = createFileRoute("/api/public/security/tests")({
  server: { handlers: { POST: async ({ request }) => {
    const authFailure = await authenticateCronRequest(request);
    if (authFailure) return authFailure;
    try {
      z.object({ kind: z.literal("tests") }).parse(await request.json());
    } catch { return new Response("Invalid request", { status: 400 }); }
    try {
      const { runSecurityTests } = await import("@/lib/security-tests.server");
      await runSecurityTests();
      return Response.json({ ok: true });
    } catch {
      return Response.json({ ok: false }, { status: 503 });
    }
  } } },
});
