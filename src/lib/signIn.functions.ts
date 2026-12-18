import { createServerFn } from "@tanstack/react-start";
import { getCookie, getRequest, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { attemptPasswordSignIn, type SignInDeps } from "./signInAttempts.server";

const KNOWN_DEVICE_COOKIE = "ht_known_device";

function serverSupabase(accessToken?: string, forwarded?: Record<string, string>) {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (accessToken) h.set("Authorization", `Bearer ${accessToken}`);
        else if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        for (const [name, value] of Object.entries(forwarded ?? {})) h.set(name, value);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

/**
 * The caller's own network address, handed to the database so it can key the
 * attempt to it. The address is never stored — the database only ever keeps a
 * keyed hash of it.
 */
function callerForwarding(): Record<string, string> {
  const ip = getRequest().headers.get("cf-connecting-ip");
  return ip ? { "cf-connecting-ip": ip } : {};
}

const deps: SignInDeps = {
  async registerAttempt(email) {
    // Counted by the database, which works out the caller's own network share
    // from the address of the request. A stranger somewhere else can only ever
    // fill their own share, so nobody can pause a team member's sign-in from
    // elsewhere, and no private service key is needed on the site.
    try {
      const { data, error } = await serverSupabase(undefined, callerForwarding()).rpc("record_sign_in_attempt", {
        _email: email,
        _device_token: getCookie(KNOWN_DEVICE_COOKIE) ?? undefined,
      });
      if (error || typeof data !== "number") {
        console.error(`[sign-in] attempt count failed [${error?.code ?? "no data"}]`);
        return null;
      }
      return data;
    } catch {
      console.error("[sign-in] attempt count unavailable");
      return null;
    }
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
  async rememberDevice(email) {
    // The marker is signed by the database, so a browser cannot make one up to
    // escape the shared network count.
    try {
      const { data, error } = await serverSupabase().rpc("issue_known_device_token", { _email: email });
      if (error || typeof data !== "string") {
        console.error(`[sign-in] device marker could not be issued [${error?.code ?? "no data"}]`);
        return;
      }
      setCookie(KNOWN_DEVICE_COOKIE, data, {
        httpOnly: true,
        secure: true,
        sameSite: "none", // the preview iframe drops Lax cookies
        maxAge: 60 * 60 * 24 * 180,
        path: "/",
      });
    } catch {
      console.error("[sign-in] device could not be remembered");
    }
  },
};

/** Password sign-in routed through the server so repeated guesses for one email from one network are paused. */
export const signInWithPassword = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: z.string().trim().max(255).email(), password: z.string().min(1).max(256) }))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    return attemptPasswordSignIn(deps, data);
  });
