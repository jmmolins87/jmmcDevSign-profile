import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AnalyticsTracker } from "@/app/[locale]/_components/analytics-tracker";
import { CookieConsent } from "@/app/[locale]/_components/cookie-consent";
import { SiteShell } from "@/app/[locale]/_components/site-shell";
import { AccountNavigation } from "@/app/[locale]/auth/account-navigation";
import { AdminNavigation } from "@/app/[locale]/auth/admin-navigation";
import { isLocale } from "@/app/lib/i18n";
import { LocaleProvider } from "@/app/lib/locale-context";

export function generateStaticParams() { return [{ locale: "es" }, { locale: "en" }]; }

// Wait for the locale before streaming so unsupported locales get an HTTP 404.
export const instant = false;

export default async function PublicLayout({
  children,
  params,
  modal,
}: Readonly<{ children: React.ReactNode; modal: React.ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <LocaleProvider locale={locale}>
      <SiteShell
        accountMenu={
          <Suspense fallback={<span aria-hidden="true" className="inline-flex size-11 shrink-0 border border-border lg:size-auto lg:min-h-10 lg:min-w-24" />}>
            <AccountNavigation locale={locale} />
          </Suspense>
        }
        adminLink={<Suspense fallback={null}><AdminNavigation /></Suspense>}
        mobileAdminItem={<Suspense fallback={null}><AdminNavigation mobile /></Suspense>}
      >
        {children}{modal}
      </SiteShell>
      <CookieConsent />
      <AnalyticsTracker />
    </LocaleProvider>
  );
}
