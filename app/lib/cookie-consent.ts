export const COOKIE_CONSENT_VERSION = 1;
export const COOKIE_CONSENT_COOKIE = "jmmc-cookie-consent";
export const COOKIE_CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
export const COOKIE_SETTINGS_EVENT = "jmmc:open-cookie-settings";
export const COOKIE_CONSENT_CHANGED_EVENT = "jmmc:cookie-consent-changed";

export type CookieCategories = {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
};

export type CookieConsent = {
  version: number;
  decidedAt: string;
  categories: CookieCategories;
};

export const rejectedCategories: CookieCategories = {
  necessary: true,
  analytics: false,
  marketing: false,
};

export const acceptedCategories: CookieCategories = {
  necessary: true,
  analytics: true,
  marketing: true,
};

export function createCookieConsent(
  categories: Omit<CookieCategories, "necessary">,
  decidedAt = new Date().toISOString(),
): CookieConsent {
  return {
    version: COOKIE_CONSENT_VERSION,
    decidedAt,
    categories: { necessary: true, analytics: categories.analytics, marketing: categories.marketing },
  };
}

export function parseCookieConsent(value: string | null | undefined): CookieConsent | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as Partial<CookieConsent>;
    if (parsed.version !== COOKIE_CONSENT_VERSION || typeof parsed.decidedAt !== "string") return null;
    if (Number.isNaN(Date.parse(parsed.decidedAt))) return null;
    const categories = parsed.categories;
    if (!categories || typeof categories.analytics !== "boolean" || typeof categories.marketing !== "boolean") return null;
    return createCookieConsent(categories, parsed.decidedAt);
  } catch {
    return null;
  }
}

export function readCookieConsent(cookieHeader: string): CookieConsent | null {
  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === COOKIE_CONSENT_COOKIE) return parseCookieConsent(rest.join("="));
  }
  return null;
}

export function serializeCookieConsent(consent: CookieConsent): string {
  const value = encodeURIComponent(JSON.stringify(consent));
  return `${COOKIE_CONSENT_COOKIE}=${value}; Path=/; Max-Age=${COOKIE_CONSENT_MAX_AGE_SECONDS}; SameSite=Lax`;
}

export function saveCookieConsent(consent: CookieConsent): void {
  document.cookie = serializeCookieConsent(consent);
  window.dispatchEvent(new CustomEvent<CookieConsent>(COOKIE_CONSENT_CHANGED_EVENT, { detail: consent }));
}

export function openCookieSettings(): void {
  window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT));
}
