"use client";

import { useLocale } from "@/app/lib/locale-context";
import { localePath } from "@/app/lib/i18n";

import { usePublicCopy } from "@/app/lib/use-public-copy";

import Link from "@/app/components/site-link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { LanguageSelector } from "@/app/[locale]/_components/language-selector";
import { demoRouteList, demosIndexRoute, portfolioRouteList } from "@/app/[locale]/route-map";

export function MobileMenu({ adminItem }: { adminItem?: React.ReactNode } = {}) {
  const locale = useLocale();
  const t = usePublicCopy();
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openPathname, setOpenPathname] = useState(pathname);
  const isOpen = isMenuOpen && openPathname === pathname;
  const visiblePortfolioRoutes = portfolioRouteList.filter((item) => item.section !== "admin");

  const closeMenu = () => setIsMenuOpen(false);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", onKey); };
  }, [isOpen]);

  const toggleMenu = () => {
    if (isOpen) {
      setIsMenuOpen(false);
      return;
    }

    setOpenPathname(pathname);
    setIsMenuOpen(true);
  };

  return (
    <div className="lg:hidden">
      <button
        aria-controls="mobile-navigation"
        aria-expanded={isOpen}
        aria-label={isOpen ? t("Cerrar") : t("Menú")}
        className="inline-flex size-11 shrink-0 items-center justify-center border border-border text-primary hover:bg-surface-high"
        onClick={toggleMenu}
        title={isOpen ? t("Cerrar") : t("Menú")}
        type="button"
      >
        <svg aria-hidden="true" fill="none" height="20" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" viewBox="0 0 24 24" width="20">
          {isOpen ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      <div
        aria-label={t("Navegación móvil")}
        className={/* taste-skill-ignore: mobile navigation rule from DESIGN.md */ `${isOpen ? "block" : "hidden"} fixed inset-x-0 top-16 bottom-0 z-40 w-full max-w-full overflow-x-hidden overflow-y-auto overscroll-contain border-b border-border bg-background px-margin py-space-lg`}
        id="mobile-navigation"
      >
        <nav>
          <div className="mb-space-md"><LanguageSelector alwaysVisible /></div>
          <p className="font-mono text-mono-code uppercase tracking-[0.16em] text-on-surface-variant">{/* taste-skill-ignore: technical metadata token from DESIGN.md */}
            {t("Menú / superficies")}</p>
          <ul className="mt-space-md grid gap-space-sm">
            <li>
              <Link
                className="flex min-h-12 items-center justify-between border border-border px-space-md py-space-sm font-headline text-headline-md uppercase text-primary hover:border-accent"
                href={localePath(demosIndexRoute.href, locale)}
                onClick={closeMenu}
              >
                <span>{t(demosIndexRoute.label)}</span>
                <span aria-hidden="true" className="font-mono text-mono-code text-accent">{/* taste-skill-ignore: technical control token from DESIGN.md */}
                  →
                </span>
              </Link>
            </li>
            {visiblePortfolioRoutes.map((item) => (
              <li key={item.href}>
                <Link
                  className="flex min-h-12 items-center justify-between border border-border px-space-md py-space-sm font-headline text-headline-md uppercase text-primary hover:border-accent"
                  href={localePath(item.href, locale)}
                  onClick={closeMenu}
                >
                  <span>{t(item.label)}</span>
                  <span aria-hidden="true" className="font-mono text-mono-code text-accent">{/* taste-skill-ignore: technical control token from DESIGN.md */}
                    →
                  </span>
                </Link>
              </li>
            ))}
            {adminItem}
          </ul>
          <div className="mt-space-lg border-t border-border pt-space-lg">{/* taste-skill-ignore: mobile navigation rule from DESIGN.md */}
            <p className="font-mono text-mono-code uppercase tracking-[0.16em] text-on-surface-variant">{/* taste-skill-ignore: technical metadata token from DESIGN.md */}
              {t("Demos / índice")}</p>
            <ul className="mt-space-md grid gap-space-sm sm:grid-cols-2">
              {demoRouteList.map((item) => (
                <li key={item.href}>
                  <Link
                    className="flex min-h-12 items-center border border-border px-space-md py-space-sm text-body-sm text-on-surface-variant hover:border-accent hover:text-primary"
                    href={localePath(item.href, locale)}
                    onClick={closeMenu}
                  >
                    {t(item.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>
    </div>
  );
}
