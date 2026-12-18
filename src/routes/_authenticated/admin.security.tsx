import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { getSecurityDashboard, runDailySecurityReview, explainSecurityReview, getSecurityTests, runSecurityTestsNow } from "@/lib/security.functions";
import { accessRedirectFor } from "@/lib/teamAccess";

export const Route = createFileRoute("/_authenticated/admin/security")({
  beforeLoad: async () => {
    try {
      await getSecurityDashboard({ data: { environment: "published" } });
    } catch (error) {
      // Only a confirmed "not an administrator" answer sends people back to the portal.
      // Any other failure falls through so the page can say what actually went wrong.
      if (accessRedirectFor(error) === "/portal") throw redirect({ to: "/portal" });
    }
  },
  component: SecurityPage,
  head: () => ({ meta: [ { title: "Security Worker | hertones" }, { name: "description", content: "Private hertones security monitoring and daily reviews." }, { name: "robots", content: "noindex, nofollow" }, { property: "og:title", content: "Security Worker | hertones" }, { property: "og:description", content: "Private security monitoring." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" } ] }),
});

function SecurityPage() {
  const [environment, setEnvironment] = useState<"published" | "preview">("published");
  const client = useQueryClient();
  const fetchDashboard = useServerFn(getSecurityDashboard);
  const runReview = useServerFn(runDailySecurityReview);
  const explainReview = useServerFn(explainSecurityReview);
  const refresh = () => client.invalidateQueries({ queryKey: ["security-dashboard"] });
  const query = useQuery({ queryKey: ["security-dashboard", environment], queryFn: () => fetchDashboard({ data: { environment } }), retry: false });
  const review = useMutation({ mutationFn: runReview, onSuccess: refresh });
  const explanation = useMutation({ mutationFn: explainReview, onSettled: refresh });
  const fetchTests = useServerFn(getSecurityTests);
  const runTests = useServerFn(runSecurityTestsNow);
  const tests = useQuery({ queryKey: ["security-tests"], queryFn: () => fetchTests(), retry: false });
  const testRun = useMutation({ mutationFn: () => runTests(), onSettled: () => client.invalidateQueries({ queryKey: ["security-tests"] }) });
  return <main className="analytics-page ops-page min-h-screen px-4 py-6 sm:px-8 sm:py-10"><div className="max-w-7xl mx-auto">
    <div className="analytics-topline"><Link to="/portal" className="inline-flex text-sm text-muted-foreground">Back to team portal</Link><span className="text-xs text-muted-foreground">Private workspace</span></div>
    <p className="mb-3 text-xs tracking-[0.2em] text-muted-foreground">hertones / security</p>
    <h1 className="font-serif text-4xl sm:text-5xl tracking-tight mb-4">Cybersecurity worker</h1>
    <p className="text-sm text-muted-foreground max-w-2xl mb-8">Records selected warning signs and prepares a daily review. It is not a firewall, a full vulnerability scanner, or a guarantee against attacks. AI can explain recorded counts but cannot change your site.</p>
    <div className="analytics-range">
      <select aria-label="Monitoring environment" value={environment} onChange={e => setEnvironment(e.target.value === "preview" ? "preview" : "published")} className="border border-border bg-background px-4 py-3 text-sm"><option value="published">Live site</option><option value="preview">Development / preview</option></select>
      <button onClick={refresh} className="border border-border px-4 py-3 text-sm">Refresh alerts</button>
      <button disabled={review.isPending || !!query.error} onClick={() => review.mutate({ data: { environment } })} className="bg-foreground text-background px-4 py-3 text-sm disabled:opacity-50">{review.isPending ? "Preparing review…" : "Prepare yesterday’s review"}</button>
    </div>
    {query.isPending ? <p>Checking monitoring…</p> : query.error ? <div role="alert" className="analytics-metric"><h2 className="font-serif text-2xl mb-2">Security access unavailable</h2><p className="text-sm">Administrator access is required, or monitoring could not be reached. This is not an all-clear.</p></div> : query.data && <>
      <section className="analytics-report ops-security-status mb-6"><h2 className="font-serif text-2xl mb-2">{query.data.current.status === "needs_review" ? "Warning signs need review" : "No selected warning threshold reached"}</h2><p className="text-sm text-muted-foreground">{query.data.current.summary}</p><p className="text-xs text-muted-foreground mt-3">Today: {query.data.today} UTC · refresh to see newly recorded alerts.</p></section>
      <div className="grid sm:grid-cols-3 gap-4 mb-10">{Object.entries(query.data.current.counts).map(([kind, count]) => <div key={kind} className="analytics-metric"><p className="text-3xl font-medium tracking-tight tabular-nums mb-3">{count}</p><p className="text-sm text-muted-foreground">{kind === "sensitive_path_probe" ? "Sensitive-path probes" : kind === "access_denied" ? "Denied requests" : "Server failures"}</p></div>)}</div>
      <h2 className="font-serif text-2xl mb-4">Daily reviews</h2>
      {!query.data.reviews.length && <p className="border border-border p-6 text-sm text-muted-foreground">No daily reviews yet. Prepare yesterday’s review or wait for the daily worker after publishing.</p>}
      {query.data.reviews.map(row => <section key={row.day} className="analytics-report mb-4"><h3 className="font-serif text-xl mb-3">{row.day} UTC</h3><p className="text-sm text-muted-foreground mb-4">Recorded counts: {JSON.stringify(row.counts)}</p>
        {row.ai_text ? <p className="whitespace-pre-wrap text-sm leading-relaxed">{row.ai_text}</p> : <button disabled={explanation.isPending || row.ai_state !== "not_requested"} onClick={() => explanation.mutate({ data: { environment, day: row.day } })} className="underline text-sm disabled:opacity-50">{row.ai_state === "running" ? "AI explanation in progress" : "Explain this review with AI"}</button>}
      </section>)}
    </>}
    <section aria-labelledby="attack-tests" className="analytics-report mt-12">
      <h2 id="attack-tests" className="font-serif text-2xl mb-2">Daily attack tests</h2>
      <p className="text-sm text-muted-foreground max-w-2xl mb-5">Once a day the worker makes a fixed set of harmless attack attempts and records whether each one was refused. A pass means that one attempt failed to get in. It is not a full penetration test by a security professional.</p>
      <button disabled={testRun.isPending} onClick={() => testRun.mutate()} className="bg-foreground text-background px-4 py-3 text-sm disabled:opacity-50 mb-6">{testRun.isPending ? "Running tests…" : "Run tests now"}</button>
      {testRun.error && <p role="alert" className="mb-4 text-sm">{testRun.error.message}</p>}
      {tests.isPending ? <p className="text-sm">Loading test results…</p> : tests.error ? <p role="alert" className="border border-border p-6 text-sm">Test results could not be loaded. This is not an all-clear.</p> : !tests.data.length ? <p className="border border-border p-6 text-sm text-muted-foreground">No tests have run yet.</p> : tests.data.map(run => <section key={run.id} className="analytics-report mb-4">
        <h3 className="font-serif text-xl mb-1">{run.target}</h3>
        <p className="text-sm text-muted-foreground mb-4">{run.failed > 0 ? `${run.failed} failed` : "None failed"} · {run.passed} passed · {run.unclear} unclear · {new Date(run.ranAt).toLocaleString()}</p>
        <ul className="space-y-3">{run.results.map(result => <li key={result.id} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 text-sm">
          <span className={result.outcome === "fail" ? "font-semibold text-destructive" : result.outcome === "unclear" ? "font-semibold" : "text-muted-foreground"}>{result.outcome === "pass" ? "Passed" : result.outcome === "fail" ? "Failed" : "Unclear"}</span>
          <span className="min-w-0"><span className="block">{result.title}</span><span className="block text-xs text-muted-foreground break-words">{result.detail}</span></span>
        </li>)}</ul>
      </section>)}
      <p className="text-xs text-muted-foreground">Not tested: guessing passwords, signing in as someone else, flooding the site, and anything that would change or delete real records. Unclear means the site gave no clear answer, so the check proves nothing either way.</p>
    </section>
    {(review.error || explanation.error) && <p role="alert" className="my-4 text-sm">{review.error?.message ?? explanation.error?.message}</p>}
    {explanation.isPending && <p role="status" className="my-4 text-sm">AI is explaining the counts. No site settings are being changed.</p>}
    <section className="mt-10 border-t border-border pt-6 text-sm text-muted-foreground space-y-3"><p>Daily reviews cover the previous UTC day. AI explanations are requested here, once per report, to avoid automatic AI charges on every event.</p><p>Coverage: sensitive-path probes, denied server requests, and server failures reaching this application. Requests blocked before reaching the app, direct sign-in-provider activity, browser-only errors, and account compromises are not covered.</p><p>Only category counts are stored or sent to AI. No visitor addresses, passwords, subscriber details, or request contents are included. Alerts stay on this private page; no alert emails are configured.</p><p>Blocking decision: Cloudflare managed protection and bounded request limits should enforce blocks. This AI worker never blocks visitors or changes firewall rules.</p></section>
  </div></main>;
}