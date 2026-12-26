import { describe, expect, it } from "vitest";

import {
  classifyLinkKind,
  classifyReferrer,
  clickSourceFromPath,
  clicksCsv,
  clicksPer100Views,
  deviceFromUserAgent,
  isBotUserAgent,
  isExcludedPath,
  parseRangeDays,
  normalizeTrackedPath,
  postSlugFromPath,
  summarizeClicks,
  summarizeTraffic,
  trafficCsv,
  type ClickRow,
  type PageviewRow,
} from "@/app/lib/analytics";

describe("analytics classification", () => {
  it("groups referrers without keeping the full URL", () => {
    expect(classifyReferrer(null, "www.jmmcdevsign.es")).toBe("direct");
    expect(classifyReferrer("https://www.google.es/search?q=x", "www.jmmcdevsign.es")).toBe("search");
    expect(classifyReferrer("https://www.linkedin.com/feed", "www.jmmcdevsign.es")).toBe("social");
    expect(classifyReferrer("https://example.com/post", "www.jmmcdevsign.es")).toBe("other");
    expect(classifyReferrer("https://www.jmmcdevsign.es/es", "www.jmmcdevsign.es")).toBe("direct");
  });

  it("detects device kind and excluded paths", () => {
    expect(deviceFromUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile")).toBe("mobile");
    expect(deviceFromUserAgent("Mozilla/5.0 (iPad; CPU OS 17_0)")).toBe("tablet");
    expect(deviceFromUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X)")).toBe("desktop");
    expect(isExcludedPath("/es/admin/traffic")).toBe(true);
    expect(isExcludedPath("/en/login")).toBe(true);
    expect(isExcludedPath("/es/blog/editor")).toBe(true);
    expect(isExcludedPath("/es/blog/un-post")).toBe(false);
  });

  it("normalizes tracked paths and rejects admin or foreign paths", () => {
    expect(normalizeTrackedPath("/es/blog/un-post?utm=x")).toBe("/es/blog/un-post");
    expect(normalizeTrackedPath("/es/admin")).toBeNull();
    expect(normalizeTrackedPath("https://evil.example/es")).toBeNull();
    expect(postSlugFromPath("/en/blog/my-post")).toBe("my-post");
    expect(classifyLinkKind("https://youtube.com/shorts/abc", "www.jmmcdevsign.es")).toBe("youtube");
    expect(classifyLinkKind("https://www.jmmcdevsign.es/es/blog/otro", "www.jmmcdevsign.es")).toBe("internal");
    expect(classifyLinkKind("https://blog.google/post", "www.jmmcdevsign.es")).toBe("external");
  });
});

describe("analytics aggregation", () => {
  const today = new Date("2026-12-20T12:00:00Z");
  const pageviews: PageviewRow[] = [
    { day: "2026-12-20", path: "/es/blog/a", locale: "es", referrer_group: "search", device: "mobile", country: "ES", views: 10, visits: 8 },
    { day: "2026-12-19", path: "/es/blog/a", locale: "es", referrer_group: "direct", device: "desktop", country: "ES", views: 5, visits: 5 },
    { day: "2026-12-10", path: "/es", locale: "es", referrer_group: "direct", device: "desktop", country: "unknown", views: 100, visits: 90 },
  ];
  const clicks: ClickRow[] = [
    { day: "2026-12-20", post_slug: "a", target_url: "https://blog.google/x", target_host: "blog.google", link_kind: "external", clicks: 3 },
    { day: "2026-12-13", post_slug: "a", target_url: "https://youtube.com/shorts/1", target_host: "youtube.com", link_kind: "youtube", clicks: 7 },
  ];

  it("summarizes the range and compares with the previous period", () => {
    const summary = summarizeTraffic(pageviews, 7, today);
    expect(summary.totalViews).toBe(15);
    expect(summary.totalVisits).toBe(13);
    expect(summary.previousViews).toBe(100);
    expect(summary.topPages[0]).toEqual({ name: "/es/blog/a", total: 15 });
    expect(summary.countries).toEqual([{ name: "ES", total: 15 }]);
    expect(summary.series).toHaveLength(7);
  });

  it("summarizes clicks by post, target and kind", () => {
    const summary = summarizeClicks(clicks, 7, today);
    expect(summary.totalClicks).toBe(3);
    expect(summary.previousClicks).toBe(7);
    expect(summary.bySource[0]).toEqual({ name: "a", total: 3 });
    expect(summary.byKind[0].name).toBe("external");
  });

  it("keys clicks by source page across the whole site", () => {
    expect(clickSourceFromPath("/es/blog/un-post")).toBe("un-post");
    expect(clickSourceFromPath("/es")).toBe("inicio");
    expect(clickSourceFromPath("/en/projects")).toBe("projects");
    expect(clickSourceFromPath("/fr/blog/x")).toBeNull();
    expect(isBotUserAgent("Googlebot/2.1")).toBe(true);
    expect(isBotUserAgent("Mozilla/5.0 (iPhone) Mobile")).toBe(false);
    expect(clicksPer100Views(25, 200)).toBe(12.5);
    expect(clicksPer100Views(5, 0)).toBe(0);
    expect(parseRangeDays("90")).toBe(90);
    expect(parseRangeDays("999")).toBe(30);
  });

  it("builds CSV exports", () => {
    expect(trafficCsv(pageviews).split("\n")[0]).toContain("day,path,locale");
    expect(clicksCsv(clicks)).toContain("blog.google");
  });
});
