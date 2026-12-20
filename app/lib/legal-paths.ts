import type { Locale } from "@/app/lib/i18n";

export type LegalPageKey = "legalNotice" | "privacy" | "cookies";

export const legalSlugs: Record<Locale, Record<LegalPageKey, string>> = {
  es: { legalNotice: "aviso-legal", privacy: "privacidad", cookies: "cookies" },
  en: { legalNotice: "legal-notice", privacy: "privacy", cookies: "cookies" },
};

export function legalPath(locale: Locale, key: LegalPageKey): string {
  return `/${locale}/${legalSlugs[locale][key]}`;
}

/** Translate a legal slug when the language selector changes locale. */
export function translateLegalPath(pathname: string, locale: Locale): string | null {
  const match = pathname.match(/^\/(es|en)\/([^/?#]+)(.*)$/);
  if (!match) return null;
  const [, sourceLocale, slug, rest] = match;
  const entry = (Object.entries(legalSlugs[sourceLocale as Locale]) as Array<[LegalPageKey, string]>).find(
    ([, value]) => value === slug,
  );
  return entry ? `/${locale}/${legalSlugs[locale][entry[0]]}${rest}` : null;
}
