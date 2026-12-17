import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ANALYTICS_SCOPES, type AnalyticsScope } from "@/lib/analytics";
import {
  createAnalyticsApiKey,
  getAnalyticsSettings,
  listAnalyticsApiKeys,
  revokeAnalyticsApiKey,
  rotateAnalyticsApiKey,
  saveAnalyticsWebhook,
  updateAnalyticsRetention,
} from "@/lib/analytics.functions";

function SecretNotice({ label, value }: { label: string; value: string }) {
  return <div className="border border-border bg-secondary/40 p-4 mb-5" role="status">
    <p className="text-sm font-medium mb-2">{label} — copy it now</p>
    <code className="block break-all text-xs bg-background border border-border p-3">{value}</code>
    <p className="text-xs text-muted-foreground mt-2">For security, this cannot be shown again. Only its hash is stored for API keys.</p>
    <button type="button" className="text-sm underline mt-3" onClick={() => { void navigator.clipboard.writeText(value); toast.success("Copied"); }}>Copy</button>
  </div>;
}

export default function AnalyticsAccess() {
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<AnalyticsScope[]>([...ANALYTICS_SCOPES]);
  const [newKey, setNewKey] = useState("");
  const [retention, setRetention] = useState(25);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookEnabled, setWebhookEnabled] = useState(false);
  const [webhookSecret, setWebhookSecret] = useState("");

  const listKeys = useServerFn(listAnalyticsApiKeys);
  const createKey = useServerFn(createAnalyticsApiKey);
  const rotateKey = useServerFn(rotateAnalyticsApiKey);
  const revokeKey = useServerFn(revokeAnalyticsApiKey);
  const loadSettings = useServerFn(getAnalyticsSettings);
  const saveRetention = useServerFn(updateAnalyticsRetention);
  const saveWebhook = useServerFn(saveAnalyticsWebhook);

  const keys = useQuery({ queryKey: ["analytics-api-keys"], queryFn: () => listKeys(), retry: false });
  const settings = useQuery({ queryKey: ["analytics-settings"], queryFn: () => loadSettings(), retry: false });
  useEffect(() => {
    if (!settings.data) return;
    setRetention(settings.data.retention_months);
    setWebhookUrl(settings.data.webhook_url ?? "");
    setWebhookEnabled(settings.data.webhook_enabled);
  }, [settings.data]);

  const invalidateKeys = () => client.invalidateQueries({ queryKey: ["analytics-api-keys"] });
  const createMutation = useMutation({
    mutationFn: createKey,
    onSuccess: (result) => {
      setNewKey(result.key);
      setName("");
      void invalidateKeys();
    },
  });
  const rotateMutation = useMutation({
    mutationFn: rotateKey,
    onSuccess: (result) => { setNewKey(result.key); void invalidateKeys(); },
  });
  const revokeMutation = useMutation({ mutationFn: revokeKey, onSuccess: invalidateKeys });
  const retentionMutation = useMutation({
    mutationFn: saveRetention,
    onSuccess: () => { toast.success("Retention updated"); void client.invalidateQueries({ queryKey: ["analytics-settings"] }); },
  });
  const webhookMutation = useMutation({
    mutationFn: saveWebhook,
    onSuccess: (result) => {
      setWebhookSecret(result.signingSecret ?? "");
      toast.success("Webhook settings saved");
      void client.invalidateQueries({ queryKey: ["analytics-settings"] });
    },
  });

  return <div className="space-y-10 mt-12">
    <section className="border border-border p-6" aria-labelledby="api-access-heading">
      <h2 id="api-access-heading" className="font-serif text-2xl mb-2">API access</h2>
      <p className="text-sm text-muted-foreground mb-6">Create read-only keys for reporting tools. Choose only the scopes each tool needs; revoke or rotate a key at any time.</p>
      {newKey && <SecretNotice label="New API key" value={newKey} />}
      <form className="space-y-4 mb-8" onSubmit={(event) => {
        event.preventDefault();
        if (scopes.length) createMutation.mutate({ data: { name, scopes } });
      }}>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <input aria-label="API key name" required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} placeholder="Reporting tool name" className="min-w-0 border border-border bg-transparent px-3 py-3 text-sm" />
          <button disabled={createMutation.isPending || !scopes.length} className="bg-foreground text-background px-5 py-3 text-sm disabled:opacity-50">{createMutation.isPending ? "Creating…" : "Create key"}</button>
        </div>
        <fieldset className="flex flex-wrap gap-x-5 gap-y-2 text-sm"><legend className="text-xs text-muted-foreground mb-2">Read scopes</legend>
          {ANALYTICS_SCOPES.map((scope) => <label key={scope} className="flex items-center gap-2"><input type="checkbox" checked={scopes.includes(scope)} onChange={() => setScopes((current) => current.includes(scope) ? current.filter((item) => item !== scope) : [...current, scope])} />{scope}</label>)}
        </fieldset>
      </form>
      {(createMutation.error || rotateMutation.error || revokeMutation.error || keys.error) && <p role="alert" className="text-sm mb-4">API access could not be updated. Please try again.</p>}
      <div className="space-y-3">
        {keys.data?.length === 0 && <p className="text-sm text-muted-foreground">No API keys yet.</p>}
        {keys.data?.map((key) => <article key={key.id} className="border border-border p-4">
          <div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-medium text-sm">{key.name}</h3><code className="text-xs text-muted-foreground">{key.prefix}…</code></div><span className="text-xs text-muted-foreground">{key.revoked_at ? "Revoked" : "Active"}</span></div>
          <p className="text-xs text-muted-foreground mt-2">{key.scopes.join(" · ")}</p>
          <p className="text-xs text-muted-foreground mt-1">Last used: {key.last_used_at ? new Date(key.last_used_at).toLocaleString() : "Never"}</p>
          <div className="flex gap-4 mt-3"><button type="button" className="text-xs underline" disabled={rotateMutation.isPending} onClick={() => rotateMutation.mutate({ data: { id: key.id } })}>Rotate</button>{!key.revoked_at && <button type="button" className="text-xs underline" disabled={revokeMutation.isPending} onClick={() => revokeMutation.mutate({ data: { id: key.id } })}>Revoke</button>}</div>
        </article>)}
      </div>
    </section>

    <section className="border border-border p-6" aria-labelledby="retention-heading">
      <h2 id="retention-heading" className="font-serif text-2xl mb-2">Data retention</h2>
      <p className="text-sm text-muted-foreground mb-5">Anonymous events, sessions and visitors older than this are removed during collection. The default is 25 months.</p>
      <form className="flex flex-wrap gap-3" onSubmit={(event) => { event.preventDefault(); retentionMutation.mutate({ data: { retentionMonths: retention } }); }}>
        <input aria-label="Retention in months" type="number" min={1} max={120} value={retention} onChange={(event) => setRetention(Number(event.target.value))} className="border border-border bg-transparent px-3 py-3 text-sm w-32" />
        <button className="border border-border px-5 py-3 text-sm" disabled={retentionMutation.isPending}>Save retention</button>
      </form>
      {retentionMutation.error && <p role="alert" className="text-sm mt-3">Retention could not be saved.</p>}
    </section>

    <section className="border border-border p-6" aria-labelledby="webhook-heading">
      <h2 id="webhook-heading" className="font-serif text-2xl mb-2">Optional webhook</h2>
      <p className="text-sm text-muted-foreground mb-5">Send an HMAC-signed POST for purchase and email_signup events. No email, name, or raw IP address is included. Saving an enabled webhook creates a new signing secret.</p>
      {webhookSecret && <SecretNotice label="Webhook signing secret" value={webhookSecret} />}
      <form className="space-y-4" onSubmit={(event) => {
        event.preventDefault();
        webhookMutation.mutate({ data: { webhookUrl, enabled: webhookEnabled } });
      }}>
        <input aria-label="Webhook URL" type="url" value={webhookUrl} onChange={(event) => setWebhookUrl(event.target.value)} placeholder="https://your-service.example/hertones" className="w-full border border-border bg-transparent px-3 py-3 text-sm" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={webhookEnabled} onChange={(event) => setWebhookEnabled(event.target.checked)} />Enable signed delivery</label>
        <button className="border border-border px-5 py-3 text-sm" disabled={webhookMutation.isPending || (webhookEnabled && !webhookUrl)}>{webhookMutation.isPending ? "Saving…" : "Save webhook"}</button>
      </form>
      {webhookMutation.error && <p role="alert" className="text-sm mt-3">The webhook could not be saved. Use a public HTTPS address.</p>}
      <p className="text-xs text-muted-foreground mt-4">Verify the X-Hertones-Signature header as sha256= followed by the HMAC-SHA256 hex digest of the raw request body.</p>
    </section>

    <section className="border border-border p-6" aria-labelledby="api-docs-heading">
      <h2 id="api-docs-heading" className="font-serif text-2xl mb-4">API documentation</h2>
      <p className="text-sm text-muted-foreground mb-4">All reads are GET requests with <code>Authorization: Bearer YOUR_KEY</code>. Dates accept YYYY-MM-DD or ISO timestamps; <code>to</code> is inclusive for date-only values. JSON responses use a <code>data</code> field and no-store caching.</p>
      <ul className="text-sm space-y-2 mb-5">
        <li><code>/api/v1/metrics/summary?from=2026-12-01&amp;to=2026-12-31</code> — summary:read</li>
        <li><code>/api/v1/metrics/realtime</code> — realtime:read</li>
        <li><code>/api/v1/reports/pages</code> — reports:read; also sources, geo, devices, funnel, tones</li>
        <li><code>/api/v1/events?event=page_view&amp;limit=50</code> — events:read; use the returned next_cursor for the next page</li>
      </ul>
      <pre className="text-xs overflow-x-auto border border-border bg-secondary/30 p-4">{`curl -H "Authorization: Bearer YOUR_KEY" \\
  "https://hertones.com/api/v1/metrics/summary?from=2026-12-01&to=2026-12-31"

{
  "data": {
    "visitors": 120,
    "sessions": 145,
    "page_views": 410,
    "new_visitors": 90,
    "returning_visitors": 30,
    "average_session_seconds": 84.2,
    "bounce_rate": 38.6,
    "conversion_rate": 2.1
  },
  "meta": { "start": "2026-12-01T00:00:00.000Z", "end": "2027-01-01T00:00:00.000Z" }
}`}</pre>
      <p className="text-xs text-muted-foreground mt-4">POST /api/collect is reserved for the first-party storefront tracker. It accepts only strict event JSON from hertones.com origins and is limited to 120 events per network each minute.</p>
    </section>
  </div>;
}
