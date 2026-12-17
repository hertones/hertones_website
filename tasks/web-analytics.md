Add a web analytics feature to the Hertones Team portal. Do NOT change anything that is currently visible on hertones.com or in the portal: no changes to layout, copy, colors, fonts, or existing pages. Only add the pieces below, styled to match the existing portal (same serif headings, warm neutral palette, thin-bordered cards).

1) NEW PORTAL CARD AND PAGE
- Add an "Analytics" card next to "Security worker" and "Launch list" on the Team portal, with the description "Live traffic, visitors, and sales activity for hertones.com."
- The card opens a new page at /portal/analytics. Visible to admin only. Employees and manufacturers must not see the card or be able to open the route (enforce server-side, not just by hiding the UI).

2) TRACKING ON THE STOREFRONT (invisible to visitors)
- Add a lightweight first-party tracker to the public site. No visible UI, no banner, no layout shift. Do not track the /portal or /auth routes.
- Capture these events: page_view, session_start, product_view, tone_selected (from "Shop by Tone", with the tone name), cut_selected (Bikini / French Cut / Boy Short), add_to_cart, checkout_started, purchase, email_signup (launch list), and outbound_click.
- Per event store: timestamp, event name, page path, referrer, UTM source/medium/campaign, anonymous visitor ID (random first-party ID), session ID (30-minute inactivity), device type, browser, OS, and country/region.
- Derive country/region from the request, then discard the raw IP address. Never store raw IPs, names, or emails in analytics tables.
- Respect Do Not Track and Global Privacy Control: if either is on, send nothing.
- Filter out known bots and exclude admin and team traffic.

3) ANALYTICS DASHBOARD (/portal/analytics)
- Date range picker with presets (Today, 7 days, 30 days, 90 days, custom) and a "compare to previous period" toggle.
- Overview: visitors, sessions, page views, new vs. returning, average session duration, bounce rate, and conversion rate.
- Live: active visitors in the last 30 minutes and the pages they're on, updating every 15 seconds.
- Reports: top pages, traffic sources and channels (direct, organic, social, email, paid, referral), UTM campaigns, countries and regions, device and browser breakdown.
- Funnel: product view → add to cart → checkout → purchase, with drop-off at each step.
- Hertones-specific: most-viewed tones and cuts, and tone-by-cut engagement.
- Export any report as CSV.
- "Who is visiting" means anonymous segments (location, device, source, new vs. returning), not named individuals.

4) API
- Collection endpoint: POST /api/collect. Public, validates a strict JSON schema, rate-limited per IP, rejects oversized or malformed payloads, restricted to the hertones.com origin.
- Read API (versioned, read-only, JSON): GET /api/v1/metrics/summary, /api/v1/metrics/realtime, /api/v1/reports/{pages|sources|geo|devices|funnel|tones}, and /api/v1/events (paginated, filterable by date range and event name).
- Authentication with API keys created by an admin in an "API access" section on the analytics page. Show the key once, store only a hash, allow revoke and rotate, and log last-used time. Keys are read-only and scoped.
- Add a simple docs section on the analytics page with example requests and responses.
- Optional webhook: let an admin enter a URL to receive a signed (HMAC) POST for purchase and email_signup events.

5) DATA AND SECURITY
- Store events in new tables (events, sessions, visitors) using the project's existing backend. Row-level security: only admins can read; inserts go through the collection function only.
- Add indexes for date and event queries, plus a retention setting (default 25 months).
- Never expose subscriber emails or any data from the Launch list inside analytics.

6) ACCEPTANCE CHECKS
- The storefront looks and behaves exactly as before.
- Visiting hertones.com produces events within seconds and they show on the Live view.
- A non-admin account cannot open /portal/analytics or call the read API.
- With Do Not Track on, no events are recorded.
- The API returns the same totals as the dashboard.