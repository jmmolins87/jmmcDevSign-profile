import { describe, expect, it } from "vitest";
import {
  createCookieConsent,
  parseCookieConsent,
  readCookieConsent,
  serializeCookieConsent,
} from "@/app/lib/cookie-consent";
import { localePath } from "@/app/lib/i18n";
import { legalPath } from "@/app/lib/legal-paths";

describe("cookie consent storage", () => {
  it("round-trips a versioned choice with its date", () => {
    const consent = createCookieConsent({ analytics: true, marketing: false }, "2026-12-20T12:00:00.000Z");
    const header = serializeCookieConsent(consent).split(";")[0];
    expect(readCookieConsent(`other=1; ${header}`)).toEqual(consent);
    expect(serializeCookieConsent(consent)).toContain("Max-Age=31536000");
    expect(serializeCookieConsent(consent)).toContain("SameSite=Lax");
  });

  it("rejects missing, malformed or outdated choices so the banner shows again", () => {
    expect(parseCookieConsent(null)).toBeNull();
    expect(parseCookieConsent("not-json")).toBeNull();
    expect(
      parseCookieConsent(encodeURIComponent(JSON.stringify({ version: 0, decidedAt: "2026-12-20T12:00:00.000Z", categories: { analytics: true, marketing: true } }))),
    ).toBeNull();
  });
});

describe("legal routes", () => {
  it("uses localised slugs and translates them when switching language", () => {
    expect(legalPath("es", "legalNotice")).toBe("/es/aviso-legal");
    expect(legalPath("en", "privacy")).toBe("/en/privacy");
    expect(localePath("/es/aviso-legal", "en")).toBe("/en/legal-notice");
    expect(localePath("/en/privacy", "es")).toBe("/es/privacidad");
    expect(localePath("/es/cookies", "en")).toBe("/en/cookies");
  });
});
