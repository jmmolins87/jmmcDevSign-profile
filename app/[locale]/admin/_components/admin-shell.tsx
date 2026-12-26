import Link from "next/link";
import type { ReactNode } from "react";

import { adminCopy } from "@/app/[locale]/admin/_components/admin-copy";
import type { Locale } from "@/app/lib/i18n";

export type AdminSection = "overview" | "users" | "approvals" | "traffic" | "clicks";

export function AdminShell({
  locale,
  section,
  title,
  description,
  children,
}: {
  locale: Locale;
  section: AdminSection;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const t = adminCopy[locale];
  const items: { key: AdminSection; label: string; href: string }[] = [
    { key: "overview", label: t.overview, href: `/${locale}/admin` },
    { key: "users", label: t.users, href: `/${locale}/admin/users` },
    { key: "approvals", label: t.approvals, href: `/${locale}/admin/approval` },
    { key: "traffic", label: t.traffic, href: `/${locale}/admin/traffic` },
    { key: "clicks", label: t.clicks, href: `/${locale}/admin/clicks` },
  ];
  return (
    <main className="min-h-[calc(100svh-4rem)] bg-surface-lowest">
      <div className="mx-auto grid w-full max-w-[var(--layout-content-max)] lg:grid-cols-[220px_1fr]">
        <aside className="border-b border-border px-margin py-space-lg sm:px-margin-tablet lg:border-b-0 lg:border-r lg:px-space-lg lg:py-space-2xl">
          <p className="font-mono text-mono-code uppercase tracking-[0.16em] text-accent">
            {"{ JM }"} {t.panel}
          </p>
          <nav aria-label={t.panel} className="mt-space-md flex flex-wrap gap-space-xs lg:grid">
            {items.map((item) => (
              <Link
                aria-current={item.key === section ? "page" : undefined}
                className={
                  item.key === section
                    ? "border border-accent bg-surface px-space-md py-space-sm font-headline text-label-caps uppercase tracking-[0.08em] text-primary"
                    : "border border-transparent px-space-md py-space-sm font-headline text-label-caps uppercase tracking-[0.08em] text-on-surface-variant hover:border-border hover:text-primary"
                }
                href={item.href}
                key={item.key}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link
            className="mt-space-lg inline-block font-mono text-mono-code uppercase text-on-surface-variant underline decoration-accent underline-offset-4 hover:text-primary"
            href={`/${locale}/`}
          >
            ← {t.backToSite}
          </Link>
        </aside>
        <section className="grid content-start gap-space-xl px-margin py-space-xl sm:px-margin-tablet lg:px-margin-desktop lg:py-space-2xl">
          <header>
            <p className="font-mono text-mono-code uppercase tracking-[0.16em] text-accent">
              {"{ ADMIN }"}
            </p>
            <h1 className="mt-space-sm font-headline text-headline-lg uppercase text-primary">{title}</h1>
            {description ? (
              <p className="mt-space-sm max-w-2xl text-body-sm leading-relaxed text-on-surface-variant">{description}</p>
            ) : null}
          </header>
          {children}
        </section>
      </div>
    </main>
  );
}

export function RangeTabs({ locale, base, days }: { locale: Locale; base: string; days: number }) {
  const t = adminCopy[locale];
  const options = [
    { days: 1, label: t.today },
    { days: 7, label: t.days7 },
    { days: 30, label: t.days30 },
    { days: 90, label: t.days90 },
  ];
  return (
    <nav aria-label={t.traffic} className="flex flex-wrap gap-space-xs">
      {options.map((option) => (
        <Link
          aria-current={option.days === days ? "page" : undefined}
          className={
            option.days === days
              ? "border border-accent bg-surface px-space-md py-space-sm font-headline text-label-caps uppercase text-primary"
              : "border border-border px-space-md py-space-sm font-headline text-label-caps uppercase text-on-surface-variant hover:text-primary"
          }
          href={`${base}?days=${option.days}`}
          key={option.days}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}

export function KpiCard({
  label,
  value,
  change,
  changeLabel,
}: {
  label: string;
  value: number;
  change: number | null;
  changeLabel: string;
}) {
  return (
    <article className="border border-border bg-surface p-space-lg">
      <p className="font-mono text-mono-code uppercase tracking-[0.14em] text-on-surface-variant">{label}</p>
      <p className="mt-space-sm font-headline text-display-sm text-primary">{value.toLocaleString()}</p>
      <p className="mt-space-xs font-mono text-mono-code uppercase text-accent">
        {change === null ? "—" : `${change >= 0 ? "+" : ""}${change}%`} {changeLabel}
      </p>
    </article>
  );
}

export function BarChart({
  series,
  label,
}: {
  series: readonly { day: string; value: number }[];
  label: string;
}) {
  const max = Math.max(1, ...series.map((point) => point.value));
  const width = 720;
  const height = 180;
  const barWidth = width / Math.max(1, series.length);
  return (
    <figure aria-label={label} className="border border-border bg-surface p-space-lg">
      <figcaption className="font-mono text-mono-code uppercase tracking-[0.14em] text-on-surface-variant">
        {label}
      </figcaption>
      <svg className="mt-space-md h-auto w-full" role="img" viewBox={`0 0 ${width} ${height + 24}`}>
        {series.map((point, index) => {
          const barHeight = (point.value / max) * height;
          return (
            <g key={point.day}>
              <rect
                fill="var(--color-accent)"
                height={Math.max(point.value > 0 ? 2 : 0, barHeight)}
                width={Math.max(2, barWidth - 4)}
                x={index * barWidth + 2}
                y={height - barHeight}
              >
                <title>{`${point.day}: ${point.value}`}</title>
              </rect>
              {series.length <= 7 || index % 5 === 0 ? (
                <text fill="currentColor" fontSize="11" x={index * barWidth + 2} y={height + 18}>
                  {point.day.slice(5)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

export function Ranking({
  title,
  rows,
  emptyLabel,
}: {
  title: string;
  rows: readonly { name: string; total: number }[];
  emptyLabel: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.total));
  return (
    <section className="border border-border bg-surface p-space-lg">
      <h2 className="font-headline text-label-caps uppercase tracking-[0.08em] text-primary">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-space-md text-body-sm text-on-surface-variant">{emptyLabel}</p>
      ) : (
        <ul className="mt-space-md grid gap-space-sm">
          {rows.map((row) => (
            <li className="grid gap-space-2xs" key={row.name}>
              <div className="flex items-baseline justify-between gap-space-md">
                <span className="wrap-anywhere text-body-sm text-on-surface">{row.name}</span>
                <span className="font-mono text-mono-code text-accent">{row.total}</span>
              </div>
              <div className="h-1 bg-surface-container-high">
                <div className="h-full bg-accent" style={{ width: `${Math.round((row.total / max) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
