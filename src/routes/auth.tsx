import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  ssr: false,
  component: AuthPage,
  head: () => ({
    meta: [
      { title: "Team Sign In | hertones" },
      { name: "description", content: "Private sign-in for approved Hertones admins, employees, and the manufacturer." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Team Sign In | hertones" },
      { property: "og:description", content: "Private sign-in for the hertones team." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/portal" });
    });
  }, [navigate]);

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [confirmation, setConfirmation] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const creds = { email: email.trim(), password };
    const { data, error } =
      mode === "signin"
        ? await supabase.auth.signInWithPassword(creds)
        : await supabase.auth.signUp({
            ...creds,
            options: { emailRedirectTo: `${window.location.origin}/auth` },
          });
    setBusy(false);
    if (error) {
      toast.error("Could not sign in or create the account. Check your details and try again.");
      return;
    }
    if (mode === "signup") {
      if (!data.session) {
        setConfirmation(true);
        return;
      }
    }
    navigate({ to: "/portal" });
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm">
        <h1 className="font-serif text-3xl mb-2">{mode === "signin" ? "Team sign in" : "Create account"}</h1>
        <p className="text-sm text-muted-foreground mb-8">Private portal for approved Hertones admins, employees, and the manufacturer. Creating an account does not grant team access.</p>
        {confirmation && <p role="status" className="border border-border p-4 text-sm mb-6">Check your inbox to confirm your email, then sign in. Team access is available only for approved email addresses.</p>}
        <form onSubmit={submit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            aria-label="Email"
            autoComplete="email"
            maxLength={255}
            className="w-full border border-border bg-transparent px-4 py-3 text-sm outline-none focus:border-foreground"
          />
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            aria-label="Password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            className="w-full border border-border bg-transparent px-4 py-3 text-sm outline-none focus:border-foreground"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-foreground text-background py-3 text-sm tracking-wide disabled:opacity-60"
          >
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>
          <button
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="w-full text-xs underline text-muted-foreground"
          >
            {mode === "signin" ? "Create an account" : "I already have an account"}
          </button>
        </form>
      </div>
    </main>
  );

}
