import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Eye, EyeOff } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { signInWithPassword } from "@/lib/signIn.functions";
import { signInPauseMessage } from "@/lib/signInPause";

export const Route = createFileRoute("/auth")({
  ssr: false,
  component: AuthPage,
  head: () => ({
    meta: [
      { title: "Team Sign In | hertones" },
      { name: "description", content: "Private sign-in for approved hertones admins, employees, and the manufacturer." },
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
  const signIn = useServerFn(signInWithPassword);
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
  const [showPassword, setShowPassword] = useState(false);

  const resetPassword = async () => {
    if (!email.trim()) { toast.error("Enter your email first."); return; }
    setBusy(true);
    await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    toast.success("If this account can receive a reset email, check your inbox.");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const creds = { email: email.trim(), password };
    if (mode === "signin") {
      // Sign-in goes through the site's server so repeated guesses are counted and paused.
      let failure = "Could not sign in right now. Please try again in a moment.";
      try {
        const result = await signIn({ data: creds });
        if (result.status === "ok") {
          const { error } = await supabase.auth.setSession(result.session);
          if (!error) {
            setBusy(false);
            navigate({ to: "/portal" });
            return;
          }
        } else if (result.status === "paused") {
          failure = signInPauseMessage(result.retryAfterSeconds);
        } else if (result.status === "invalid") {
          failure = "Could not sign in. Check your details and try again.";
        }
      } catch {
        // keep the generic message
      }
      setBusy(false);
      toast.error(failure);
      return;
    }
    const { data, error } = await supabase.auth.signUp({
      ...creds,
      options: { emailRedirectTo: `${window.location.origin}/auth` },
    });
    setBusy(false);
    if (error) {
      toast.error("Could not create the account. Team accounts need an email the hertones team has approved.");
      return;
    }
    if (!data.session) {
      setConfirmation(true);
      return;
    }
    navigate({ to: "/portal" });
  };

  return (
    <main className="team-login min-h-screen flex flex-col bg-background">
      <header className="team-login-banner relative flex flex-col items-center justify-end pb-10 pt-20 overflow-hidden text-primary-foreground">
        <p className="relative font-serif font-bold text-4xl tracking-tight">hertones</p>
        <p className="relative text-sm font-medium tracking-widest uppercase mt-1 opacity-80">Operations Hub</p>
      </header>
      <section className="team-login-panel relative z-10 flex-1 -mt-6 rounded-t-3xl bg-background px-6 pt-8 pb-8">
      <div className="w-full max-w-sm mx-auto">
        <h1 className="font-serif text-xl font-semibold mb-1">{mode === "signin" ? "Welcome back" : "Create account"}</h1>
        <p className="text-sm text-muted-foreground mb-6">{mode === "signin" ? "Sign in to your operations account." : "Confirm your email to continue. Team access requires approval."}</p>
        {confirmation && <p role="status" className="border border-border p-4 text-sm mb-6">Check your inbox to confirm your email, then sign in. Team access is available only for approved email addresses.</p>}
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2"><label className="block text-sm font-medium" htmlFor="team-email">Email</label>
          <input
            id="team-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@hertones.com"
            aria-label="Email"
            autoComplete="email"
            maxLength={255}
            className="w-full h-12 rounded-xl border border-border bg-transparent px-3 text-base outline-none focus:border-primary placeholder:text-muted-foreground"
          /></div>
          <div className="space-y-2"><label className="block text-sm font-medium" htmlFor="team-password">Password</label>
          <div className="relative"><input
            id="team-password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            aria-label="Password"
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            className="w-full h-12 rounded-xl border border-border bg-transparent pl-3 pr-12 text-base outline-none focus:border-primary placeholder:text-muted-foreground"
          /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-muted-foreground">{showPassword ? <EyeOff className="w-5 h-5" aria-hidden="true" /> : <Eye className="w-5 h-5" aria-hidden="true" />}</button></div></div>
          <button
            type="submit"
            disabled={busy}
            className="w-full h-12 bg-primary text-primary-foreground text-base font-semibold disabled:opacity-60 rounded-xl"
          >
            {busy ? "Please wait…" : mode === "signin" ? "Sign In" : "Create Account"}
          </button>
          {mode === "signin" && <button type="button" disabled={busy} onClick={resetPassword} className="w-full text-sm text-muted-foreground pt-1">Forgot password?</button>}
          <button
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="w-full text-sm text-muted-foreground pt-2"
          >
            {mode === "signin" ? "Don't have an account? Create one" : "Already have an account? Sign in"}
          </button>
        </form>
        <p className="text-center text-[11px] text-muted-foreground opacity-60 pt-8">hertones · Internal Use Only</p>
      </div>
      </section>
    </main>
  );

}
