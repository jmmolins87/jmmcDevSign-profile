"use client";

import { usePublicCopy } from "@/app/lib/use-public-copy";

import { useRef } from "react";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { Badge, Card, CardContent, CardHeader, CardMeta, CardTitle } from "@/app/components/ui";
import { usePrefersReducedMotion } from "@/app/[locale]/_components/use-prefers-reduced-motion";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

export type LandingProject = {
  description: string;
  name: string;
  stack: readonly string[];
  url?: string;
  demo?: {
    url: string;
    adminUrl: string;
    user: string;
    password: string;
  };
};

export function LandingProjects({ projects }: Readonly<{ projects: readonly LandingProject[] }>) {
  const t = usePublicCopy();
  const scope = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      const root = scope.current;
      const cards = Array.from(root?.querySelectorAll<HTMLElement>("[data-project-card]") ?? []);

      if (!root || cards.length === 0) {
        return;
      }

      if (prefersReducedMotion) {
        gsap.set(cards, { autoAlpha: 1, clearProps: "transform" });
        return;
      }

      gsap.set(cards, { autoAlpha: 0, y: 28 });
      const batchTriggers = ScrollTrigger.batch(cards, {
        batchMax: 3,
        interval: 0.08,
        onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, duration: 0.62, ease: "power3.out", overwrite: "auto", stagger: 0.08, y: 0 }),
        onLeaveBack: (batch) => gsap.to(batch, { autoAlpha: 0, duration: 0.32, ease: "power2.in", overwrite: "auto", y: 28 }),
        start: "top 86%",
      });

      return () => batchTriggers.forEach((trigger) => trigger.kill());
    },
    { dependencies: [prefersReducedMotion], revertOnUpdate: true, scope },
  );

  return (
    <div className="grid gap-space-lg md:grid-cols-2 lg:grid-cols-3" ref={scope}>
      {projects.map((project, index) => (
        <Card className="group flex min-h-[22rem] flex-col transition-colors hover:border-accent" data-project-card key={project.name}>
          <CardHeader className="min-h-32">
            <div className="grid gap-space-xs">
              <CardMeta>{`PROJECT / ${String(index + 1).padStart(2, "0")}`}</CardMeta>
              <CardTitle className="mt-space-sm">{project.name}</CardTitle>
            </div>
            <span aria-hidden="true" className="font-headline text-headline-xl text-outline-variant transition-colors group-hover:text-accent">✦</span>
          </CardHeader>
          <CardContent className="flex h-full flex-col justify-between gap-space-xl">
            <p className="text-body-md text-on-surface-variant">{project.description}</p>
            {project.url ? <a className="cursor-pointer font-mono text-mono-code uppercase tracking-[0.08em] text-accent hover:text-primary" href={project.url} rel="noreferrer" target="_blank">{t("Ver web")} ↗</a> : null}
            {project.demo ? (
              <div className="grid gap-space-sm border border-border bg-surface-container-low px-space-md py-space-sm font-mono text-mono-code">
                <span className="uppercase tracking-[0.08em] text-accent">{t("Demo en vivo")}</span>
                <span>{t("Usuario")}: {project.demo.user}</span>
                <span>{t("Contraseña")}: {project.demo.password}</span>
                <span className="flex flex-wrap gap-space-sm">
                  <a className="border border-accent px-space-sm py-space-xs uppercase text-primary hover:bg-surface-container-high" href={project.demo.adminUrl} rel="noreferrer" target="_blank">{t("Entrar al dashboard")}</a>
                  <a className="border border-border px-space-sm py-space-xs uppercase text-on-surface-variant hover:text-primary" href={project.demo.url} rel="noreferrer" target="_blank">clinvetia.com</a>
                  <button className="border border-border px-space-sm py-space-xs uppercase text-on-surface-variant hover:text-primary" onClick={() => void navigator.clipboard?.writeText(`${project.demo?.user} / ${project.demo?.password}`)} type="button">{t("Copiar acceso")}</button>
                </span>
                <span className="text-on-surface-variant">{t("Datos ficticios que se resetean al cerrar sesión.")}</span>
              </div>
            ) : null}
            <div className="grid gap-space-sm border-t border-border pt-space-md">
              <span className="font-mono text-mono-code uppercase tracking-[0.08em] text-on-surface-variant">{t("Stack / implementación")}</span>
              <div className="flex flex-wrap gap-space-xs">
                {project.stack.map((technology) => <Badge key={technology}>{technology}</Badge>)}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
