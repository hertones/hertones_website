import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  component: ResetPassword,
  head: () => ({ meta: [ { title: "Reset Password | hertones" }, { name: "description", content: "Reset your private hertones team account password." }, { name: "robots", content: "noindex" }, { property: "og:title", content: "Reset Password | hertones" }, { property: "og:description", content: "Private account recovery." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
});

function ResetPassword() {
  const [allowed, setAllowed] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const recovery = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) setAllowed(true);
      if (event === "INITIAL_SESSION" && recovery && session) setAllowed(true);
    });
    if (recovery) supabase.auth.getSession().then(({ data }) => { if (data.session) setAllowed(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  return <main className="min-h-screen grid place-items-center bg-background px-6"><section className="max-w-sm w-full"><h1 className="font-serif text-3xl mb-4">Reset your password</h1>
    {!allowed ? <p className="text-sm text-muted-foreground mb-6">Open the password-reset link from your email. If it expired, request a new link from sign-in.</p> : <form className="space-y-4" onSubmit={async e => { e.preventDefault(); setBusy(true); const { error } = await supabase.auth.updateUser({ password }); if (!error) await supabase.rpc("clear_sign_in_attempts").then(() => undefined, () => undefined); setBusy(false); setMessage(error ? "Could not reset your password. Request a new recovery link and try again." : "Password updated. You can sign in to your team account."); }}>
      <label className="block text-sm" htmlFor="new-password">New password</label><input id="new-password" type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e => setPassword(e.target.value)} className="w-full border border-border bg-transparent p-3" /><button disabled={busy} className="bg-foreground text-background px-5 py-3 w-full">{busy ? "Updating…" : "Update password"}</button>
    </form>}
    {message && <p role="status" className="my-4 text-sm">{message}</p>}<Link to="/auth" className="inline-block mt-6 text-sm underline">Return to sign-in</Link>
  </section></main>;
}