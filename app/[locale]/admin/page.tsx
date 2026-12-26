import Link from "next/link";
import { Suspense } from "react";

import { LoadingState } from "@/app/components/ui";

import { adminCopy } from "@/app/[locale]/admin/_components/admin-copy";
import { requireAdmin } from "@/app/[locale]/admin/_components/admin-guard";
import { AdminShell, BarChart, KpiCard, Ranking } from "@/app/[locale]/admin/_components/admin-shell";
import { listMembershipRequests } from "@/app/[locale]/auth/membership-data";
import { clicksPer100Views, parseRangeDays, percentChange, summarizeClicks, summarizeTraffic } from "@/app/lib/analytics";
import { loadAnalytics } from "@/app/lib/analytics-server";
import { isLocale, type Locale } from "@/app/lib/i18n";
import { createServerSupabaseClient } from "@/app/lib/supabase/server";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Overview({ locale, searchParams }: { locale: Locale; searchParams: SearchParams }) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.element;
  const t = adminCopy[locale];
  const days = parseRangeDays((await searchParams).days);
  const [analytics, requests] = await Promise.all([
    loadAnalytics(days),
    listMembershipRequests(await createServerSupabaseClient()).catch(() => null),
  ]);
  const traffic = summarizeTraffic(analytics.pageviews, days);
  const clicks = summarizeClicks(analytics.clicks, days);
  const pending = requests?.requests.filter((request) => request.status === "pending").length ?? 0;

  return (
    <AdminShell description={t.overviewBody} locale={locale} section="overview" title={t.overviewTitle}>
      {analytics.migrationPending ? (
        <p className="border border-accent bg-surface p-space-md text-body-sm text-on-surface" role="status">
          {t.migrationPending}
        </p>
      ) : null}
      <div className="grid gap-space-md sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard change={percentChange(traffic.totalVisits, traffic.previousVisits)} changeLabel={t.vsPrevious} label={t.visits} value={traffic.totalVisits} />
        <KpiCard change={percentChange(traffic.totalViews, traffic.previousViews)} changeLabel={t.vsPrevious} label={t.pageviews} value={traffic.totalViews} />
        <KpiCard change={percentChange(clicks.totalClicks, clicks.previousClicks)} changeLabel={t.vsPrevious} label={t.blogClicks} value={clicks.totalClicks} />
        <article className="border border-border bg-surface p-space-lg">
          <p className="font-mono text-mono-code uppercase tracking-[0.14em] text-on-surface-variant">{t.pendingApprovals}</p>
          <p className="mt-space-sm font-headline text-display-sm text-primary">{pending}</p>
          <Link className="mt-space-xs inline-block font-mono text-mono-code uppercase text-accent underline underline-offset-4" href={`/${locale}/admin/approval`}>
            {t.reviewPending}
          </Link>
        </article>
      </div>
      <BarChart label={t.pageviews} series={traffic.series.map((point) => ({ day: point.day, value: point.views }))} />
      <div className="grid gap-space-md lg:grid-cols-2">
        <Ranking emptyLabel={t.noData} rows={traffic.topPages.slice(0, 8)} title={t.topPages} />
        <Ranking emptyLabel={t.noData} rows={clicks.bySource.slice(0, 8)} title={t.byPost} />
      </div>
      <div className="grid gap-space-md lg:grid-cols-2">
        <Ranking emptyLabel={t.noData} rows={traffic.topPosts.slice(0, 8)} title={t.topPosts} />
        <article className="border border-border bg-surface p-space-lg">
          <p className="font-mono text-mono-code uppercase tracking-[0.14em] text-on-surface-variant">{t.clicksPer100}</p>
          <p className="mt-space-sm font-headline text-display-sm text-primary">{clicksPer100Views(clicks.totalClicks, traffic.totalViews)}</p>
          <p className="mt-space-sm text-body-sm text-on-surface-variant">{t.ideasTitle}: {t.ideasBody}</p>
        </article>
      </div>
      <p className="text-body-sm text-on-surface-variant">{t.consentNote}</p>
    </AdminShell>
  );
}

export default async function AdminOverviewPage({ params, searchParams }: PageProps<"/[locale]/admin">) {
  const { locale: value } = await params;
  const locale = isLocale(value) ? value : "es";
  return (
    <Suspense fallback={<LoadingState label={locale === "es" ? "Cargando…" : "Loading…"} variant="page" />}>
      <Overview locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}
