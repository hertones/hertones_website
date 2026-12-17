import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { explainStoredSecurityReview } from "@/lib/security-explanation.server";

const inputSchema = z.object({
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  environment: z.enum(["published", "preview"]),
});
const noStore = { "Cache-Control": "no-store" };

export const Route = createFileRoute("/api/public/security/explain")({
  server: { handlers: { POST: async ({ request }) => {
    const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1] ?? "";
    if (!token) return Response.json({ ok: false }, { status: 401, headers: noStore });

    // This narrow RPC checks only the key fingerprint; it returns no key or report data.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: authorized, error: authorizationError } = await supabaseAdmin.rpc("authorize_security_site", { site_token: token });
    if (authorizationError || authorized !== true) return Response.json({ ok: false }, { status: 401, headers: noStore });

    let input: z.infer<typeof inputSchema>;
    try {
      input = inputSchema.parse(await request.json());
    } catch {
      return Response.json({ ok: false }, { status: 400, headers: noStore });
    }

    try {
      // The route accepts only a stored report identifier, never a prompt, model, or counts.
      const result = await explainStoredSecurityReview(input);
      return Response.json(result, { headers: noStore });
    } catch {
      return Response.json({ ok: false }, { status: 503, headers: noStore });
    }
  } } },
});
