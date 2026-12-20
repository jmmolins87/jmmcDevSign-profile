"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  acceptedCategories,
  COOKIE_CONSENT_CHANGED_EVENT,
  COOKIE_SETTINGS_EVENT,
  createCookieConsent,
  openCookieSettings,
  readCookieConsent,
  rejectedCategories,
  saveCookieConsent,
  type CookieConsent as CookieConsentValue,
} from "@/app/lib/cookie-consent";
import { useLocale } from "@/app/lib/locale-context";

const copy = {
  es: {
    title: "{ COOKIES }",
    body: "Usamos cookies técnicas necesarias para que la web funcione. La analítica propia y el marketing están desactivados por defecto y solo se activan con tu consentimiento; no cargamos scripts de publicidad ni de analítica de terceros.",
    accept: "Aceptar todo",
    reject: "Rechazar todo",
    configure: "Configurar",
    save: "Guardar selección",
    necessary: "Necesarias",
    necessaryBody: "Sesión, seguridad y tu elección de cookies. Siempre activas.",
    analytics: "Analítica",
    analyticsBody: "Medición propia y agregada de visitas y clics del blog, sin identificadores. Solo si la aceptas.",
    marketing: "Marketing y contenido externo",
    marketingBody: "Publicidad y vídeos de YouTube al reproducirlos. Sin publicidad activa actualmente.",
    policy: "Política de cookies",
    privacy: "Política de privacidad",
    settings: "Configurar cookies",
    alwaysOn: "Siempre activas",
    close: "Cerrar sin cambiar",
  },
  en: {
    title: "{ COOKIES }",
    body: "We use technical cookies that are necessary for the site to work. Our own analytics and marketing are off by default and only enabled with your consent; we load no advertising or third-party analytics scripts.",
    accept: "Accept all",
    reject: "Reject all",
    configure: "Configure",
    save: "Save selection",
    necessary: "Necessary",
    necessaryBody: "Session, security and your cookie choice. Always on.",
    analytics: "Analytics",
    analyticsBody: "Our own aggregated measurement of visits and blog clicks, with no identifiers. Only if you accept it.",
    marketing: "Marketing and external content",
    marketingBody: "Advertising and YouTube videos when you play them. No advertising is currently enabled.",
    policy: "Cookie policy",
    privacy: "Privacy policy",
    settings: "Cookie settings",
    alwaysOn: "Always on",
    close: "Close without changing",
  },
} as const;

const buttonClass =
  "inline-flex min-h-11 flex-1 items-center justify-center border border-border px-space-md font-headline text-label-caps uppercase tracking-[0.08em] text-on-surface transition-colors hover:border-accent hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function CookieSettingsButton({ className }: { className?: string }) {
  const locale = useLocale();
  return (
    <button className={className} onClick={openCookieSettings} type="button">
      {copy[locale].settings}
    </button>
  );
}

function subscribeToConsent(onStoreChange: () => void) {
  window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, onStoreChange);
  return () => window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, onStoreChange);
}

function getConsentSnapshot(): string {
  return document.cookie;
}

function getServerConsentSnapshot(): string | null {
  return null;
}

const LEGAL_SLUGS = ["aviso-legal", "legal-notice", "privacidad", "privacy", "cookies"];

export function CookieConsent() {
  const locale = useLocale();
  const pathname = usePathname();
  const onLegalPage = LEGAL_SLUGS.some((slug) => pathname?.endsWith(`/${slug}`));
  const t = copy[locale];
  const cookieHeader = useSyncExternalStore(subscribeToConsent, getConsentSnapshot, getServerConsentSnapshot);
  const consent: CookieConsentValue | null | undefined =
    cookieHeader === null ? undefined : readCookieConsent(cookieHeader);
  const [configuring, setConfiguring] = useState(false);
  const [reopened, setReopened] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const reopen = () => {
      const current = readCookieConsent(document.cookie);
      setAnalytics(current?.categories.analytics ?? false);
      setMarketing(current?.categories.marketing ?? false);
      setConfiguring(true);
      setReopened(true);
    };
    window.addEventListener(COOKIE_SETTINGS_EVENT, reopen);
    return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, reopen);
  }, []);

  const decide = useCallback((categories: { analytics: boolean; marketing: boolean }) => {
    const next = createCookieConsent(categories);
    saveCookieConsent(next);
    setConfiguring(false);
    setReopened(false);
  }, []);

  // First visit (no choice stored yet): blocking modal. Reopening from the
  // footer is a normal, closable panel.
  const blocking = consent === null && !reopened;
  const visible = consent !== undefined && !onLegalPage && (consent === null || configuring);

  useEffect(() => {
    if (!visible || !blocking) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("button")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(
        "button, input, a[href]",
      )].filter((element) => !element.hasAttribute("disabled"));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [visible, blocking]);

  if (!visible) return null;

  const panel = (
    <section
      aria-label={t.title}
      aria-modal={blocking || undefined}
      className={
        blocking
          ? "relative max-h-[calc(100svh-2rem)] w-full max-w-2xl overflow-y-auto border border-accent bg-surface p-space-lg shadow-2xl"
          : "fixed inset-x-margin bottom-margin z-50 mx-auto max-w-3xl border border-accent bg-surface p-space-lg shadow-2xl sm:inset-x-margin-tablet lg:inset-x-margin-desktop"
      }
      data-blocking={blocking || undefined}
      ref={dialogRef}
      role="dialog"
    >
      <div className="flex items-start justify-between gap-space-md">
        <p className="font-mono text-mono-code uppercase tracking-[0.16em] text-accent">{t.title}</p>
        {!blocking ? (
          <button
            aria-label={t.close}
            className="font-mono text-mono-code uppercase text-on-surface-variant hover:text-primary"
            onClick={() => { setConfiguring(false); setReopened(false); }}
            type="button"
          >
            [ × ]
          </button>
        ) : null}
      </div>
      <p className="mt-space-sm text-body-sm leading-relaxed text-on-surface-variant">
        {t.body}{" "}
        <Link className="underline decoration-accent underline-offset-4 hover:text-primary" href={`/${locale}/cookies`}>
          {t.policy}
        </Link>{" "}
        ·{" "}
        <Link className="underline decoration-accent underline-offset-4 hover:text-primary" href={`/${locale}/${locale === "es" ? "privacidad" : "privacy"}`}>
          {t.privacy}
        </Link>
        .
      </p>

      {configuring ? (
        <div className="mt-space-md grid gap-space-sm">
          <label className="flex items-start justify-between gap-space-md border border-border p-space-md">
            <span>
              <span className="block font-headline text-label-caps uppercase text-primary">{t.necessary}</span>
              <span className="mt-space-2xs block text-body-sm text-on-surface-variant">{t.necessaryBody}</span>
            </span>
            <span className="font-mono text-mono-code uppercase text-accent">{t.alwaysOn}</span>
          </label>
          {(
            [
              ["analytics", t.analytics, t.analyticsBody, analytics, setAnalytics],
              ["marketing", t.marketing, t.marketingBody, marketing, setMarketing],
            ] as const
          ).map(([key, label, body, checked, setter]) => (
            <label className="flex cursor-pointer items-start justify-between gap-space-md border border-border p-space-md" key={key}>
              <span>
                <span className="block font-headline text-label-caps uppercase text-primary">{label}</span>
                <span className="mt-space-2xs block text-body-sm text-on-surface-variant">{body}</span>
              </span>
              <input
                aria-label={label}
                checked={checked}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-accent)]"
                onChange={(event) => setter(event.target.checked)}
                type="checkbox"
              />
            </label>
          ))}
        </div>
      ) : null}

      <div className="mt-space-md flex flex-col gap-space-sm sm:flex-row">
        <button className={buttonClass} onClick={() => decide(acceptedCategories)} type="button">
          {t.accept}
        </button>
        <button className={buttonClass} onClick={() => decide(rejectedCategories)} type="button">
          {t.reject}
        </button>
        {configuring ? (
          <button className={buttonClass} onClick={() => decide({ analytics, marketing })} type="button">
            {t.save}
          </button>
        ) : (
          <button className={buttonClass} onClick={() => { setAnalytics(consent?.categories.analytics ?? false); setMarketing(consent?.categories.marketing ?? false); setConfiguring(true); }} type="button">
            {t.configure}
          </button>
        )}
      </div>
    </section>
  );

  if (!blocking) return panel;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-margin backdrop-blur-md"
      data-cookie-overlay=""
    >
      {panel}
    </div>
  );
}
