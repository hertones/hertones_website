import { supabase } from "@/integrations/supabase/client";
import { analyticsPrivacyOptedOut, isAnalyticsExcludedPath, isKnownBot, shouldStartAnalyticsSession, type AnalyticsEventName } from "./analytics";

const VISITOR_KEY = "hertones_analytics_visitor";
const VISITOR_SECRET_KEY = "hertones_analytics_visitor_key";
const SESSION_KEY = "hertones_analytics_session";

type AnalyticsProperties = { tone?: string; cut?: string; product?: string; target?: string };
type StoredSession = { id: string; lastActive: number };

let accessCheck: Promise<boolean> | null = null;

function privacyOptedOut() {
  const nav = navigator as Navigator & { doNotTrack?: string | null; globalPrivacyControl?: boolean };
  const win = window as Window & { doNotTrack?: string | null };
  return analyticsPrivacyOptedOut(nav.doNotTrack ?? win.doNotTrack, nav.globalPrivacyControl);
}

async function allowedToTrack() {
  if (privacyOptedOut() || isKnownBot(navigator.userAgent)) return false;
  if (!accessCheck) {
    // Only approved team members can have accounts. A signed-in team visit is
    // never tracked, including visits to the public storefront.
    accessCheck = supabase.auth.getSession().then(({ data }) => !data.session).catch(() => false);
  }
  return accessCheck;
}

function safeReferrer() {
  if (!document.referrer) return "";
  try {
    const url = new URL(document.referrer);
    return `${url.origin}${url.pathname}`.slice(0, 1000);
  } catch {
    return "";
  }
}

function campaignValue(params: URLSearchParams, key: string) {
  return (params.get(key) ?? "").slice(0, 200);
}

function visitorId() {
  const existing = localStorage.getItem(VISITOR_KEY);
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
  const id = crypto.randomUUID();
  localStorage.setItem(VISITOR_KEY, id);
  return id;
}

/** Private to this browser; the server only continues a visitor for the browser holding it. */
function visitorSecret() {
  const existing = localStorage.getItem(VISITOR_SECRET_KEY);
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
  const secret = crypto.randomUUID();
  localStorage.setItem(VISITOR_SECRET_KEY, secret);
  return secret;
}

function currentSession() {
  const now = Date.now();
  try {
    const stored = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null") as StoredSession | null;
    if (stored?.id && /^[0-9a-f-]{36}$/i.test(stored.id) && !shouldStartAnalyticsSession(stored.lastActive, now)) {
      const session = { id: stored.id, lastActive: now };
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return { ...session, isNew: false };
    }
  } catch {
    // A malformed anonymous session is replaced, never repaired with user data.
  }
  const session = { id: crypto.randomUUID(), lastActive: now };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ...session, isNew: true };
}

async function emit(eventName: AnalyticsEventName, properties: AnalyticsProperties, visitor: string, session: StoredSession, receipt?: string) {
  const params = new URLSearchParams(window.location.search);
  const payload = {
    eventName,
    visitorId: visitor,
    visitorKey: visitorSecret(),
    ...(receipt ? { receipt } : {}),
    sessionId: session.id,
    pagePath: window.location.pathname.slice(0, 500),
    referrer: safeReferrer(),
    utmSource: campaignValue(params, "utm_source"),
    utmMedium: campaignValue(params, "utm_medium"),
    utmCampaign: campaignValue(params, "utm_campaign"),
    properties,
  };
  try {
    await fetch("/api/collect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      credentials: "same-origin",
      keepalive: true,
    });
  } catch {
    // Analytics never interrupts shopping or surfaces an error to a visitor.
  }
}

async function track(eventName: AnalyticsEventName, properties: AnalyticsProperties, receipt?: string) {
  if (isAnalyticsExcludedPath(window.location.pathname) || !(await allowedToTrack())) return;
  try {
    const visitor = visitorId();
    const session = currentSession();
    // Start both writes before awaiting either one. A visitor who navigates
    // quickly must not lose the current event behind an earlier network read.
    const sessionWrite = session.isNew ? emit("session_start", {}, visitor, session) : Promise.resolve();
    const eventWrite = emit(eventName, properties, visitor, session, receipt);
    await Promise.all([sessionWrite, eventWrite]);
  } catch {
    // Storage can be unavailable in private browsing; tracking stays optional.
  }
}

export function trackAnalytics(eventName: AnalyticsEventName, properties: AnalyticsProperties = {}, receipt?: string) {
  return track(eventName, properties, receipt).catch(() => {});
}

export function trackAnalyticsPageView() {
  return trackAnalytics("page_view");
}
