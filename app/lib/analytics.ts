export type ReferrerGroup = "direct" | "search" | "social" | "other";
export type DeviceKind = "mobile" | "tablet" | "desktop";

export type PageviewRow = {
  day: string;
  path: string;
  locale: string;
  referrer_group: string;
  device: string;
  country: string;
  views: number;
  visits: number;
};

export type ClickRow = {
  day: string;
  post_slug: string;
  target_url: string;
  target_host: string;
  link_kind: string;
  clicks: number;
};

const SEARCH_HOSTS = ["google.", "bing.com", "duckduckgo.com", "yahoo.", "ecosia.org", "brave.com", "startpage.com"];
const SOCIAL_HOSTS = [
  "facebook.com", "instagram.com", "linkedin.com", "twitter.com", "x.com", "youtube.com",
  "youtu.be", "tiktok.com", "whatsapp.com", "telegram.org", "t.me", "threads.net", "bsky.app",
];

export function classifyReferrer(referrer: string | null | undefined, siteHost: string): ReferrerGroup {
  if (!referrer) return "direct";
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase();
  } catch {
    return "direct";
  }
  if (!host || host === siteHost.toLowerCase()) return "direct";
  if (SEARCH_HOSTS.some((part) => host.includes(part))) return "search";
  if (SOCIAL_HOSTS.some((part) => host === part || host.endsWith(`.${part}`))) return "social";
  return "other";
}

export function deviceFromUserAgent(userAgent: string | null | undefined): DeviceKind {
  const ua = (userAgent ?? "").toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua) || (/android/.test(ua) && !/mobile/.test(ua))) return "tablet";
  if (/mobi|iphone|ipod|android|windows phone/.test(ua)) return "mobile";
  return "desktop";
}

export function isExcludedPath(path: string): boolean {
  return /^\/(es|en)\/(admin|login)(\/|$)/.test(path) || /^\/(es|en)\/blog\/editor(\/|$)/.test(path) || path.startsWith("/api/");
}

export function normalizeTrackedPath(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 300) return null;
  const path = value.split(/[?#]/)[0];
  if (!/^\/(es|en)(\/[a-z0-9\-._~!$&'()*+,;=:@%]*)*\/?$/i.test(path)) return null;
  if (isExcludedPath(path)) return null;
  return path.length > 1 ? path.replace(/\/$/, "") : path;
}

export function postSlugFromPath(path: string): string | null {
  const match = path.match(/^\/(?:es|en)\/blog\/([a-z0-9-]+)$/);
  return match ? match[1] : null;
}

/**
 * Source key stored in the clicks table's post_slug column: the article slug
 * inside the blog, or the page key elsewhere (inicio, proyectos, contacto…),
 * so clicks are counted across the whole site, not only in articles.
 */
export function clickSourceFromPath(path: string): string | null {
  const slug = postSlugFromPath(path);
  if (slug) return slug;
  const match = path.match(/^\/(?:es|en)(?:\/(.*))?$/);
  if (!match) return null;
  const rest = (match[1] ?? "").replace(/\/$/, "");
  if (!rest) return "inicio";
  return rest.slice(0, 200);
}

const BOT_PATTERN =
  /bot|crawler|spider|slurp|headless|lighthouse|pagespeed|pingdom|uptime|monitor|curl|wget|python-requests|axios|node-fetch/i;

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  return BOT_PATTERN.test(userAgent ?? "");
}

/** Clicks per 100 pageviews, one decimal; 0 when there are no pageviews. */
export function clicksPer100Views(clicks: number, views: number): number {
  if (views <= 0) return 0;
  return Math.round((clicks / views) * 1000) / 10;
}

export function classifyLinkKind(targetUrl: string, siteHost: string): "internal" | "youtube" | "external" {
  try {
    const url = new URL(targetUrl);
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(url.hostname) || url.hostname === "youtu.be") return "youtube";
    if (url.hostname.toLowerCase() === siteHost.toLowerCase()) return "internal";
    return "external";
  } catch {
    return "external";
  }
}

export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function lastDays(count: number, today = new Date()): string[] {
  const days: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - offset));
    days.push(dayKey(date));
  }
  return days;
}

function sumBy<T>(rows: readonly T[], key: (row: T) => string, value: (row: T) => number) {
  const totals = new Map<string, number>();
  for (const row of rows) totals.set(key(row), (totals.get(key(row)) ?? 0) + value(row));
  return [...totals.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);
}

export type TrafficSummary = {
  days: string[];
  series: { day: string; views: number; visits: number }[];
  totalViews: number;
  totalVisits: number;
  previousViews: number;
  previousVisits: number;
  topPages: { name: string; total: number }[];
  topPosts: { name: string; total: number }[];
  referrers: { name: string; total: number }[];
  devices: { name: string; total: number }[];
  countries: { name: string; total: number }[];
  locales: { name: string; total: number }[];
};

export function summarizeTraffic(rows: readonly PageviewRow[], rangeDays: number, today = new Date()): TrafficSummary {
  const days = lastDays(rangeDays, today);
  const previousDays = lastDays(rangeDays * 2, today).slice(0, rangeDays);
  const inRange = rows.filter((row) => days.includes(row.day));
  const previous = rows.filter((row) => previousDays.includes(row.day));
  const series = days.map((day) => ({
    day,
    views: inRange.filter((row) => row.day === day).reduce((sum, row) => sum + row.views, 0),
    visits: inRange.filter((row) => row.day === day).reduce((sum, row) => sum + row.visits, 0),
  }));
  return {
    days,
    series,
    totalViews: inRange.reduce((sum, row) => sum + row.views, 0),
    totalVisits: inRange.reduce((sum, row) => sum + row.visits, 0),
    previousViews: previous.reduce((sum, row) => sum + row.views, 0),
    previousVisits: previous.reduce((sum, row) => sum + row.visits, 0),
    topPages: sumBy(inRange, (row) => row.path, (row) => row.views).slice(0, 15),
    topPosts: sumBy(
      inRange.filter((row) => postSlugFromPath(row.path)),
      (row) => postSlugFromPath(row.path) as string,
      (row) => row.views,
    ).slice(0, 15),
    referrers: sumBy(inRange, (row) => row.referrer_group, (row) => row.views),
    devices: sumBy(inRange, (row) => row.device, (row) => row.views),
    countries: sumBy(inRange.filter((row) => row.country && row.country !== "unknown"), (row) => row.country, (row) => row.views).slice(0, 10),
    locales: sumBy(inRange, (row) => row.locale, (row) => row.views),
  };
}

export type ClickSummary = {
  series: { day: string; clicks: number }[];
  totalClicks: number;
  previousClicks: number;
  bySource: { name: string; total: number }[];
  byTarget: { name: string; total: number }[];
  byKind: { name: string; total: number }[];
};

export function summarizeClicks(rows: readonly ClickRow[], rangeDays: number, today = new Date()): ClickSummary {
  const days = lastDays(rangeDays, today);
  const previousDays = lastDays(rangeDays * 2, today).slice(0, rangeDays);
  const inRange = rows.filter((row) => days.includes(row.day));
  return {
    series: days.map((day) => ({ day, clicks: inRange.filter((row) => row.day === day).reduce((sum, row) => sum + row.clicks, 0) })),
    totalClicks: inRange.reduce((sum, row) => sum + row.clicks, 0),
    previousClicks: rows.filter((row) => previousDays.includes(row.day)).reduce((sum, row) => sum + row.clicks, 0),
    bySource: sumBy(inRange, (row) => row.post_slug, (row) => row.clicks).slice(0, 15),
    byTarget: sumBy(inRange, (row) => row.target_url, (row) => row.clicks).slice(0, 20),
    byKind: sumBy(inRange, (row) => row.link_kind, (row) => row.clicks),
  };
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 100);
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function trafficCsv(rows: readonly PageviewRow[]): string {
  const lines = ["day,path,locale,referrer_group,device,country,views,visits"];
  for (const row of rows) {
    lines.push([row.day, row.path, row.locale, row.referrer_group, row.device, row.country, row.views, row.visits].map(csvCell).join(","));
  }
  return `${lines.join("\n")}\n`;
}

export function clicksCsv(rows: readonly ClickRow[]): string {
  const lines = ["day,post_slug,target_url,target_host,link_kind,clicks"];
  for (const row of rows) {
    lines.push([row.day, row.post_slug, row.target_url, row.target_host, row.link_kind, row.clicks].map(csvCell).join(","));
  }
  return `${lines.join("\n")}\n`;
}

export function parseRangeDays(value: string | string[] | undefined): 1 | 7 | 30 | 90 {
  return value === "1" ? 1 : value === "7" ? 7 : value === "90" ? 90 : 30;
}
