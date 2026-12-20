"use client";

import NextLink, { useLinkStatus } from "next/link";
import { useEffect, useRef, useState, type ComponentProps, type MouseEvent } from "react";
import { createPortal } from "react-dom";

import { LoadingState } from "@/app/components/ui/interface-state";
import { useCopy } from "@/app/lib/locale-context";

const labels = { es: "Cargando página…", en: "Loading page…" };
const scrollLabels = { es: "Yendo a la sección…", en: "Going to section…" };

function normalizePathname(pathname: string) {
  return pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
}

function PendingNavigation({ href }: { href: string }) {
  const { pending } = useLinkStatus();
  const label = useCopy(labels);
  if (!pending) return null;

  const destination = new URL(href, window.location.href);
  if (destination.hash && normalizePathname(destination.pathname) === normalizePathname(window.location.pathname)) return null;

  return <LoadingState label={label} variant="page" />;
}

export default function SiteLink({ children, href, onClick, ...props }: ComponentProps<typeof NextLink>) {
  const scrollLabel = useCopy(scrollLabels);
  const [isScrollingToSection, setIsScrollingToSection] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanupRef.current?.(), []);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || typeof href !== "string") return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;

    const destination = new URL(href, window.location.href);
    if (!destination.hash) return;
    if (normalizePathname(destination.pathname) !== normalizePathname(window.location.pathname)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const target = document.getElementById(decodeURIComponent(destination.hash.slice(1)));
    if (!target) return;
    if (Math.abs(target.getBoundingClientRect().top) < 24) return;

    cleanupRef.current?.();
    setIsScrollingToSection(true);

    let lastScrollY = window.scrollY;
    let stillChecks = 0;
    const startedAt = Date.now();

    const stop = () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
      window.removeEventListener("scrollend", stop);
      cleanupRef.current = null;
      setIsScrollingToSection(false);
    };
    const interval = window.setInterval(() => {
      const targetTop = target.getBoundingClientRect().top;
      const reachedSection = Math.abs(targetTop) < 96;
      const scrollStopped = Math.abs(window.scrollY - lastScrollY) < 1;
      stillChecks = scrollStopped ? stillChecks + 1 : 0;
      lastScrollY = window.scrollY;
      if (reachedSection || (Date.now() - startedAt > 400 && stillChecks >= 3)) stop();
    }, 100);
    const timeout = window.setTimeout(stop, 3000);
    window.addEventListener("scrollend", stop);
    cleanupRef.current = stop;
  };

  return (
    <NextLink {...props} href={href} onClick={handleClick}>
      {children}
      {typeof href === "string" && href.startsWith("/") && <PendingNavigation href={href} />}
      {isScrollingToSection
        ? createPortal(<LoadingState label={scrollLabel} variant="page" />, document.body)
        : null}
    </NextLink>
  );
}
