import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { attemptPasswordSignIn, type SignInDeps } from "./signInAttempts.server";

function serverSupabase(accessToken?: string) {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (accessToken) h.set("Authorization", `Bearer ${accessToken}`);
        else if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

const deps: SignInDeps = {
  async registerAttempt(email) {
    const { data, error } = await serverSupabase().rpc("register_sign_in_attempt", { _email: email });
    if (error || typeof data !== "number") {
      console.error(`[sign-in] attempt count failed [${error?.code ?? "no data"}]`);
      return null;
    }
    return data;
  },
  async verifyPassword(email, password) {
    const { data, error } = await serverSupabase().auth.signInWithPassword({ email, password });
    if (data.session) return { access_token: data.session.access_token, refresh_token: data.session.refresh_token };
    const status = error?.status ?? 0;
    if (status >= 400 && status < 500 && status !== 429) return "invalid";
    console.error(`[sign-in] password check failed [${status}]`);
    return "error";
  },
  async clearAttempts(accessToken) {
    const { error } = await serverSupabase(accessToken).rpc("clear_sign_in_attempts");
    if (error) console.error(`[sign-in] attempt reset failed [${error.code}]`);
  },
};

/** Password sign-in routed through the server so repeated guesses for one email are paused. */
export const signInWithPassword = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: z.string().trim().max(255).email(), password: z.string().min(1).max(256) }))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    return attemptPasswordSignIn(deps, data);
  });
