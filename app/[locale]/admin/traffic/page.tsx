import { Suspense } from "react";

import { LoadingState } from "@/app/components/ui";

import { adminCopy } from "@/app/[locale]/admin/_components/admin-copy";
import { requireAdmin } from "@/app/[locale]/admin/_components/admin-guard";
import { AdminShell, BarChart, KpiCard, RangeTabs, Ranking } from "@/app/[locale]/admin/_components/admin-shell";
import { parseRangeDays, percentChange, summarizeTraffic } from "@/app/lib/analytics";
import { loadAnalytics } from "@/app/lib/analytics-server";
import { isLocale, type Locale } from "@/app/lib/i18n";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Traffic({ locale, searchParams }: { locale: Locale; searchParams: SearchParams }) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.element;
  const t = adminCopy[locale];
  const days = parseRangeDays((await searchParams).days);
  const analytics = await loadAnalytics(days);
  const traffic = summarizeTraffic(analytics.pageviews, days);
  const labels: Record<string, string> = {
    direct: t.direct, search: t.search, social: t.social, other: t.other,
    mobile: t.mobile, tablet: t.tablet, desktop: t.desktop,
  };
  const rename = (rows: { name: string; total: number }[]) =>
    rows.map((row) => ({ ...row, name: labels[row.name] ?? row.name }));

  return (
    <AdminShell description={t.consentNote} locale={locale} section="traffic" title={t.trafficTitle}>
      <div className="flex flex-wrap items-center justify-between gap-space-md">
        <RangeTabs base={`/${locale}/admin/traffic`} days={days} locale={locale} />
        <a
          className="border border-border px-space-md py-space-sm font-headline text-label-caps uppercase text-on-surface hover:border-accent hover:text-primary"
          href={`/${locale}/admin/traffic/export?days=${days}`}
        >
          {t.downloadCsv}
        </a>
      </div>
      {analytics.migrationPending ? (
        <p className="border border-accent bg-surface p-space-md text-body-sm" role="status">{t.migrationPending}</p>
      ) : null}
      <div className="grid gap-space-md sm:grid-cols-2">
        <KpiCard change={percentChange(traffic.totalVisits, traffic.previousVisits)} changeLabel={t.vsPrevious} label={t.visits} value={traffic.totalVisits} />
        <KpiCard change={percentChange(traffic.totalViews, traffic.previousViews)} changeLabel={t.vsPrevious} label={t.pageviews} value={traffic.totalViews} />
      </div>
      <BarChart label={t.pageviews} series={traffic.series.map((point) => ({ day: point.day, value: point.views }))} />
      {traffic.totalViews === 0 ? <p className="text-body-sm text-on-surface-variant">{t.noData}</p> : null}
      <div className="grid gap-space-md lg:grid-cols-2">
        <Ranking emptyLabel={t.noData} rows={traffic.topPages} title={t.topPages} />
        <Ranking emptyLabel={t.noData} rows={traffic.topPosts} title={t.topPosts} />
        <Ranking emptyLabel={t.noData} rows={rename(traffic.referrers)} title={t.referrers} />
        <Ranking emptyLabel={t.noData} rows={rename(traffic.devices)} title={t.devices} />
        <Ranking emptyLabel={t.noData} rows={traffic.locales} title={t.languages} />
        {traffic.countries.length > 0 ? (
          <Ranking emptyLabel={t.noData} rows={traffic.countries} title={t.countries} />
        ) : null}
      </div>
    </AdminShell>
  );
}

export default async function AdminTrafficPage({ params, searchParams }: PageProps<"/[locale]/admin/traffic">) {
  const { locale: value } = await params;
  const locale = isLocale(value) ? value : "es";
  return (
    <Suspense fallback={<LoadingState label={locale === "es" ? "Cargando…" : "Loading…"} variant="page" />}>
      <Traffic locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}
