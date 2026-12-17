"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Counts page views, time on page and contact taps for the console's
// Analytics page. No cookies; nothing that identifies a person. A random
// visit key lives in this tab only (sessionStorage) to group one visit's
// pages. Visitors who ask browsers not to be tracked (Do Not Track or
// Global Privacy Control) are not counted.

const ENDPOINT = "/t";

function optedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || nav.doNotTrack === "1";
}

function visitKey(): string | null {
  try {
    let key = sessionStorage.getItem("pv");
    if (!key) {
      key = crypto.randomUUID();
      sessionStorage.setItem("pv", key);
    }
    return key;
  } catch {
    return null;
  }
}

function send(data: Record<string, unknown>) {
  const body = JSON.stringify(data);
  if (navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: "application/json" }))) return;
  fetch(ENDPOINT, { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
}

/** For actions that aren't links, such as the viewing form: dispatch this event to count them. */
export function trackAction(kind: string) {
  window.dispatchEvent(new CustomEvent("portal-track", { detail: kind }));
}

export function Tracker() {
  const pathname = usePathname();

  // One view per page, and its time on page when the visitor leaves or moves on.
  useEffect(() => {
    if (optedOut()) return;
    // The address in the browser, not the app's internal (rewritten) route.
    const path = location.pathname;
    const viewKey = crypto.randomUUID();
    let referrer: string | null = null;
    try {
      referrer = document.referrer ? new URL(document.referrer).host : null;
    } catch {}
    if (referrer === location.host) referrer = null;
    const utm = new URLSearchParams(location.search).get("utm_source");
    send({ k: "view", p: path, r: referrer, u: utm, v: visitKey(), w: viewKey });

    let visibleSince = document.visibilityState === "visible" ? Date.now() : null;
    let total = 0;
    let sent = false;
    const leave = () => {
      if (sent) return;
      if (visibleSince !== null) total += Date.now() - visibleSince;
      sent = true;
      send({ k: "leave", p: path, w: viewKey, s: Math.round(total / 1000) });
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (visibleSince !== null) total += Date.now() - visibleSince;
        visibleSince = null;
        // A phone may never come back to the tab, so report now; a later return isn't counted twice.
        const seconds = Math.round(total / 1000);
        if (!sent) {
          sent = true;
          send({ k: "leave", p: path, w: viewKey, s: seconds });
        }
      } else if (!sent) {
        visibleSince = Date.now();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    // Closing the tab or following a link off the site.
    window.addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [pathname]);

  // Contact taps: WhatsApp, call and email links anywhere on the page, plus anything marked data-track.
  useEffect(() => {
    if (optedOut()) return;
    const record = (kind: string) => send({ k: kind, p: location.pathname, v: visitKey() });
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const marked = target?.closest("[data-track]")?.getAttribute("data-track");
      if (marked) return record(marked);
      const href = target?.closest("a")?.getAttribute("href") ?? "";
      if (/^https:\/\/wa\.me\//.test(href)) record("whatsapp");
      else if (href.startsWith("tel:")) record("call");
      else if (href.startsWith("mailto:")) record("email");
    };
    const onCustom = (event: Event) => record(String((event as CustomEvent).detail));
    document.addEventListener("click", onClick, { capture: true });
    window.addEventListener("portal-track", onCustom);
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      window.removeEventListener("portal-track", onCustom);
    };
  }, []);

  return null;
}
