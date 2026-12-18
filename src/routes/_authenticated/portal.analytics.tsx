import { createFileRoute, Link, redirect, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, BarChart3, CalendarDays, Download, Eye, Fingerprint, Layers, Radio, ShieldCheck, Timer, Users, MousePointerClick, Pause, Play } from "lucide-react";
import { z } from "zod";
import { getAnalyticsAccess, getAnalyticsDashboard, getAnalyticsRealtime } from "@/lib/analytics.functions";
import { accessRedirectFor } from "@/lib/teamAccess";
import { resolveAnalyticsRange, type AnalyticsRange } from "@/lib/analytics";
import AnalyticsAccess from "@/components/AnalyticsAccess";
import { toCsv } from "@/lib/csv";
import { deliverFile } from "@/lib/fileDownload";

const searchSchema = z.object({
  range: z.string().default("30").catch("30"),
  from: z.string().optional(),
  to: z.string().optional(),
  compare: z.boolean().default(false).catch(false),
});

function dashboardOptions(range: AnalyticsRange) {
  return queryOptions({
    queryKey: ["analytics-dashboard", range.start, range.end],
    queryFn: () => getAnalyticsDashboard({ data: range }),
  });
}

export const Route = createFileRoute("/_authenticated/portal/analytics")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => ({ range: search.range, from: search.from, to: search.to }),
  beforeLoad: async () => {
    try {
      await getAnalyticsAccess();
    } catch (error) {
      if (accessRedirectFor(error) === "/portal") throw redirect({ to: "/portal" });
    }
  },
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(dashboardOptions(resolveAnalyticsRange(deps.range, deps.from, deps.to))),
  pendingComponent: () => <main className="min-h-screen bg-background px-6 py-16"><p>Loading analytics…</p></main>,
  errorComponent: AnalyticsError,
  notFoundComponent: () => <main className="min-h-screen bg-background px-6 py-16"><h1 className="font-serif text-3xl">Analytics not found</h1></main>,
  component: AnalyticsPage,
  head: () => ({ meta: [
    { title: "Analytics | hertones Portal" },
    { name: "description", content: "Private admin analytics for hertones traffic, visitors and sales activity." },
    { name: "robots", content: "noindex, nofollow" },
    { property: "og:title", content: "Analytics | hertones Portal" },
    { property: "og:description", content: "Private hertones analytics." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});

function AnalyticsError({ error }: ErrorComponentProps) {
  const router = useRouter();
  return <main className="min-h-screen bg-background px-6 py-16"><div role="alert" className="max-w-2xl mx-auto border border-border p-6"><h1 className="font-serif text-3xl mb-3">Analytics unavailable</h1><p className="text-sm text-muted-foreground mb-4">{error instanceof Error ? error.message : "The report could not be loaded."}</p><button className="border border-border px-4 py-2 text-sm" onClick={() => router.invalidate()}>Try again</button></div></main>;
}

type Column = { key: string; label: string };

function downloadReport(name: string, rows: Record<string, unknown>[], columns: Column[]) {
  const csv = toCsv(rows, columns.map((column) => column.key));
  void deliverFile(new Blob([csv], { type: "text/csv;charset=utf-8" }), `hertones-${name}.csv`);
}

function ReportSection({ id, title, description, rows, columns }: {
  id: string;
  title: string;
  description?: string;
  rows: Record<string, unknown>[];
  columns: Column[];
}) {
  return <section className="analytics-report min-w-0" aria-labelledby={`${id}-heading`}>
    <div className="flex flex-wrap justify-between items-start gap-3 mb-4"><div><h2 id={`${id}-heading`} className="text-lg font-medium tracking-tight">{title}</h2>{description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}</div><button type="button" disabled={!rows.length} onClick={() => downloadReport(id, rows, columns)} className="analytics-export disabled:opacity-40"><Download size={14} aria-hidden="true" />Export CSV</button></div>
    {rows.length ? <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr className="border-b border-border">{columns.map((column) => <th key={column.key} className="py-2 pr-4 font-medium whitespace-nowrap">{column.label}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index} className="border-b border-border last:border-0">{columns.map((column) => <td key={column.key} className="py-3 pr-4 break-words">{String(row[column.key] ?? "—")}</td>)}</tr>)}</tbody></table></div> : <div className="analytics-empty"><BarChart3 size={24} strokeWidth={1.3} aria-hidden="true" /><p className="text-sm">No data for this period.</p><p className="text-xs">Activity will appear here as visitors explore your site.</p></div>}
  </section>;
}

const number = (value: number) => new Intl.NumberFormat("en-US").format(value ?? 0);
const duration = (seconds: number) => `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;

function AnalyticsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const range = resolveAnalyticsRange(search.range, search.from, search.to);
  const { data } = useSuspenseQuery(dashboardOptions(range));
  const [liveUpdates, setLiveUpdates] = useState(false);
  useEffect(() => { setLiveUpdates(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const live = useQuery({
    queryKey: ["analytics-realtime"],
    queryFn: () => getAnalyticsRealtime(),
    initialData: data.realtime,
    refetchInterval: liveUpdates ? 15_000 : false,
  });

  const setPreset = (preset: string) => navigate({ search: (previous) => ({ ...previous, range: preset }), replace: true });
  const setCustom = (field: "from" | "to", value: string) => navigate({ search: (previous) => ({ ...previous, range: "custom", [field]: value }), replace: true });
  const summary = data.summary;
  const previous = data.previous_summary;
  const overview: { key: keyof typeof summary; label: string; format?: (value: number) => string; suffix?: string }[] = [
    { key: "visitors", label: "Visitors" },
    { key: "sessions", label: "Sessions" },
    { key: "page_views", label: "Page views" },
    { key: "average_session_seconds", label: "Average session", format: duration },
    { key: "bounce_rate", label: "Bounce rate", suffix: "%" },
    { key: "conversion_rate", label: "Conversion rate", suffix: "%" },
  ];
  const overviewRows = overview.map((metric) => ({ metric: metric.label, current: summary[metric.key], previous: previous[metric.key] }));
  overviewRows.push(
    { metric: "New visitors", current: summary.new_visitors, previous: previous.new_visitors },
    { metric: "Returning visitors", current: summary.returning_visitors, previous: previous.returning_visitors },
  );

  const funnelRows = [
    { step: "Product view", sessions: data.funnel.product_views, drop_off: 0 },
    { step: "Add to bag", sessions: data.funnel.add_to_cart, drop_off: Math.max(0, data.funnel.product_views - data.funnel.add_to_cart) },
    { step: "Checkout started", sessions: data.funnel.checkout_started, drop_off: Math.max(0, data.funnel.add_to_cart - data.funnel.checkout_started) },
    { step: "Purchase", sessions: data.funnel.purchases, drop_off: Math.max(0, data.funnel.checkout_started - data.funnel.purchases) },
  ];

  const metricIcons = [Users, Layers, Eye, Timer, ArrowUpRight, MousePointerClick];

  return <main className="analytics-page min-h-screen px-4 py-6 sm:px-8 sm:py-10"><div className="max-w-7xl mx-auto">
    <div className="analytics-topline"><Link to="/portal" className="inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft size={16} aria-hidden="true" />Back to team portal</Link><span className="inline-flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck size={14} aria-hidden="true" />Private workspace</span></div>
    <header className="analytics-header">
      <div><p className="text-xs tracking-[0.22em] text-muted-foreground mb-3">hertones / insights</p><h1 className="font-serif text-4xl sm:text-5xl tracking-tight">Analytics<span className="text-copper">.</span></h1><p className="text-sm text-muted-foreground mt-3">A closer look at your visitors, their journey, and what they love.</p></div>
      <button type="button" className="analytics-live-button" onClick={() => setLiveUpdates((current) => !current)}>{liveUpdates ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}{liveUpdates ? "Pause live updates" : "Resume live updates"}</button>
    </header>
    <nav aria-label="Analytics sections" className="analytics-nav"><a href="#overview" className="analytics-nav-current"><BarChart3 size={15} aria-hidden="true" />Overview</a><a href="#audience">Audience & traffic</a><a href="#shopping">Shopping & engagement</a><a href="#analytics-settings">Settings & access</a></nav>

    <section aria-label="Date range" className="analytics-range">
      <div className="analytics-presets">{[["today", "Today"], ["7", "7 days"], ["30", "30 days"], ["90", "90 days"]].map(([value, label]) => <button key={value} type="button" onClick={() => setPreset(value)} aria-pressed={search.range === value} className={`analytics-preset ${search.range === value ? "bg-foreground text-background" : "text-muted-foreground"}`}>{label}</button>)}<button type="button" onClick={() => setPreset("custom")} aria-pressed={search.range === "custom"} className={`analytics-preset ${search.range === "custom" ? "bg-foreground text-background" : "text-muted-foreground"}`}>Custom</button></div>
      {search.range === "custom" && <div className="flex flex-wrap gap-4 mb-4"><label className="text-sm">From <input type="date" value={search.from ?? ""} onChange={(event) => setCustom("from", event.target.value)} className="block border border-border bg-transparent px-3 py-2 mt-1" /></label><label className="text-sm">To <input type="date" value={search.to ?? ""} onChange={(event) => setCustom("to", event.target.value)} className="block border border-border bg-transparent px-3 py-2 mt-1" /></label></div>}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={search.compare} onChange={(event) => navigate({ search: (current) => ({ ...current, compare: event.target.checked }), replace: true })} />Compare to previous period</label>
      <p className="inline-flex items-center gap-2 text-xs text-muted-foreground"><CalendarDays size={14} aria-hidden="true" />{new Date(range.start).toLocaleDateString()} – {new Date(new Date(range.end).getTime() - 1).toLocaleDateString()} UTC</p>
    </section>

    <div id="overview" className="analytics-section-title"><div><p className="analytics-eyebrow">THE BIG PICTURE</p><h2 className="font-serif text-2xl">At a glance</h2></div><button type="button" onClick={() => downloadReport("overview", overviewRows, [{ key: "metric", label: "Metric" }, { key: "current", label: "Current" }, { key: "previous", label: "Previous" }])} className="analytics-export"><Download size={14} aria-hidden="true" />Export overview CSV</button></div>
    <section aria-label="Overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4 mb-8">
      {overview.map((metric, index) => { const Icon = metricIcons[index] ?? BarChart3; return <article key={metric.key} className="analytics-metric"><div className="analytics-metric-label"><p>{metric.label}</p><Icon size={17} strokeWidth={1.5} aria-hidden="true" /></div><p className="text-3xl font-medium tracking-tight tabular-nums">{metric.format ? metric.format(summary[metric.key]) : number(summary[metric.key])}{metric.suffix}</p>{search.compare && <p className="text-xs text-muted-foreground mt-2">Previous: {metric.format ? metric.format(previous[metric.key]) : number(previous[metric.key])}{metric.suffix}</p>}</article>; })}
      <article className="analytics-metric"><div className="analytics-metric-label"><p>New / returning</p><Fingerprint size={17} strokeWidth={1.5} aria-hidden="true" /></div><p className="text-3xl font-medium tracking-tight tabular-nums">{number(summary.new_visitors)} / {number(summary.returning_visitors)}</p>{search.compare && <p className="text-xs text-muted-foreground mt-2">Previous: {number(previous.new_visitors)} / {number(previous.returning_visitors)}</p>}</article>
      <article className="analytics-metric analytics-metric-live"><div className="analytics-metric-label"><p>Active in last 30 minutes</p><Radio size={17} strokeWidth={1.5} aria-hidden="true" /></div><p className="text-3xl font-medium tracking-tight tabular-nums">{number(live.data?.active_visitors ?? 0)}</p><p className="text-xs text-muted-foreground mt-2">{liveUpdates ? "Updates every 15 seconds" : "Live updates paused"}</p></article>
    </section>

    <div id="audience" className="analytics-section-title"><div><p className="analytics-eyebrow">YOUR AUDIENCE</p><h2 className="font-serif text-2xl">Where curiosity begins</h2></div><span className="text-xs text-muted-foreground">Traffic & discovery</span></div>
    <div className="analytics-report-grid">
    <ReportSection id="live-pages" title="Live pages" description="The latest page for each anonymous visitor active in the last 30 minutes." rows={(live.data?.pages ?? []) as unknown as Record<string, unknown>[]} columns={[{ key: "page_path", label: "Page" }, { key: "visitors", label: "Visitors" }]} />
    <ReportSection id="pages" title="Top pages" rows={data.pages as unknown as Record<string, unknown>[]} columns={[{ key: "page_path", label: "Page" }, { key: "page_views", label: "Page views" }, { key: "visitors", label: "Visitors" }]} />
    <ReportSection id="sources" title="Traffic sources and channels" rows={data.sources as unknown as Record<string, unknown>[]} columns={[{ key: "channel", label: "Channel" }, { key: "source", label: "Source" }, { key: "visitors", label: "Visitors" }, { key: "sessions", label: "Sessions" }, { key: "page_views", label: "Page views" }]} />
    <ReportSection id="campaigns" title="UTM campaigns" rows={data.campaigns as unknown as Record<string, unknown>[]} columns={[{ key: "utm_campaign", label: "Campaign" }, { key: "utm_source", label: "Source" }, { key: "utm_medium", label: "Medium" }, { key: "visitors", label: "Visitors" }, { key: "sessions", label: "Sessions" }, { key: "events", label: "Events" }]} />
    <ReportSection id="geo" title="Countries and regions" rows={data.geo as unknown as Record<string, unknown>[]} columns={[{ key: "country", label: "Country" }, { key: "region", label: "Region" }, { key: "visitors", label: "Visitors" }, { key: "sessions", label: "Sessions" }]} />
    <ReportSection id="devices" title="Devices and browsers" rows={data.devices as unknown as Record<string, unknown>[]} columns={[{ key: "device_type", label: "Device" }, { key: "browser", label: "Browser" }, { key: "os", label: "OS" }, { key: "visitors", label: "Visitors" }, { key: "sessions", label: "Sessions" }, { key: "page_views", label: "Page views" }]} />
    </div>
    <div id="shopping" className="analytics-section-title"><div><p className="analytics-eyebrow">THE SHOPPING JOURNEY</p><h2 className="font-serif text-2xl">From discovery to the bag</h2></div><span className="text-xs text-muted-foreground">Product engagement</span></div>
    <div className="analytics-report-grid">
    <ReportSection id="funnel" title="Shopping funnel" description="Distinct sessions reaching each step, with drop-off from the previous step." rows={funnelRows} columns={[{ key: "step", label: "Step" }, { key: "sessions", label: "Sessions" }, { key: "drop_off", label: "Drop-off" }]} />
    <ReportSection id="tones" title="Most-viewed tones" rows={data.tones as unknown as Record<string, unknown>[]} columns={[{ key: "tone", label: "Tone" }, { key: "product_views", label: "Product views" }, { key: "selections", label: "Selections" }, { key: "visitors", label: "Visitors" }]} />
    <ReportSection id="cuts" title="Most-viewed cuts" rows={data.cuts as unknown as Record<string, unknown>[]} columns={[{ key: "cut", label: "Cut" }, { key: "product_views", label: "Product views" }, { key: "selections", label: "Selections" }, { key: "visitors", label: "Visitors" }]} />
    <ReportSection id="tone-by-cut" title="Tone-by-cut engagement" rows={data.tone_cuts as unknown as Record<string, unknown>[]} columns={[{ key: "tone", label: "Tone" }, { key: "cut", label: "Cut" }, { key: "engagements", label: "Engagements" }, { key: "visitors", label: "Visitors" }]} />

    </div>
    <section className="analytics-privacy"><ShieldCheck size={22} strokeWidth={1.5} className="shrink-0 text-copper" aria-hidden="true" /><div><h2 className="font-serif text-2xl mb-2">Who is visiting</h2><p className="text-sm text-muted-foreground">Analytics shows anonymous segments — location codes, device, source, and new versus returning — never named individuals. Subscriber emails and Launch list records stay separate and are never included.</p></div></section>
    <details id="analytics-settings" className="analytics-settings"><summary><div><p className="analytics-eyebrow">WORKSPACE SETTINGS</p><h2 className="font-serif text-2xl">Settings & access</h2><p className="text-sm text-muted-foreground mt-2">Reporting keys, data retention, and integrations.</p></div><span className="text-2xl text-muted-foreground" aria-hidden="true">+</span></summary><AnalyticsAccess /></details>
    <footer className="analytics-footer"><span>hertones · thoughtfully measured</span><span>Anonymous insights. Administrator only.</span></footer>
  </div></main>;
}
