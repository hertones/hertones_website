import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, BarChart3, ShieldCheck, Mail, LogOut, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getTeamPortal, getTeamAccess, approveTeamAccess } from "@/lib/team.functions";
import { canViewTeamSecurity, type TeamRole } from "@/lib/teamAccess";

export const Route = createFileRoute("/_authenticated/portal/")({
  component: TeamPortal,
  head: () => ({ meta: [
    { title: "hertones Ops" }, { name: "description", content: "Private access for the hertones team and manufacturer." },
    { name: "robots", content: "noindex, nofollow" }, { property: "og:title", content: "hertones Ops" },
    { property: "og:description", content: "Private hertones team access." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
});

function TeamPortal() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const getPortal = useServerFn(getTeamPortal);
  const { data, isPending, error } = useQuery({ queryKey: ["team-portal"], queryFn: () => getPortal(), retry: false });
  const admin = canViewTeamSecurity(data?.roles ?? []);
  return <main className="analytics-page ops-page min-h-screen px-4 py-6 sm:px-8 sm:py-10">
    <div className="mx-auto max-w-7xl">
      <div className="analytics-topline"><Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft size={16} aria-hidden="true" />Return to the storefront</Link><span className="inline-flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck size={14} aria-hidden="true" />Private workspace</span></div><div className="analytics-header">
        <div><p className="text-xs tracking-[0.2em] text-muted-foreground mb-3">hertones / operations</p><h1 className="font-serif text-4xl sm:text-5xl tracking-tight">Team portal<span className="text-copper">.</span></h1><p className="text-sm text-muted-foreground mt-3">Your workspace for thoughtful decisions and everyday operations.</p></div>
        <button className="analytics-live-button" onClick={async () => { await client.cancelQueries(); client.clear(); await supabase.auth.signOut(); await navigate({ to: "/auth", replace: true }); }}><LogOut size={14} aria-hidden="true" />Sign out</button>
      </div>
      {isPending ? <p className="py-10">Checking your access…</p> : error ? <p role="alert" className="py-10">We couldn’t verify your access. Please try signing in again.</p> : !data?.roles.length ? <div className="py-10"><h2 className="font-serif text-2xl mb-3">Access awaiting approval</h2><p className="text-muted-foreground">Your account is signed in, but this email has not been approved for the hertones team. No private team information is available.</p></div> : <>
        <p className="ops-access-note">Your access: {data.roles.join(", ")}. {admin ? "You can review security and approve team access." : "Your portal access does not include customer, subscriber, or security information."}</p>
        {admin ? <>
          <div className="analytics-section-title"><div><p className="analytics-eyebrow">YOUR WORKSPACE</p><h2 className="font-serif text-2xl">A clear view of your business</h2></div></div><div className="grid gap-4 md:grid-cols-3 mb-10">
            <Link to="/admin/security" className="ops-tool-card"><div className="ops-tool-icon"><ShieldCheck size={22} strokeWidth={1.5} aria-hidden="true" /><ArrowUpRight size={18} aria-hidden="true" /></div><h2 className="font-serif text-2xl mb-2">Security worker</h2><p className="text-sm text-muted-foreground">Recorded alerts, daily reviews, and read-only AI explanations.</p><span className="ops-tool-open">Open security →</span></Link>
            <Link to="/admin/subscribers" className="ops-tool-card"><div className="ops-tool-icon"><Mail size={22} strokeWidth={1.5} aria-hidden="true" /><ArrowUpRight size={18} aria-hidden="true" /></div><h2 className="font-serif text-2xl mb-2">Launch list</h2><p className="text-sm text-muted-foreground">Your private subscriber list and exports.</p><span className="ops-tool-open">Open launch list →</span></Link>
            <Link to="/portal/analytics" className="ops-tool-card"><div className="ops-tool-icon"><BarChart3 size={22} strokeWidth={1.5} aria-hidden="true" /><ArrowUpRight size={18} aria-hidden="true" /></div><h2 className="font-serif text-2xl mb-2">Analytics</h2><p className="text-sm text-muted-foreground">Live traffic, visitors, and sales activity for hertones.com.</p><span className="ops-tool-open">Open analytics →</span></Link>
          </div><ApprovedTeam />
        </> : <section className="border border-border p-8"><h2 className="font-serif text-2xl mb-3">Welcome to hertones</h2><p className="text-sm text-muted-foreground">Your private login is ready. No production documents or employee tools have been added yet.</p></section>}
      </>}
      <Link to="/" className="inline-block mt-10 text-xs text-muted-foreground">Return to the storefront</Link>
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
  return <section className="analytics-report ops-team"><p className="analytics-eyebrow">PEOPLE & PERMISSIONS</p>
    <h2 className="font-serif text-2xl mb-3 inline-flex items-center gap-2"><Users size={20} strokeWidth={1.5} aria-hidden="true" />Approved team access</h2>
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
