import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { cronDoorResponse } from "@/lib/security-worker.server";
import { z } from "zod";

export const Route = createFileRoute("/api/public/security/daily")({
  server: { handlers: { POST: async ({ request }) => {
    const unconfigured = cronDoorResponse(process.env);
    if (unconfigured) return unconfigured;
    const authFailure = await authenticateCronRequest(request);
    if (authFailure) return authFailure;
    try {
      z.object({ kind: z.literal("daily") }).parse(await request.json());
    } catch { return new Response("Invalid request", { status: 400 }); }
    try {
      const { snapshotSecurityDay } = await import("@/lib/security-worker.server");
      await snapshotSecurityDay("published");
      return Response.json({ ok: true });
    } catch {
      return Response.json({ ok: false }, { status: 503 });
    }
  } } },
});