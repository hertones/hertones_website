import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { validateNewsletterEmail } from "./newsletterValidation";

function publicSupabase() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const subscribeEmail = createServerFn({ method: "POST" })
  .inputValidator((input: { email: string; preference?: string; source?: string; firstName?: string }) => {
    const email = validateNewsletterEmail(input?.email);
    const preference = String(input?.preference ?? "everything").slice(0, 64);
    const source = String(input?.source ?? "homepage_popup").slice(0, 64);
    const firstName = String(input?.firstName ?? "").trim().slice(0, 64);
    return { email, preference, source, firstName };
  })
  .handler(async ({ data }) => {
    const { upsertBrevoContact, brevoContactExists } = await import("./brevo.server");
    const { issueSignupReceipt } = await import("./analyticsApi.server");
    // Lets the visitor's browser report this signup to analytics; never fails the signup.
    const receipt = () => {
      try { return issueSignupReceipt(); } catch { return ""; }
    };

    // Brevo's contact list is the single source of truth for duplicates.
    // This runs before any Brevo write or welcome email.
    const existsInBrevo = await brevoContactExists(data.email);
    // An email that is already on the list gets the same answer as a new one,
    // so the form cannot be used to look up who is subscribed.
    if (existsInBrevo === true) return { ok: true as const, analyticsReceipt: receipt() };
    if (existsInBrevo === null) {
      // Could not reach Brevo — fail safe rather than risk a duplicate welcome email.
      return { ok: false as const };
    }

    // Local record only mirrors the signup; never treat it as a duplicate
    // (Brevo already said this is a new contact).
    const { error } = await publicSupabase()
      .from("newsletter_subscribers")
      .insert({ email: data.email, preference: data.preference, source: data.source });

    if (error && error.code !== "23505") {
      console.error(`[newsletter] insert failed [${error.code}]`);
    }

    await upsertBrevoContact({
      email: data.email,
      preference: data.preference,
      source: data.source,
      firstName: data.firstName || null,
    });
    // Welcome email is sent by Brevo automation workflow #4 ("Welcome message"),
    // triggered by the contact being added to the list above. No direct send here.

    return { ok: true as const, analyticsReceipt: receipt() };
  });

// Optional text-message signup is paused until the visitor's email ownership
// can be verified. A public email-and-phone form must never update a contact.
