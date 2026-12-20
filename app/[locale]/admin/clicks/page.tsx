import { Suspense } from "react";

import { LoadingState } from "@/app/components/ui";

import { adminCopy } from "@/app/[locale]/admin/_components/admin-copy";
import { requireAdmin } from "@/app/[locale]/admin/_components/admin-guard";
import { AdminShell, BarChart, KpiCard, RangeTabs, Ranking } from "@/app/[locale]/admin/_components/admin-shell";
import { parseRangeDays, percentChange, summarizeClicks } from "@/app/lib/analytics";
import { loadAnalytics } from "@/app/lib/analytics-server";
import { isLocale, type Locale } from "@/app/lib/i18n";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Clicks({ locale, searchParams }: { locale: Locale; searchParams: SearchParams }) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.element;
  const t = adminCopy[locale];
  const days = parseRangeDays((await searchParams).days);
  const analytics = await loadAnalytics(days);
  const clicks = summarizeClicks(analytics.clicks, days);
  const labels: Record<string, string> = { internal: t.internal, youtube: t.youtube, external: t.external };

  return (
    <AdminShell description={t.consentNote} locale={locale} section="clicks" title={t.clicksTitle}>
      <div className="flex flex-wrap items-center justify-between gap-space-md">
        <RangeTabs base={`/${locale}/admin/clicks`} days={days} locale={locale} />
        <a
          className="border border-border px-space-md py-space-sm font-headline text-label-caps uppercase text-on-surface hover:border-accent hover:text-primary"
          href={`/${locale}/admin/clicks/export?days=${days}`}
        >
          {t.downloadCsv}
        </a>
      </div>
      {analytics.migrationPending ? (
        <p className="border border-accent bg-surface p-space-md text-body-sm" role="status">{t.migrationPending}</p>
      ) : null}
      <KpiCard change={percentChange(clicks.totalClicks, clicks.previousClicks)} changeLabel={t.vsPrevious} label={t.blogClicks} value={clicks.totalClicks} />
      <BarChart label={t.blogClicks} series={clicks.series.map((point) => ({ day: point.day, value: point.clicks }))} />
      {clicks.totalClicks === 0 ? <p className="text-body-sm text-on-surface-variant">{t.noData}</p> : null}
      <div className="grid gap-space-md lg:grid-cols-2">
        <Ranking emptyLabel={t.noData} rows={clicks.byPost} title={t.byPost} />
        <Ranking
          emptyLabel={t.noData}
          rows={clicks.byKind.map((row) => ({ ...row, name: labels[row.name] ?? row.name }))}
          title={t.byKind}
        />
      </div>
      <Ranking emptyLabel={t.noData} rows={clicks.byTarget} title={t.byTarget} />
    </AdminShell>
  );
}

export default async function AdminClicksPage({ params, searchParams }: PageProps<"/[locale]/admin/clicks">) {
  const { locale: value } = await params;
  const locale = isLocale(value) ? value : "es";
  return (
    <Suspense fallback={<LoadingState label={locale === "es" ? "Cargando…" : "Loading…"} variant="page" />}>
      <Clicks locale={locale} searchParams={searchParams} />
    </Suspense>
  );
}
