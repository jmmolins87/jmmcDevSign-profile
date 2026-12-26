import { createHash } from "node:crypto";

import {
  classifyLinkKind,
  classifyReferrer,
  clickSourceFromPath,
  deviceFromUserAgent,
  isBotUserAgent,
  normalizeTrackedPath,
} from "@/app/lib/analytics";
import { recordClick, recordPageview } from "@/app/lib/analytics-server";
import { readCookieConsent } from "@/app/lib/cookie-consent";
import { getEditorialAccess } from "@/app/lib/supabase/session";

// Basic in-memory rate limit. The IP is only hashed in memory for this check;
// it is never stored or logged.
const buckets = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 120;
const RATE_WINDOW_MS = 60_000;

function rateLimited(request: Request): boolean {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const key = createHash("sha256").update(ip).digest("hex");
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    if (buckets.size > 5000) buckets.clear();
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT;
}

function noContent(status = 204) {
  return new Response(null, { status, headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== url.host) return noContent(403);
    } catch {
      return noContent(403);
    }
  }
  if (rateLimited(request)) return noContent(429);

  // Only visitors who accepted the analytics category are counted. Bots and
  // Do Not Track / Global Privacy Control signals are never counted.
  if (isBotUserAgent(request.headers.get("user-agent"))) return noContent();
  if (request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1") return noContent();
  const consent = readCookieConsent(request.headers.get("cookie") ?? "");
  if (!consent?.categories.analytics) return noContent();

  let payload: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 4096) return noContent(413);
    payload = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return noContent(400);
  }

  const path = normalizeTrackedPath(payload.path);
  if (!path) return noContent();

  // Never count the site's own admin/editor accounts.
  try {
    const access = await getEditorialAccess();
    if (access.status === "active" && (access.role === "admin" || access.role === "editor")) {
      return noContent();
    }
  } catch {
    // If the session check fails, fall through and count anonymously.
  }

  if (payload.type === "pageview") {
    const countryHeader = request.headers.get("x-vercel-ip-country") ?? "";
    await recordPageview({
      path,
      locale: path.startsWith("/en") ? "en" : "es",
      referrerGroup: classifyReferrer(
        typeof payload.referrer === "string" ? payload.referrer.slice(0, 500) : null,
        url.hostname,
      ),
      device: deviceFromUserAgent(request.headers.get("user-agent")),
      country: /^[A-Z]{2}$/.test(countryHeader) ? countryHeader : "unknown",
      isVisit: payload.isVisit === true,
    }).catch(() => false);
    return noContent();
  }

  if (payload.type === "click") {
    const source = clickSourceFromPath(path);
    const target = typeof payload.target === "string" ? payload.target.slice(0, 500) : "";
    if (!source || !target) return noContent();
    let targetUrl: URL;
    try {
      targetUrl = new URL(target);
    } catch {
      return noContent();
    }
    if (!["https:", "http:", "mailto:", "tel:"].includes(targetUrl.protocol)) return noContent();
    targetUrl.hash = "";
    targetUrl.search = "";
    await recordClick({
      postSlug: source,
      targetUrl: targetUrl.toString().slice(0, 500),
      targetHost: (targetUrl.hostname || targetUrl.protocol.replace(":", "")).slice(0, 200),
      linkKind: classifyLinkKind(targetUrl.toString(), url.hostname),
    }).catch(() => false);
    return noContent();
  }

  return noContent(400);
}
