"use client";

import Link from "next/link";
import { CookieSettingsButton } from "@/app/[locale]/_components/cookie-consent";
import { legalPath, type LegalPageKey } from "@/app/lib/legal-paths";
import { useLocale } from "@/app/lib/locale-context";

const labels: Record<"es" | "en", Record<LegalPageKey, string>> = {
  es: { legalNotice: "Aviso legal", privacy: "Privacidad", cookies: "Cookies" },
  en: { legalNotice: "Legal notice", privacy: "Privacy", cookies: "Cookies" },
};

export function LegalLinks({ className = "" }: { className?: string }) {
  const locale = useLocale();
  const linkClass = "text-on-surface-variant uppercase transition-colors hover:text-primary";
  return (
    <nav aria-label={locale === "es" ? "Enlaces legales" : "Legal links"} className={`flex flex-wrap gap-space-md font-mono text-mono-code uppercase tracking-[0.12em] ${className}`}>
      {(Object.keys(labels[locale]) as LegalPageKey[]).map((key) => (
        <Link className={linkClass} href={legalPath(locale, key)} key={key}>
          {labels[locale][key]}
        </Link>
      ))}
      <CookieSettingsButton className={`${linkClass} cursor-pointer`} />
    </nav>
  );
}

export function PrivacyLink({ className = "" }: { className?: string }) {
  const locale = useLocale();
  return (
    <Link className={`underline decoration-accent underline-offset-4 hover:text-primary ${className}`} href={legalPath(locale, "privacy")}>
      {labels[locale].privacy}
    </Link>
  );
}
