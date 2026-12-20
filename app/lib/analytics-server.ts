import "server-only";

import { lastDays, type ClickRow, type PageviewRow } from "@/app/lib/analytics";
import { createServiceSupabaseClient } from "@/app/lib/supabase/service";

type RpcClient = {
  rpc: (name: string, args: Record<string, unknown>) => Promise<{ error: unknown }>;
};

function rpcClient(): RpcClient {
  return createServiceSupabaseClient() as unknown as RpcClient;
}

export async function recordPageview(input: {
  path: string;
  locale: string;
  referrerGroup: string;
  device: string;
  country: string;
  isVisit: boolean;
}): Promise<boolean> {
  const { error } = await rpcClient().rpc("record_analytics_pageview", {
    p_path: input.path,
    p_locale: input.locale,
    p_referrer_group: input.referrerGroup,
    p_device: input.device,
    p_country: input.country,
    p_is_visit: input.isVisit,
  });
  return !error;
}

export async function recordClick(input: {
  postSlug: string;
  targetUrl: string;
  targetHost: string;
  linkKind: string;
}): Promise<boolean> {
  const { error } = await rpcClient().rpc("record_analytics_click", {
    p_post_slug: input.postSlug,
    p_target_url: input.targetUrl,
    p_target_host: input.targetHost,
    p_link_kind: input.linkKind,
  });
  return !error;
}

export type AnalyticsData = {
  pageviews: PageviewRow[];
  clicks: ClickRow[];
  /** True when the analytics tables do not exist yet (migration not applied). */
  migrationPending: boolean;
};

export async function loadAnalytics(rangeDays: number): Promise<AnalyticsData> {
  const since = lastDays(rangeDays * 2)[0];
  try {
    const service = createServiceSupabaseClient() as unknown as {
      from: (table: string) => {
        select: (columns: string) => {
          gte: (column: string, value: string) => Promise<{ data: unknown[] | null; error: unknown }>;
        };
      };
    };
    const [pageviews, clicks] = await Promise.all([
      service
        .from("analytics_daily_pageviews")
        .select("day,path,locale,referrer_group,device,country,views,visits")
        .gte("day", since),
      service
        .from("analytics_daily_clicks")
        .select("day,post_slug,target_url,target_host,link_kind,clicks")
        .gte("day", since),
    ]);
    if (pageviews.error || clicks.error) {
      return { pageviews: [], clicks: [], migrationPending: true };
    }
    return {
      pageviews: (pageviews.data ?? []) as PageviewRow[],
      clicks: (clicks.data ?? []) as ClickRow[],
      migrationPending: false,
    };
  } catch {
    return { pageviews: [], clicks: [], migrationPending: true };
  }
}
