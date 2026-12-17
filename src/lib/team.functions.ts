import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { validateNewsletterEmail } from "./newsletterValidation";
import { ADMIN_ACCESS_REQUIRED, TEAM_ACCESS_REQUIRED, type TeamRole } from "./teamAccess";

export { ADMIN_ACCESS_REQUIRED, TEAM_ACCESS_REQUIRED };

export const requireTeamAdmin = createMiddleware({ type: "function" })
  .middleware([requireSupabaseAuth])
  .server(async ({ context, next }) => {
    const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (error) console.error(`[team] role check failed [${error.code}]`);
    if (error || data !== true) throw new Error(ADMIN_ACCESS_REQUIRED);
    return next();
  });

export const getTeamPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("claim_team_access");
    if (error) {
      console.error(`[team] access check failed [${error.code}]`);
      throw new Error("Could not check your team access");
    }
    const roles = (data ?? []) as TeamRole[];
    if (!roles.length) throw new Error(TEAM_ACCESS_REQUIRED);
    return { roles };
  });

export const getTeamAccess = createServerFn({ method: "GET" })
  .middleware([requireTeamAdmin])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("team_access").select("email, role, created_at").order("created_at", { ascending: false }).limit(100);
    if (error) { console.error(`[team] access read failed [${error.code}]`); throw new Error("Could not load approved team access"); }
    return data ?? [];
  });

export const approveTeamAccess = createServerFn({ method: "POST" })
  .middleware([requireTeamAdmin])
  .inputValidator(z.object({ email: z.string().max(255).transform(validateNewsletterEmail), role: z.enum(["admin", "employee", "manufacturer"]) }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("team_access").insert(data);
    if (error) throw new Error(error.code === "23505" ? "This email already has approved access" : "Could not approve access");
    return { ok: true };
  });