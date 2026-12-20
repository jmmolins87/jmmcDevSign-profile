"use client";

import { usePublicCopy } from "@/app/lib/use-public-copy";
import { Badge } from "@/app/components/ui";

type CaseStep = { label: string; text: string };
type CaseStudy = { name: string; tag: string; steps: readonly CaseStep[] };

const cases: readonly CaseStudy[] = [
  {
    name: "Clinvetia",
    tag: "SaaS veterinario · IA + WhatsApp",
    steps: [
      { label: "Problema", text: "Las clínicas veterinarias pierden consultas fuera de horario: según los datos de clinvetia.com, el 40% de las consultas llega fuera de horario y el 67% de los clientes se va si nadie responde en 24 horas." },
      { label: "Research", text: "Análisis del flujo real de una clínica: triaje de urgencias, agenda, recordatorios y correo. La conclusión fue que el canal ya usado por los clientes, WhatsApp, debía ser la puerta de entrada, no otra app." },
      { label: "Decisiones", text: "Triaje con IA y agenda automática por WhatsApp 24/7, dashboard con roles, demo aislada con datos ficticios y sistema de diseño propio documentado en Storybook para mantener consistencia entre marketing y producto." },
      { label: "Iteraciones", text: "Aislamiento reforzado del rol demo tras auditoría de permisos, recuperación de contraseña nativa, reCAPTCHA Enterprise, CI con cobertura por encima del 80% y 40 stories de componentes revisadas con el addon de accesibilidad." },
      { label: "Resultado", text: "Producto en producción en clinvetia.com con demo pública en vivo: de la estrategia de producto al despliegue, ownership end-to-end de frontend, diseño y automatización. Métricas comerciales pendientes de publicar." },
    ],
  },
  {
    name: "jmmcdevsign.es",
    tag: "Portfolio + blog bilingüe",
    steps: [
      { label: "Problema", text: "Un portfolio que además es producto: blog técnico bilingüe, membresía, newsletter y panel de administración, sin perder una identidad visual propia y reconocible." },
      { label: "Research", text: "Benchmark de portfolios editoriales y revisión de la propia trayectoria: la base de diseño gráfico de imprenta se convirtió en un lenguaje brutalista grafito/cobre con tipografía grande y monoespaciada." },
      { label: "Decisiones", text: "Next.js con Supabase, contenido ES/EN con fallback por campo, consentimiento de cookies propio sin terceros, analítica agregada sin identificadores y vídeos de YouTube con fachada hasta pulsar reproducir." },
      { label: "Iteraciones", text: "Editor con tarjetas y versión en inglés, modal de cookies accesible, newsletter con doble confirmación, panel SaaS de usuarios y tráfico, header móvil todo iconos y loader con overlay desenfocado." },
      { label: "Resultado", text: "Web en producción con blog, newsletter y admin operativos, CI en GitHub y despliegue continuo en Vercel: arquitectura, diseño y delivery en un solo perfil senior." },
    ],
  },
];

const designs = [
  { name: "Clinvetia Glass UI", text: "Sistema visual glass para SaaS veterinario: tarjetas, calendario de reservas, calculadora ROI y plantillas de correo, documentados en Storybook.", url: "https://github.com/jmmolins87/ClinvetIA", stack: ["Storybook", "Radix UI", "Tailwind"] },
  { name: "Flor de Loto Glass", text: "Rediseño glass de e-commerce de floristería en Segovia a partir de la tienda real.", url: "https://github.com/jmmolins87/flor-d-loto-glass", stack: ["Next.js", "TypeScript", "Glassmorphism"] },
  { name: "Luxu Estate", text: "Diseño de portal inmobiliario premium generado a partir de la app creada en el repo.", url: "https://github.com/jmmolins87/vibecoding-luxu-estate", stack: ["TypeScript", "UI premium"] },
  { name: "Open Day Care", text: "Interfaz para gestión de guardería diseñada desde la app del repositorio.", url: "https://github.com/jmmolins87/open-day-care", stack: ["HTML", "UI"] },
  { name: "Dashboard NX", text: "Panel de control con sistema de componentes y estados, desde la app NX del repo.", url: "https://github.com/jmmolins87/dashboard-nx", stack: ["NX", "Dashboard"] },
  { name: "Liberty en Ruta", text: "Diseño de app de rutas a partir del proyecto TypeScript del repositorio.", url: "https://github.com/jmmolins87/liberty_en_ruta", stack: ["TypeScript", "App"] },
] as const;

export function LandingCases() {
  const t = usePublicCopy();
  return (
    <div className="grid gap-space-xl">
      <div className="grid gap-space-lg lg:grid-cols-2">
        {cases.map((item) => (
          <article className="grid content-start gap-space-md border border-border bg-surface-container p-space-lg" key={item.name}>
            <p className="font-mono text-mono-code uppercase tracking-[0.08em] text-accent">{t("Caso completo")} · {t(item.tag)}</p>
            <h3 className="font-headline text-headline-lg uppercase text-primary">{item.name}</h3>
            {item.steps.map((step) => (
              <div className="grid gap-space-xs border-t border-border pt-space-sm" key={step.label}>
                <h4 className="font-mono text-mono-code uppercase tracking-[0.08em] text-on-surface-variant">{`{ ${t(step.label)} }`}</h4>
                <p className="text-body-md text-on-surface-variant">{t(step.text)}</p>
              </div>
            ))}
          </article>
        ))}
      </div>
      <article className="grid gap-space-md border border-accent bg-surface-container-low p-space-lg">
        <p className="font-mono text-mono-code uppercase tracking-[0.08em] text-accent">{t("Sistema de diseño en producción")}</p>
        <h3 className="font-headline text-headline-lg uppercase text-primary">Storybook · Clinvetia</h3>
        <p className="max-w-4xl text-body-md text-on-surface-variant">{t("Sistema de diseño creado y mantenido en un entorno real con desarrollo: Storybook 8.6 en el repo de Clinvetia con 40 stories de componentes UI, layout, marketing y scheduling, addon de accesibilidad y componentes Radix con Tailwind. La misma práctica aplicada en banca: componentes reutilizables con Storybook en Banco Santander y Custos Mobile.")}</p>
        <div className="flex flex-wrap gap-space-xs">{["Storybook 8.6", "40 stories", "A11y addon", "Radix UI", "Tailwind", "Design tokens"].map((x) => <Badge key={x}>{x}</Badge>)}</div>
      </article>
      <div className="grid gap-space-md">
        <h3 className="font-headline text-headline-lg uppercase text-primary">{t("Diseños")}</h3>
        <p className="text-body-md text-on-surface-variant">{t("Piezas de diseño derivadas de las apps creadas en GitHub.")}</p>
        <div className="grid gap-space-lg md:grid-cols-2 lg:grid-cols-3">
          {designs.map((d) => (
            <article className="grid content-start gap-space-sm border border-border bg-surface-container p-space-lg" key={d.name}>
              <h4 className="font-headline text-headline-md uppercase text-primary">{d.name}</h4>
              <p className="text-body-md text-on-surface-variant">{t(d.text)}</p>
              <a className="cursor-pointer font-mono text-mono-code uppercase tracking-[0.08em] text-accent hover:text-primary" href={d.url} rel="noreferrer" target="_blank">GitHub ↗</a>
              <div className="flex flex-wrap gap-space-xs">{d.stack.map((x) => <Badge key={x}>{x}</Badge>)}</div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
