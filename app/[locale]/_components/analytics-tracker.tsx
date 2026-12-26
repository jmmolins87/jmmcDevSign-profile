"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { isExcludedPath } from "@/app/lib/analytics";
import { COOKIE_CONSENT_CHANGED_EVENT, readCookieConsent } from "@/app/lib/cookie-consent";

const VISIT_KEY = "jmmc-analytics-visit";

function analyticsAccepted(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.doNotTrack === "1" || nav.globalPrivacyControl) return false;
  return readCookieConsent(document.cookie)?.categories.analytics === true;
}

function send(payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);
  if (navigator.sendBeacon) {
    navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
  } else {
    void fetch("/api/analytics", {
      method: "POST",
      body,
      headers: { "content-type": "application/json" },
      keepalive: true,
    }).catch(() => undefined);
  }
}

/**
 * Own, consent-gated analytics: sends only the path and the clicked link
 * target, on every public page. No identifiers are created; the visit flag
 * lives in sessionStorage and is only set after analytics consent. Do Not
 * Track and Global Privacy Control always win over consent.
 */
export function AnalyticsTracker() {
  const pathname = usePathname();
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || isExcludedPath(pathname)) return;

    const trackPageview = () => {
      if (!analyticsAccepted()) return;
      if (lastTracked.current === pathname) return;
      lastTracked.current = pathname;
      let isVisit = false;
      try {
        if (!window.sessionStorage.getItem(VISIT_KEY)) {
          window.sessionStorage.setItem(VISIT_KEY, "1");
          isVisit = true;
        }
      } catch {
        isVisit = false;
      }
      send({ type: "pageview", path: pathname, referrer: document.referrer || null, isVisit });
    };

    trackPageview();
    window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, trackPageview);
    return () => window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, trackPageview);
  }, [pathname]);

  useEffect(() => {
    if (!pathname || isExcludedPath(pathname)) return;
    const onClick = (event: MouseEvent) => {
      if (!analyticsAccepted()) return;
      const anchor = (event.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.href;
      if (!href.startsWith("http") && !href.startsWith("mailto:") && !href.startsWith("tel:")) return;
      send({ type: "click", path: pathname, target: href });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [pathname]);

  return null;
}
