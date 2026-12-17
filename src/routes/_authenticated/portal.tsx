import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getTeamPortal, getTeamAccess, approveTeamAccess } from "@/lib/team.functions";
import { accessRedirectFor, canViewTeamSecurity, type TeamRole } from "@/lib/teamAccess";

export const Route = createFileRoute("/_authenticated/portal")({
  beforeLoad: async () => {
    try {
      await getTeamPortal();
    } catch (error) {
      // Only a confirmed "this email is not on the team" answer sends people to the storefront.
      // Any other failure falls through so the page can say what actually went wrong.
      if (accessRedirectFor(error) === "/") throw redirect({ to: "/" });
    }
  },
  component: TeamPortal,
  head: () => ({ meta: [
    { title: "Private Portal | hertones" }, { name: "description", content: "Private access for the hertones team and manufacturer." },
    { name: "robots", content: "noindex, nofollow" }, { property: "og:title", content: "Private Portal | hertones" },
    { property: "og:description", content: "Private hertones team access." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
});

function TeamPortal() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const getPortal = useServerFn(getTeamPortal);
  const { data, isPending, error } = useQuery({ queryKey: ["team-portal"], queryFn: () => getPortal(), retry: false });
  const admin = canViewTeamSecurity(data?.roles ?? []);
  return <main className="min-h-screen bg-background px-6 py-16">
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap justify-between gap-4 border-b border-border pb-8">
        <div><p className="text-xs tracking-[0.2em] text-muted-foreground mb-3">hertones · private workspace</p><h1 className="font-serif text-4xl">Team portal</h1></div>
        <button className="text-sm underline" onClick={async () => { await client.cancelQueries(); client.clear(); await supabase.auth.signOut(); await navigate({ to: "/auth", replace: true }); }}>Sign out</button>
      </div>
      {isPending ? <p className="py-10">Checking your access…</p> : error ? <p role="alert" className="py-10">We couldn’t verify your access. Please try signing in again.</p> : !data?.roles.length ? <div className="py-10"><h2 className="font-serif text-2xl mb-3">Access awaiting approval</h2><p className="text-muted-foreground">Your account is signed in, but this email has not been approved for the hertones team. No private team information is available.</p></div> : <>
        <p className="my-8 text-sm text-muted-foreground">Your access: {data.roles.join(", ")}. {admin ? "You can review security and approve team access." : "Your portal access does not include customer, subscriber, or security information."}</p>
        {admin ? <>
          <div className="grid gap-4 sm:grid-cols-2 mb-10">
            <Link to="/admin/security" className="border border-border p-6"><h2 className="font-serif text-2xl mb-2">Security worker</h2><p className="text-sm text-muted-foreground">Recorded alerts, daily reviews, and read-only AI explanations.</p></Link>
            <Link to="/admin/subscribers" className="border border-border p-6"><h2 className="font-serif text-2xl mb-2">Launch list</h2><p className="text-sm text-muted-foreground">Your private subscriber list and exports.</p></Link>
            <Link to="/portal/analytics" className="border border-border p-6"><h2 className="font-serif text-2xl mb-2">Analytics</h2><p className="text-sm text-muted-foreground">Live traffic, visitors, and sales activity for hertones.com.</p></Link>
          </div><ApprovedTeam />
        </> : <section className="border border-border p-8"><h2 className="font-serif text-2xl mb-3">Welcome to hertones</h2><p className="text-sm text-muted-foreground">Your private login is ready. No production documents or employee tools have been added yet.</p></section>}
      </>}
      <Link to="/" className="inline-block mt-10 text-sm underline text-muted-foreground">Return to the storefront</Link>
    </div>
  </main>;
}

function ApprovedTeam() {
  const client = useQueryClient();
  const fetchAccess = useServerFn(getTeamAccess);
  const approve = useServerFn(approveTeamAccess);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("employee");
  const access = useQuery({ queryKey: ["team-access"], queryFn: () => fetchAccess(), retry: false });
  const mutation = useMutation({ mutationFn: approve, onSuccess: () => { setEmail(""); client.invalidateQueries({ queryKey: ["team-access"] }); } });
  return <section className="border border-border p-6">
    <h2 className="font-serif text-2xl mb-3">Approved team access</h2>
    <p className="text-sm text-muted-foreground mb-6">Approve an email, then share the /auth sign-in address. They create their own account and confirm their email. No invitation email is sent automatically.</p>
    <form className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]" onSubmit={(e) => { e.preventDefault(); mutation.mutate({ data: { email, role } }); }}>
      <input aria-label="Team email" type="email" required maxLength={255} value={email} onChange={e => setEmail(e.target.value)} className="min-w-0 border border-border bg-transparent px-3 py-3 text-sm" placeholder="Team email" />
      <select aria-label="Access role" value={role} onChange={e => setRole(e.target.value as TeamRole)} className="border border-border bg-background px-3 py-3 text-sm"><option value="employee">Employee</option><option value="manufacturer">Manufacturer</option><option value="admin">Administrator</option></select>
      <button disabled={mutation.isPending} className="bg-foreground text-background px-5 py-3 text-sm disabled:opacity-50">{mutation.isPending ? "Approving…" : "Approve access"}</button>
    </form>
    {mutation.error && <p role="alert" className="mt-3 text-sm">{mutation.error.message}</p>}
    {mutation.isSuccess && <p role="status" className="mt-3 text-sm">Access approved. Share the sign-in address with your team member.</p>}
    {access.error ? <p role="alert" className="mt-6 text-sm">Approved access could not be loaded.</p> : <ul className="mt-6 divide-y divide-border">{access.data?.map(row => <li key={row.email} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="break-all">{row.email}</span><span className="text-muted-foreground">{row.role}</span></li>)}</ul>}
    <p className="text-xs text-muted-foreground mt-4">Showing up to 100 approved emails. Manufacturers and employees cannot view this list.</p>
  </section>;
}