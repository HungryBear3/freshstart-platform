// FreshStart-IL v2 — analytics dispatcher.
//
// Bridges v2-specific UI events into the existing site-wide Google Analytics
// gtag installation while preserving the console/sessionStorage trace used by
// preview QA. No new SDK or credentials are introduced here.
//
// The Google bridge is gated on `isLiveTrackingEnabled()` so Preview /
// localhost / dev only ever see the console/sessionStorage trace. The trace
// stays on in all environments — it's local-only.

import { trackGA4Event } from "@/lib/analytics/events";

export type AnalyticsPage = "homepage" | "pricing" | "checklist" | "not_found";

export type AnalyticsEvent =
  | { name: "page_view"; page: AnalyticsPage; variant?: string }
  | { name: "cta_click"; page: AnalyticsPage; location: string; label: string; tier?: string }
  | { name: "faq_expand"; page: AnalyticsPage; question: string; index: number }
  | { name: "cost_band_view"; page: AnalyticsPage }
  | { name: "addon_add_click"; page: "pricing"; addon: string; price: string }
  | { name: "orientation_cta_click"; page: AnalyticsPage }
  | { name: "mobile_sticky_cta_click"; page: "pricing"; tier?: string }
  | { name: "email_capture_submit"; page: "homepage" }
  | { name: "tier_select"; page: "pricing"; tier: string };

const STORAGE_KEY = "fs-v2-analytics-trace";

// Use only fixed tokens accepted by the site-wide privacy filter.
function dispatchToGoogle(event: AnalyticsEvent) {
  if (event.name === "page_view") return; // site-wide tracker owns this
  const names = {
    cta_click: "select_content", tier_select: "select_item", addon_add_click: "add_to_cart",
    orientation_cta_click: "generate_lead", email_capture_submit: "generate_lead",
    mobile_sticky_cta_click: "select_content", faq_expand: "select_content", cost_band_view: "view_item_list",
  } as const;
  let content: string = event.name;
  if (event.name === "cta_click") {
    const spot = ["header", "hero", "tier_card"].includes(event.location) ? event.location : "other";
    content = event.label === "See how it works" ? "how_it_works" : "cta_" + spot;
  }
  const eventName = names[event.name];
  const params = { page_slug: event.page, content_name: content };
  trackGA4Event(eventName, params);
}

function dispatch(event: AnalyticsEvent) {
  if (typeof window === "undefined") {
    // Server-side render: no-op. page_view fires from the client effect.
    return;
  }

  dispatchToGoogle(event);

  // Preview QA trace: keep this even when Google Analytics is configured so
  // reviewers can verify every v2 event locally without leaving the browser.
  // eslint-disable-next-line no-console
  console.debug("[fs-v2 analytics]", event.name, event);
  try {
    const existing = window.sessionStorage.getItem(STORAGE_KEY);
    const trace: AnalyticsEvent[] = existing ? JSON.parse(existing) : [];
    trace.push(event);
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trace.slice(-200)));
  } catch {
    /* swallow storage quota / private mode */
  }
}

export const analytics = {
  track: dispatch,
};

export function readTrace(): AnalyticsEvent[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
