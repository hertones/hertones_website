export const ANALYTICS_EVENT_NAMES = [
  "page_view",
  "session_start",
  "product_view",
  "tone_selected",
  "cut_selected",
  "add_to_cart",
  "checkout_started",
  "purchase",
  "email_signup",
  "outbound_click",
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];
export type AnalyticsScope = "summary:read" | "realtime:read" | "reports:read" | "events:read";
export const ANALYTICS_SCOPES = ["summary:read", "realtime:read", "reports:read", "events:read"] as const satisfies readonly AnalyticsScope[];

export type AnalyticsSummary = {
  visitors: number;
  new_visitors: number;
  returning_visitors: number;
  sessions: number;
  page_views: number;
  average_session_seconds: number;
  bounce_rate: number;
  conversion_rate: number;
};

export type AnalyticsRealtime = {
  active_visitors: number;
  pages: { page_path: string; visitors: number }[];
  generated_at: string;
};

export type AnalyticsDashboardData = {
  summary: AnalyticsSummary;
  previous_summary: AnalyticsSummary;
  realtime: AnalyticsRealtime;
  pages: { page_path: string; page_views: number; visitors: number }[];
  sources: { channel: string; source: string; page_views: number; visitors: number; sessions: number }[];
  campaigns: { utm_source: string; utm_medium: string; utm_campaign: string; events: number; visitors: number; sessions: number }[];
  geo: { country: string; region: string; visitors: number; sessions: number }[];
  devices: { device_type: string; browser: string; os: string; visitors: number; sessions: number; page_views: number }[];
  funnel: { product_views: number; add_to_cart: number; checkout_started: number; purchases: number };
  tones: { tone: string; product_views: number; selections: number; visitors: number }[];
  cuts: { cut: string; product_views: number; selections: number; visitors: number }[];
  tone_cuts: { tone: string; cut: string; engagements: number; visitors: number }[];
};

export type AnalyticsRange = { start: string; end: string; previousStart: string; previousEnd: string };

const DAY_MS = 86_400_000;

function validDateOnly(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(`${value}T00:00:00.000Z`);
  return Number.isFinite(time) ? time : null;
}

export function resolveAnalyticsRange(preset: string, from?: string, to?: string): AnalyticsRange {
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  let start: number;
  let end: number;

  if (preset === "custom") {
    const customStart = validDateOnly(from);
    const customEnd = validDateOnly(to);
    if (customStart !== null && customEnd !== null && customEnd >= customStart && customEnd - customStart <= 800 * DAY_MS) {
      start = customStart;
      end = customEnd + DAY_MS;
    } else {
      start = today - 29 * DAY_MS;
      end = today + DAY_MS;
    }
  } else {
    const requestedDays = preset === "today" ? 1 : Number.parseInt(preset, 10);
    const days = [1, 7, 30, 90].includes(requestedDays) ? requestedDays : 30;
    start = today - (days - 1) * DAY_MS;
    end = today + DAY_MS;
  }

  const duration = end - start;
  return {
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
    previousStart: new Date(start - duration).toISOString(),
    previousEnd: new Date(start).toISOString(),
  };
}

export function isAnalyticsExcludedPath(pathname: string) {
  return /^\/(portal|auth|admin|reset-password)(\/|$)/.test(pathname);
}

export function isKnownBot(userAgent: string) {
  return /bot|crawler|spider|headless|lighthouse|curl|wget|python-requests|playwright/i.test(userAgent);
}

export function analyticsPrivacyOptedOut(doNotTrack: string | null | undefined, globalPrivacyControl: boolean | undefined) {
  return doNotTrack === "1" || globalPrivacyControl === true;
}

export function shouldStartAnalyticsSession(lastActive: number | null, now: number) {
  return lastActive === null || now - lastActive >= 30 * 60 * 1000;
}

export function describeUserAgent(userAgent: string) {
  const deviceType = /ipad|tablet/i.test(userAgent) || (/android/i.test(userAgent) && !/mobile/i.test(userAgent))
    ? "Tablet"
    : /mobile|iphone|ipod|android/i.test(userAgent) ? "Mobile" : "Desktop";
  const browser = /edg\//i.test(userAgent) ? "Edge"
    : /firefox|fxios/i.test(userAgent) ? "Firefox"
      : /chrome|crios/i.test(userAgent) ? "Chrome"
        : /safari/i.test(userAgent) ? "Safari" : "Unknown";
  const os = /windows/i.test(userAgent) ? "Windows"
    : /iphone|ipad|ipod/i.test(userAgent) ? "iOS"
      : /android/i.test(userAgent) ? "Android"
        : /mac os x/i.test(userAgent) ? "macOS"
          : /cros/i.test(userAgent) ? "Chrome OS"
            : /linux/i.test(userAgent) ? "Linux" : "Unknown";
  return { deviceType, browser, os };
}

export function validAnalyticsWebhookUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const privateHost = host === "localhost" || host.endsWith(".local") || host === "::1" ||
      /^10\./.test(host) || /^192\.168\./.test(host) || /^127\./.test(host) || /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host);
    return url.protocol === "https:" && !url.username && !url.password && !privateHost;
  } catch {
    return false;
  }
}

/**
 * A purchase is only recorded from a confirmed order, never from a browser
 * report, so the public collection address refuses it.
 */
export function isBrowserReportableEvent(eventName: AnalyticsEventName) {
  return eventName !== "purchase";
}
